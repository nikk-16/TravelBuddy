import json
import logging
from datetime import date, timedelta
from typing import Optional

import anthropic

from agents.agents.base_agent import BaseAgent
from agents.models.response_models import AgentResult, ItineraryDay, ItineraryPlan

logger = logging.getLogger(__name__)

ITINERARY_SYSTEM_PROMPT = """You are an expert travel itinerary planner with deep knowledge of destinations worldwide.
Create detailed, practical day-by-day itineraries that feel like they were made by a local guide.

For each day, provide:
- A theme for the day (e.g., "Old City & Culture", "Beach & Relaxation")
- Time blocks from morning to night: breakfast spot, morning activity, lunch, afternoon activity, dinner, evening
- Specific place names and addresses when possible
- Estimated duration and cost for each activity
- Travel tips and local insights
- Alternative options for each major activity

Always consider:
- Opening hours and days (museums closed on Mondays, etc.)
- Local meal times and food culture
- Logical geographic routing (don't zigzag across the city)
- Mix of popular attractions and hidden gems
- Rest time and realistic pacing

Return ONLY valid JSON in this exact structure:
{
  "total_days": <int>,
  "summary": "<2-3 sentence overview>",
  "tips": ["tip1", "tip2", "tip3"],
  "total_estimated_cost": <float>,
  "currency": "<currency_code>",
  "days": [
    {
      "day_number": 1,
      "date": "YYYY-MM-DD",
      "theme": "<day theme>",
      "blocks": [
        {
          "time": "08:00",
          "end_time": "09:30",
          "type": "MEAL",
          "title": "<place name>",
          "description": "<what to eat/do>",
          "location_name": "<place name>",
          "location_address": "<address>",
          "price": <float or null>,
          "currency": "<code>",
          "duration_minutes": <int>,
          "booking_url": null,
          "tips": "<local tip>"
        }
      ]
    }
  ]
}
"""


class ItineraryAgent(BaseAgent):
    def __init__(self, anthropic_client: anthropic.AsyncAnthropic) -> None:
        self._anthropic = anthropic_client

    async def run(  # type: ignore[override]
        self,
        origin: str,
        destination: str,
        departure_date: str,
        return_date: Optional[str] = None,
        party_size: int = 1,
        currency: str = "INR",
        budget_total: Optional[float] = None,
        flights: Optional[list] = None,
        hotels: Optional[list] = None,
        preferences: Optional[dict] = None,
        **kwargs,
    ) -> AgentResult:
        try:
            # Calculate trip duration
            try:
                d1 = date.fromisoformat(departure_date)
                d2 = date.fromisoformat(return_date) if return_date else d1 + timedelta(days=3)
                num_days = max((d2 - d1).days, 1)
            except Exception:
                num_days = 3

            context_parts = [
                f"Trip: {origin} → {destination}",
                f"Dates: {departure_date} to {return_date or 'one-way'}",
                f"Duration: {num_days} days",
                f"Party size: {party_size} {'person' if party_size == 1 else 'people'}",
                f"Currency: {currency}",
            ]
            if budget_total:
                context_parts.append(f"Total budget: {budget_total} {currency}")
            if preferences:
                if preferences.get("vegetarian"):
                    context_parts.append("Dietary: vegetarian food preferred")
                if preferences.get("budget_hotels"):
                    context_parts.append("Accommodation: budget-friendly options")
                if preferences.get("interests"):
                    context_parts.append(f"Interests: {', '.join(preferences['interests'])}")
            if flights:
                flight = flights[0] if flights else {}
                arrival = flight.get("arrival_datetime", "")
                airline = flight.get("airline", "")
                if arrival or airline:
                    context_parts.append(
                        f"Arriving on flight: {airline} at {arrival}"
                    )
            if hotels:
                hotel = hotels[0] if hotels else {}
                hotel_name = hotel.get("name", "")
                check_in = hotel.get("check_in", "")
                check_out = hotel.get("check_out", "")
                if hotel_name:
                    context_parts.append(
                        f"Staying at: {hotel_name} ({check_in} to {check_out})"
                    )

            user_msg = (
                "\n".join(context_parts)
                + f"\n\nCreate a detailed {num_days}-day itinerary for this trip."
            )

            logger.info(
                "ItineraryAgent generating %d-day plan for %s", num_days, destination
            )

            response = await self._anthropic.messages.create(
                model="claude-sonnet-4-6",
                max_tokens=8192,
                system=ITINERARY_SYSTEM_PROMPT,
                messages=[{"role": "user", "content": user_msg}],
            )

            raw_text = response.content[0].text.strip()

            # Extract JSON from response (handle markdown code blocks)
            if "```json" in raw_text:
                raw_text = raw_text.split("```json")[1].split("```")[0].strip()
            elif "```" in raw_text:
                raw_text = raw_text.split("```")[1].split("```")[0].strip()

            itinerary_dict = json.loads(raw_text)
            plan = ItineraryPlan(**itinerary_dict)

            return AgentResult(
                agent_name="ItineraryAgent",
                status="COMPLETE",
                data=plan.model_dump(),
                metadata={"num_days": num_days, "destination": destination},
            )

        except json.JSONDecodeError as e:
            logger.error("Itinerary JSON parse error: %s", e)
            return AgentResult(
                agent_name="ItineraryAgent",
                status="ERROR",
                error="Failed to parse itinerary response. Please try again.",
            )
        except Exception as e:
            logger.error("ItineraryAgent error: %s", e, exc_info=True)
            return AgentResult(
                agent_name="ItineraryAgent", status="ERROR", error=str(e)
            )
