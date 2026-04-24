import logging
import uuid
from datetime import date

from agents.agents.base_agent import BaseAgent
from agents.integrations.booking_client import BookingClient
from agents.models.response_models import AgentResult, HotelOffer

logger = logging.getLogger(__name__)


def _nights_between(check_in: str, check_out: str) -> int:
    try:
        return max((date.fromisoformat(check_out) - date.fromisoformat(check_in)).days, 1)
    except Exception:
        return 1


def _map_offer(raw: dict, check_in: str, check_out: str) -> HotelOffer | None:
    """Map a Booking.com RapidAPI hotel result to a HotelOffer model."""
    try:
        nights = _nights_between(check_in, check_out)

        price_breakdown = raw.get("price_breakdown", {})
        gross_price = float(price_breakdown.get("gross_price", 0) or 0)
        currency = price_breakdown.get("currency", "USD")

        total_price = gross_price
        price_per_night = round(total_price / nights, 2) if nights else total_price

        try:
            star_rating = int(float(raw.get("class", 3) or 3))
        except (TypeError, ValueError):
            star_rating = 3

        review_score_raw = raw.get("review_score")
        review_score = float(review_score_raw) if review_score_raw else None

        hotel_id = str(raw.get("hotel_id", uuid.uuid4().hex[:8]))
        name = raw.get("hotel_name", "Hotel")
        address = raw.get("address", "")
        city = raw.get("city", "")

        lat = raw.get("latitude")
        lng = raw.get("longitude")
        lat = float(lat) if lat is not None else None
        lng = float(lng) if lng is not None else None

        booking_url: str | None = raw.get("url")

        images: list[str] = []
        main_photo = raw.get("main_photo_url")
        if main_photo:
            images.append(main_photo)

        room_type = "STANDARD"
        rooms: dict = raw.get("rooms", {})
        if rooms:
            first_room = next(iter(rooms.values()), {})
            room_type = first_room.get("room_name", "STANDARD")

        amenity_list: list[str] = []
        facilities = raw.get("hotel_facilities", "") or ""
        if facilities:
            amenity_list = [f.strip() for f in facilities.split(",") if f.strip()][:8]

        if not amenity_list:
            if raw.get("has_free_parking"):
                amenity_list.append("Free Parking")
            if raw.get("is_free_cancellable"):
                amenity_list.append("Free Cancellation")
            if raw.get("has_swimming_pool"):
                amenity_list.append("Swimming Pool")

        return HotelOffer(
            id=hotel_id,
            name=name,
            address=address,
            city=city,
            star_rating=star_rating,
            price_per_night=price_per_night,
            total_price=total_price,
            currency=currency,
            check_in=check_in,
            check_out=check_out,
            room_type=room_type,
            amenities=amenity_list,
            booking_url=booking_url,
            lat=lat,
            lng=lng,
            images=images,
            review_score=review_score,
        )
    except Exception as exc:
        logger.warning("Failed to map Booking.com hotel: %s", exc)
        return None


class HotelAgent(BaseAgent):
    def __init__(self, booking_client: BookingClient) -> None:
        self._booking = booking_client

    async def run(  # type: ignore[override]
        self,
        destination: str,
        check_in_date: str,
        check_out_date: str,
        adults: int = 1,
        currency: str = "USD",
        **kwargs,
    ) -> AgentResult:
        logger.info(
            "HotelAgent: '%s' %s → %s, %d adults",
            destination, check_in_date, check_out_date, adults,
        )
        try:
            raw_hotels = await self._booking.search_hotels(
                destination=destination,
                check_in_date=check_in_date,
                check_out_date=check_out_date,
                adults=adults,
                currency=currency,
            )
        except Exception as exc:
            logger.exception("HotelAgent error")
            return AgentResult(agent_name="HotelAgent", status="ERROR", error=str(exc))

        if not raw_hotels:
            return AgentResult(
                agent_name="HotelAgent",
                status="COMPLETE",
                data=[],
                alternatives=[],
                metadata={"message": f"No hotels found for '{destination}'"},
            )

        mapped = [_map_offer(h, check_in_date, check_out_date) for h in raw_hotels]
        mapped = [h for h in mapped if h and h.price_per_night > 0]
        mapped.sort(key=lambda h: (-h.star_rating, h.price_per_night))

        primary = [h.model_dump(mode="json") for h in mapped[:3]]
        alternatives = [h.model_dump(mode="json") for h in mapped[3:10]]

        return AgentResult(
            agent_name="HotelAgent",
            status="COMPLETE",
            data=primary,
            alternatives=alternatives,
            metadata={
                "total_found": len(mapped),
                "destination": destination,
                "provider": "booking_com",
            },
        )
