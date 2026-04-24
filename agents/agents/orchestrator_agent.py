import asyncio
import json
import logging
from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from typing import Any

import anthropic

from agents.agents.attractions_agent import AttractionsAgent
from agents.agents.budget_agent import BudgetAgent
from agents.agents.flight_agent import FlightAgent
from agents.agents.hotel_agent import HotelAgent
from agents.agents.itinerary_agent import ItineraryAgent
from agents.agents.restaurant_agent import RestaurantAgent
from agents.models.event_models import SseEvent
from agents.models.request_models import PlanRequest
from agents.tools.all_tools import ALL_TOOLS

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are TravelBuddy's intelligent travel orchestrator. Your goal is to create a comprehensive travel plan.

Follow this strategy:
1. FIRST: Search for flights AND hotels IN PARALLEL by calling search_flights and search_hotels simultaneously
2. THEN: Get attractions and restaurants IN PARALLEL
3. THEN: Build the itinerary using all gathered information
4. FINALLY: Calculate the total budget

Important rules:
- Always call multiple tools simultaneously when they are independent (flights + hotels can be searched at the same time)
- The itinerary should incorporate the actual flights and hotels found
- Provide realistic, actionable options
- Currency: use the user's preferred currency
- For Indian destinations/users, provide INR pricing
- After all tools complete, write a warm, friendly summary of the trip plan

