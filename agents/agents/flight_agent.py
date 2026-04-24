import logging

from agents.agents.base_agent import BaseAgent
from agents.integrations.skyscanner_client import SkyscannerClient
from agents.models.response_models import AgentResult, FlightOffer

logger = logging.getLogger(__name__)


def _map_itinerary(raw: dict, index: int) -> FlightOffer | None:
    """Map a single Skyscanner itinerary dict to a FlightOffer model."""
    try:
        legs: list[dict] = raw.get("legs", [])
        if not legs:
            return None

        first_leg = legs[0]

        # Carrier info from first marketing carrier on first leg
        marketing = (first_leg.get("carriers") or {}).get("marketing") or []
        carrier = marketing[0] if marketing else {}
        airline_code: str = carrier.get("alternateId", "??")
        airline_name: str = carrier.get("name", airline_code)

        # Flight number from first segment of first leg
        segments: list[dict] = first_leg.get("segments") or []
        seg_flight_no = segments[0].get("flightNumber", "") if segments else ""
        flight_number = f"{airline_code}{seg_flight_no}" if seg_flight_no else airline_code

        departure_iso: str = first_leg.get("departure", "")
        # For return trips last leg arrival; for one-way, first leg arrival
        last_leg = legs[-1]
        arrival_iso: str = last_leg.get("arrival", "")

        duration_minutes: int = first_leg.get("durationInMinutes", 0)
        stops: int = first_leg.get("stopCount", 0)

        origin_code: str = first_leg.get("origin", {}).get("displayCode", "")
        dest_code: str = last_leg.get("destination", {}).get("displayCode", "")

        # Layover airports = stop airports within the first leg segments
        layover_airports: list[str] = []
        if len(segments) > 1:
            layover_airports = [
                s.get("destination", {}).get("flightPlaceId", "")
                for s in segments[:-1]
                if s.get("destination", {}).get("flightPlaceId")
            ]

        price_raw = raw.get("price", {})
        price = float(price_raw.get("raw", 0))
        # Skyscanner returns formatted price with currency symbol; extract currency from context
        currency = "INR"  # controlled by request param; default INR
        formatted = price_raw.get("formatted", "")
        if formatted:
            if formatted.startswith("$"):
                currency = "USD"
            elif formatted.startswith("€"):
                currency = "EUR"
            elif formatted.startswith("£"):
                currency = "GBP"

        # Booking deep-link from pricingOptions
        booking_url: str | None = None
        pricing_opts: list[dict] = raw.get("pricingOptions") or []
        if pricing_opts:
            agents_list = pricing_opts[0].get("agents") or []
            if agents_list:
                booking_url = agents_list[0].get("url")

        return FlightOffer(
            id=raw.get("id", str(index)),
            airline=airline_name,
            airline_code=airline_code,
            flight_number=flight_number,
            origin=origin_code,
            destination=dest_code,
            departure_datetime=departure_iso,
            arrival_datetime=arrival_iso,
            duration_minutes=duration_minutes,
            price=price,
            currency=currency,
            cabin_class="ECONOMY",
            booking_url=booking_url,
            stops=stops,
            layover_airports=layover_airports,
            baggage_included=False,
        )
    except Exception as exc:
        logger.warning("Failed to map Skyscanner itinerary at index %d: %s", index, exc)
        return None


class FlightAgent(BaseAgent):
    def __init__(self, skyscanner_client: SkyscannerClient) -> None:
        self._skyscanner = skyscanner_client

    async def run(  # type: ignore[override]
        self,
        origin: str,
        destination: str,
        departure_date: str,
        return_date: str | None = None,
        adults: int = 1,
        currency: str = "INR",
        **_kwargs,
    ) -> AgentResult:
        logger.info(
            "FlightAgent: %s → %s on %s (return: %s, adults: %d)",
            origin, destination, departure_date, return_date, adults,
        )
        try:
            raw_itineraries = await self._skyscanner.search_flights(
                origin=origin,
                destination=destination,
                departure_date=departure_date,
                return_date=return_date,
                adults=adults,
                currency=currency,
            )
        except Exception as exc:
            logger.exception("FlightAgent error")
            return AgentResult(agent_name="FlightAgent", status="ERROR", error=str(exc))

        if not raw_itineraries:
            return AgentResult(
                agent_name="FlightAgent",
                status="COMPLETE",
                data=[],
                alternatives=[],
                metadata={"message": "No flights found for this route/date"},
            )

        offers: list[FlightOffer] = []
        for idx, raw in enumerate(raw_itineraries):
            mapped = _map_itinerary(raw, idx)
            if mapped:
                offers.append(mapped)

        offers.sort(key=lambda o: o.price)

        primary = [o.model_dump(mode="json") for o in offers[:3]]
        alternatives = [o.model_dump(mode="json") for o in offers[3:10]]

        return AgentResult(
            agent_name="FlightAgent",
            status="COMPLETE",
            data=primary,
            alternatives=alternatives,
            metadata={
                "total_found": len(offers),
                "origin": origin,
                "destination": destination,
                "provider": "skyscanner",
            },
        )
