import asyncio
import logging
import uuid
from typing import Optional

from agents.agents.base_agent import BaseAgent
from agents.integrations.google_places_client import GooglePlacesClient
from agents.integrations.tavily_client import TavilyClient
from agents.models.response_models import AgentResult, Attraction

logger = logging.getLogger(__name__)

_CATEGORY_MAP = {
    "museum": "MUSEUM",
    "art_gallery": "ART",
    "church": "RELIGIOUS",
    "mosque": "RELIGIOUS",
    "hindu_temple": "RELIGIOUS",
    "synagogue": "RELIGIOUS",
    "place_of_worship": "RELIGIOUS",
    "park": "PARK",
    "natural_feature": "NATURE",
    "beach": "BEACH",
    "amusement_park": "AMUSEMENT",
    "zoo": "ZOO",
    "aquarium": "AQUARIUM",
    "shopping_mall": "SHOPPING",
    "stadium": "SPORTS",
    "tourist_attraction": "LANDMARK",
    "point_of_interest": "LANDMARK",
}


class AttractionsAgent(BaseAgent):
    def __init__(
        self, places_client: GooglePlacesClient, tavily_client: TavilyClient
    ) -> None:
        self._places = places_client
        self._tavily = tavily_client

    async def run(  # type: ignore[override]
        self,
        destination: str,
        currency: str = "INR",
        **kwargs,
    ) -> AgentResult:
        logger.info("AttractionsAgent finding attractions in %s", destination)
        try:
            # Fetch tourist attractions, museums, and temples/monuments in parallel
            results, museums, temples = await asyncio.gather(
                self._places.text_search(
                    f"top tourist attractions in {destination}", radius=10000
                ),
                self._places.text_search(f"museums in {destination}"),
                self._places.text_search(
                    f"temples monuments historic sites in {destination}"
                ),
            )

            all_results = results[:6] + museums[:3] + temples[:3]

            # Deduplicate by place_id
            seen: set[str] = set()
            unique: list[dict] = []
            for r in all_results:
                pid = r.get("place_id", "")
                if pid not in seen:
                    seen.add(pid)
                    unique.append(r)

            attractions = [self._map_place(p, currency) for p in unique[:10]]
            attractions = [a for a in attractions if a is not None]

            top = attractions[:5]
            alternatives = attractions[5:]

            return AgentResult(
                agent_name="AttractionsAgent",
                status="COMPLETE",
                data=[a.model_dump() for a in top],
                alternatives=[a.model_dump() for a in alternatives],
                metadata={"destination": destination, "total_found": len(attractions)},
            )
        except Exception as e:
            logger.error("AttractionsAgent error: %s", e, exc_info=True)
            return AgentResult(
                agent_name="AttractionsAgent", status="ERROR", error=str(e)
            )

    def _map_place(self, raw: dict, currency: str) -> Optional[Attraction]:
        try:
            loc = raw.get("geometry", {}).get("location", {})
            price_level = raw.get("price_level", 2)
            # Rough price estimate based on Google's price_level (in INR)
            price_map = {0: 0, 1: 200, 2: 500, 3: 1000, 4: 2000}
            est_price = price_map.get(price_level, 300)
            return Attraction(
                id=raw.get("place_id", str(uuid.uuid4())),
                name=raw.get("name", ""),
                description=raw.get("vicinity", raw.get("formatted_address", "")),
                category=self._infer_category(raw.get("types", [])),
                address=raw.get("formatted_address", raw.get("vicinity", "")),
                lat=loc.get("lat"),
                lng=loc.get("lng"),
                price=float(est_price) if est_price > 0 else None,
                currency=currency,
                duration_minutes=90,
                rating=raw.get("rating"),
                booking_url=None,
            )
        except Exception as e:
            logger.warning("Failed to map attraction: %s", e)
            return None

    def _infer_category(self, types: list[str]) -> str:
        for t in types:
            if t in _CATEGORY_MAP:
                return _CATEGORY_MAP[t]
        return "LANDMARK"
