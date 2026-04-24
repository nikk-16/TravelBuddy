import asyncio
import logging
import uuid
from typing import Optional

from agents.agents.base_agent import BaseAgent
from agents.integrations.google_places_client import GooglePlacesClient
from agents.integrations.tavily_client import TavilyClient
from agents.models.response_models import AgentResult, Restaurant

logger = logging.getLogger(__name__)

_PRICE_PER_PERSON_INR = {1: 150, 2: 400, 3: 800, 4: 1500}


def _infer_cuisine(types: list[str], name: str) -> str:
    name_lower = name.lower()
    if any(k in name_lower for k in ("pizza", "pasta", "italian", "trattoria", "ristorante")):
        return "Italian"
    if any(k in name_lower for k in ("sushi", "ramen", "japanese", "izakaya")):
        return "Japanese"
    if any(k in name_lower for k in ("biryani", "curry", "indian", "dosa", "idli", "thali")):
        return "Indian"
    if any(k in name_lower for k in ("chinese", "dimsum", "dim sum", "noodle", "wok")):
        return "Chinese"
    if any(k in name_lower for k in ("thai", "pad thai", "tom yum")):
        return "Thai"
    if any(k in name_lower for k in ("burger", "steak", "grill", "bbq", "american")):
        return "American"
    if any(k in name_lower for k in ("cafe", "bakery", "coffee")):
        return "Café & Bakery"
    if "restaurant" in types:
        return "Local Cuisine"
    return "International"


class RestaurantAgent(BaseAgent):
    def __init__(
        self, places_client: GooglePlacesClient, tavily_client: TavilyClient
    ) -> None:
        self._places = places_client
        self._tavily = tavily_client

    async def run(  # type: ignore[override]
        self,
        destination: str,
        cuisine_preferences: Optional[list[str]] = None,
        currency: str = "INR",
        **kwargs,
    ) -> AgentResult:
        logger.info("RestaurantAgent finding restaurants in %s", destination)
        try:
            queries = [f"best restaurants in {destination}"]
            if cuisine_preferences:
                queries += [
                    f"{c} restaurants in {destination}"
                    for c in cuisine_preferences[:2]
                ]
            else:
                queries.append(f"local authentic food restaurants in {destination}")

            results_list = await asyncio.gather(
                *[self._places.text_search(q) for q in queries]
            )

            seen: set[str] = set()
            all_results: list[dict] = []
            for results in results_list:
                for r in results:
                    pid = r.get("place_id", "")
                    if pid not in seen:
                        seen.add(pid)
                        all_results.append(r)

            restaurants = [self._map_place(r, currency) for r in all_results[:15]]
            restaurants = [r for r in restaurants if r is not None]
            # Sort by rating descending, then by price level ascending for tie-breaks
            restaurants.sort(key=lambda x: (-(x.rating or 0), x.price_level))

            top = restaurants[:5]
            alternatives = restaurants[5:10]

            return AgentResult(
                agent_name="RestaurantAgent",
                status="COMPLETE",
                data=[r.model_dump() for r in top],
                alternatives=[r.model_dump() for r in alternatives],
                metadata={"destination": destination, "total_found": len(restaurants)},
            )
        except Exception as e:
            logger.error("RestaurantAgent error: %s", e, exc_info=True)
            return AgentResult(
                agent_name="RestaurantAgent", status="ERROR", error=str(e)
            )

    def _map_place(self, raw: dict, currency: str) -> Optional[Restaurant]:
        try:
            loc = raw.get("geometry", {}).get("location", {})
            price_level = raw.get("price_level", 2)
            return Restaurant(
                id=raw.get("place_id", str(uuid.uuid4())),
                name=raw.get("name", ""),
                cuisine=_infer_cuisine(raw.get("types", []), raw.get("name", "")),
                address=raw.get("formatted_address", raw.get("vicinity", "")),
                lat=loc.get("lat"),
                lng=loc.get("lng"),
                price_level=price_level,
                avg_price_per_person=float(
                    _PRICE_PER_PERSON_INR.get(price_level, 400)
                ),
                currency=currency,
                rating=raw.get("rating"),
                opening_hours=None,
            )
        except Exception as e:
            logger.warning("Failed to map restaurant: %s", e)
            return None
