import logging
from collections.abc import AsyncGenerator
from datetime import datetime, timezone

import anthropic
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from agents.agents.attractions_agent import AttractionsAgent
from agents.agents.budget_agent import BudgetAgent
from agents.agents.flight_agent import FlightAgent
from agents.agents.hotel_agent import HotelAgent
from agents.agents.itinerary_agent import ItineraryAgent
from agents.agents.orchestrator_agent import OrchestratorAgent
from agents.agents.restaurant_agent import RestaurantAgent
from agents.config.settings import get_settings
from agents.integrations.booking_client import BookingClient
from agents.integrations.google_places_client import GooglePlacesClient
from agents.integrations.skyscanner_client import SkyscannerClient
from agents.integrations.tavily_client import TavilyClient
from agents.models.event_models import SseEvent
from agents.models.request_models import PlanRequest
from agents.streaming.sse_emitter import format_sse_event

router = APIRouter()
logger = logging.getLogger(__name__)


def _build_orchestrator() -> OrchestratorAgent:
    """Instantiate all agents and wire them into the orchestrator."""
    settings = get_settings()
    anthropic_client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    skyscanner = SkyscannerClient()
    booking = BookingClient()
    places = GooglePlacesClient()
    tavily = TavilyClient()

    return OrchestratorAgent(
        anthropic_client=anthropic_client,
        flight_agent=FlightAgent(skyscanner),
        hotel_agent=HotelAgent(booking),
        attractions_agent=AttractionsAgent(places, tavily),
        restaurant_agent=RestaurantAgent(places, tavily),
        itinerary_agent=ItineraryAgent(anthropic_client),
        budget_agent=BudgetAgent(),
    )


@router.post("/orchestrate")
async def orchestrate(plan_request: PlanRequest) -> StreamingResponse:
    """
    Accept a PlanRequest and stream SSE events as the agents work.

    Each event is formatted per the SSE wire protocol:
        event: <EVENT_NAME>
        data: <JSON payload>
        (blank line)
    """
    if not plan_request.session_id:
        raise HTTPException(status_code=400, detail="session_id is required")

    orchestrator = _build_orchestrator()

    async def event_generator() -> AsyncGenerator[str, None]:
        try:
            async for sse_event in orchestrator.run_stream(plan_request):
                yield format_sse_event(sse_event)
        except Exception as exc:
            logger.error("Unhandled error in orchestrate stream: %s", exc, exc_info=True)
            error_event = SseEvent(
                event="PLANNING_ERROR",
                session_id=plan_request.session_id,
                message=f"Planning failed: {str(exc)}",
                timestamp=datetime.now(timezone.utc),
            )
            yield format_sse_event(error_event)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "X-Accel-Buffering": "no",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
        },
    )
