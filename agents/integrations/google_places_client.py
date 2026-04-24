import logging
from typing import Optional

import httpx

from agents.config.settings import get_settings

logger = logging.getLogger(__name__)


class GooglePlacesClient:
    BASE_URL = "https://maps.googleapis.com/maps/api"

    def __init__(self) -> None:
        settings = get_settings()
        self._key = settings.google_places_api_key or settings.google_maps_api_key

    async def text_search(
        self, query: str, location: Optional[str] = None, radius: int = 5000
    ) -> list[dict]:
        """Search for places by text query."""
        params: dict = {
            "query": query,
            "key": self._key,
            "language": "en",
        }
        if location:
            params["location"] = location
            params["radius"] = radius
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{self.BASE_URL}/place/textsearch/json", params=params
            )
            resp.raise_for_status()
            data = resp.json()
            return data.get("results", [])

    async def nearby_search(
        self, lat: float, lng: float, place_type: str, radius: int = 1500
    ) -> list[dict]:
        """Search for nearby places by type (restaurant, tourist_attraction, etc.)"""
        params = {
            "location": f"{lat},{lng}",
            "radius": radius,
            "type": place_type,
            "key": self._key,
            "language": "en",
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{self.BASE_URL}/place/nearbysearch/json", params=params
            )
            resp.raise_for_status()
            data = resp.json()
            return data.get("results", [])

    async def get_place_details(self, place_id: str) -> dict:
        """Get detailed information for a specific place."""
        params = {
            "place_id": place_id,
            "fields": (
                "name,formatted_address,geometry,rating,price_level,"
                "opening_hours,website,formatted_phone_number,photos,types"
            ),
            "key": self._key,
            "language": "en",
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{self.BASE_URL}/place/details/json", params=params
            )
            resp.raise_for_status()
            data = resp.json()
            return data.get("result", {})

    async def geocode(self, address: str) -> Optional[tuple[float, float]]:
        """Returns (lat, lng) or None."""
        params = {"address": address, "key": self._key}
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(f"{self.BASE_URL}/geocode/json", params=params)
            resp.raise_for_status()
            data = resp.json()
            results = data.get("results", [])
            if results:
                loc = results[0]["geometry"]["location"]
                return loc["lat"], loc["lng"]
            return None