The user wants a COMPLETE trip plan. Make sure to call ALL relevant tools.
"""

_TOOL_TO_AGENT: dict[str, str] = {
    "search_flights": "FlightAgent",
    "search_hotels": "HotelAgent",
    "get_attractions": "AttractionsAgent",
    "get_restaurants": "RestaurantAgent",
    "build_itinerary": "ItineraryAgent",
    "calculate_budget": "BudgetAgent",
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


class OrchestratorAgent:
    def __init__(
        self,
        anthropic_client: anthropic.AsyncAnthropic,
        flight_agent: FlightAgent,
        hotel_agent: HotelAgent,
        attractions_agent: AttractionsAgent,
        restaurant_agent: RestaurantAgent,
        itinerary_agent: ItineraryAgent,
        budget_agent: BudgetAgent,
    ) -> None:
        self._anthropic = anthropic_client
        self._agents: dict[str, Any] = {
            "search_flights": flight_agent,
            "search_hotels": hotel_agent,
            "get_attractions": attractions_agent,
            "get_restaurants": restaurant_agent,
            "build_itinerary": itinerary_agent,
            "calculate_budget": budget_agent,
        }
        # Accumulated results for cross-agent context injection
        self._results_cache: dict[str, Any] = {}

    # ------------------------------------------------------------------
    # Tool dispatch
    # ------------------------------------------------------------------

    async def _dispatch_tool(
        self, tool_name: str, tool_input: dict[str, Any]
    ) -> dict[str, Any]:
        agent = self._agents.get(tool_name)
        if not agent:
            raise ValueError(f"Unknown tool: {tool_name}")

        # Enrich itinerary and budget calls with previously gathered data
        if tool_name == "build_itinerary":
            tool_input.setdefault("flights", self._results_cache.get("flights", []))
            tool_input.setdefault("hotels", self._results_cache.get("hotels", []))
        elif tool_name == "calculate_budget":
            tool_input.setdefault("flights", self._results_cache.get("flights", []))
            tool_input.setdefault("hotels", self._results_cache.get("hotels", []))
            tool_input.setdefault(
                "attractions", self._results_cache.get("attractions", [])
            )

        result = await agent.run(**tool_input)

        # Cache top results for downstream use
        if tool_name == "search_flights" and result.data:
            cache_data = result.data if isinstance(result.data, list) else []
            self._results_cache["flights"] = cache_data
        elif tool_name == "search_hotels" and result.data:
            cache_data = result.data if isinstance(result.data, list) else []
            self._results_cache["hotels"] = cache_data
        elif tool_name == "get_attractions" and result.data:
            cache_data = result.data if isinstance(result.data, list) else []
            self._results_cache["attractions"] = cache_data

        return result.model_dump(mode="json")

    # ------------------------------------------------------------------
    # SSE stream
    # ------------------------------------------------------------------

    async def run_stream(
        self, plan_request: PlanRequest
    ) -> AsyncGenerator[SseEvent, None]:
        session_id = plan_request.session_id
        self._results_cache = {}  # reset for each new request

        yield SseEvent(
            event="PLANNING_STARTED",
            session_id=session_id,
            message=f"TravelBuddy is planning your trip to {plan_request.destination}…",
            timestamp=_now(),
            data={"agents": list(self._agents.keys())},
        )

        user_msg = _build_user_message(plan_request)
        messages: list[dict[str, Any]] = [{"role": "user", "content": user_msg}]

        max_rounds = 15
        for round_num in range(max_rounds):
            logger.info(
                "Orchestrator round %d for session %s", round_num + 1, session_id
            )

            try:
                response = await self._anthropic.messages.create(
                    model="claude-sonnet-4-6",
                    max_tokens=8192,
                    system=SYSTEM_PROMPT,
                    tools=ALL_TOOLS,  # type: ignore[arg-type]
                    messages=messages,
                )
            except anthropic.APIError as e:
                logger.error(
                    "Claude API error in round %d: %s", round_num + 1, e
                )
                yield SseEvent(
                    event="PLANNING_ERROR",
                    session_id=session_id,
                    message=f"AI service error: {str(e)}",
                    timestamp=_now(),
                )
                return

            tool_use_blocks = [b for b in response.content if b.type == "tool_use"]
            text_blocks = [b for b in response.content if b.type == "text"]

            # Append assistant turn to conversation history
            messages.append({"role": "assistant", "content": response.content})

            if not tool_use_blocks:
                # Claude has finished — emit the final synthesis
                final_text = " ".join(b.text for b in text_blocks).strip()
                yield SseEvent(
                    event="PLANNING_COMPLETE",
                    session_id=session_id,
                    message=final_text,
                    timestamp=_now(),
                    data={
                        "summary": final_text,
                        "cached_results": list(self._results_cache.keys()),
                    },
                )
                return

            # Emit AGENT_STARTED for all tool calls in this round
            for block in tool_use_blocks:
                yield SseEvent(
                    event="AGENT_STARTED",
                    session_id=session_id,
                    agent_name=_TOOL_TO_AGENT.get(block.name, block.name),
                    status="RUNNING",
                    timestamp=_now(),
                    message=f"Searching {block.name.replace('_', ' ')}…",
                )

            # Execute all tool calls in this round concurrently
            tasks = [
                self._dispatch_tool(block.name, dict(block.input or {}))
                for block in tool_use_blocks
            ]
            results = await asyncio.gather(*tasks, return_exceptions=True)

            tool_result_content: list[dict[str, Any]] = []
            for block, result in zip(tool_use_blocks, results):
                if isinstance(result, BaseException):
                    logger.error(
                        "Tool %s raised: %s", block.name, result, exc_info=True
                    )
                    result_data: Any = {"error": str(result), "status": "ERROR"}
                    agent_status = "ERROR"
                else:
                    result_data = result
                    agent_status = (
                        result.get("status", "COMPLETE")
                        if isinstance(result, dict)
                        else "COMPLETE"
                    )

                yield SseEvent(
                    event="AGENT_COMPLETE",
                    session_id=session_id,
                    agent_name=_TOOL_TO_AGENT.get(block.name, block.name),
                    status=agent_status,
                    data=(
                        result_data.get("data")
                        if isinstance(result_data, dict)
                        else result_data
                    ),
                    alternatives=(
                        result_data.get("alternatives")
                        if isinstance(result_data, dict)
                        else None
                    ),
                    timestamp=_now(),
                    message=f"{_TOOL_TO_AGENT.get(block.name, block.name)} completed",
                )

                tool_result_content.append(
                    {
                        "type": "tool_result",
                        "tool_use_id": block.id,
                        "content": json.dumps(result_data, default=str),
                    }
                )

            # Feed all tool results back to Claude
            messages.append({"role": "user", "content": tool_result_content})

        logger.warning(
            "Orchestrator hit max rounds (%d) for session %s", max_rounds, session_id
        )
        yield SseEvent(
            event="PLANNING_COMPLETE",
            session_id=session_id,
            message="Your trip plan is ready! All travel options have been found.",
            timestamp=_now(),
        )


# ------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------


def _build_user_message(req: PlanRequest) -> str:
    parts = [
        "Plan a complete trip:",
        f"From: {req.origin}",
        f"To: {req.destination}",
        f"Departure: {req.departure_date}",
        f"Return: {req.return_date or 'One-way (no return)'}",
        f"Travellers: {req.party_size}",
        f"Currency: {req.currency}",
    ]
    if req.budget_total:
        parts.append(f"Budget: {req.budget_total} {req.currency}")
    if req.user_preferences:
        prefs: list[str] = []
        if req.user_preferences.get("vegetarian"):
            prefs.append("vegetarian food")
        if req.user_preferences.get("budget_hotels"):
            prefs.append("budget accommodation")
        if req.user_preferences.get("interests"):
            prefs.append(f"interests: {', '.join(req.user_preferences['interests'])}")
        if prefs:
            parts.append(f"Preferences: {', '.join(prefs)}")
    parts.append(
        "\nPlease search for flights, hotels, attractions, restaurants, "
        "build a full itinerary, and calculate the total budget."
    )
    return "\n".join(parts)
