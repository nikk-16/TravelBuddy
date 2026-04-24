import logging
from typing import Any

import httpx

from agents.config.settings import get_settings

logger = logging.getLogger(__name__)


class BookingClient:
    """
    Async Booking.com client via RapidAPI.
    Real hotel inventory — two-step search: resolve dest_id, then search offers.
    """

    BASE_URL = "https://booking-com.p.rapidapi.com"
    HOST = "booking-com.p.rapidapi.com"

    def __init__(self) -> None:
        settings = get_settings()
        self._rapidapi_key = settings.rapidapi_key
        self._http: httpx.AsyncClient | None = None

    def _headers(self) -> dict[str, str]:
        return {
            "X-RapidAPI-Key": self._rapidapi_key,
            "X-RapidAPI-Host": self.HOST,
        }

    async def _get_http(self) -> httpx.AsyncClient:
        if self._http is None or self._http.is_closed:
            self._http = httpx.AsyncClient(timeout=30.0, headers=self._headers())
        return self._http

    async def close(self) -> None:
        if self._http and not self._http.is_closed:
            await self._http.aclose()

    async def _resolve_dest_id(self, city_name: str) -> tuple[str, str] | None:
        """Return (dest_id, dest_type) for the city, or None if not found."""
        http = await self._get_http()
        response = await http.get(
            f"{self.BASE_URL}/v1/hotels/locations",
            params={"name": city_name, "locale": "en-gb"},
        )
        if response.status_code != 200:
            logger.warning(
                "Booking location lookup failed [%s] for '%s': %s",
                response.status_code, city_name, response.text[:200],
            )
            return None

        results: list[dict] = response.json()
        if not results:
            logger.warning("No Booking.com location found for '%s'", city_name)
            return None

        # Prefer city/region type over hotel-specific matches
        for item in results:
            dest_type = item.get("dest_type", "")
            if dest_type in ("city", "region", "district"):
                return str(item["dest_id"]), dest_type

        # Fallback to first result
        first = results[0]
        return str(first["dest_id"]), first.get("dest_type", "city")

    async def search_hotels(
        self,
        destination: str,
        check_in_date: str,
        check_out_date: str,
        adults: int = 1,
        currency: str = "USD",
    ) -> list[dict[str, Any]]:
        location = await self._resolve_dest_id(destination)
        if not location:
            logger.warning("Booking.com: could not resolve dest_id for '%s'", destination)
            return []

        dest_id, dest_type = location
        http = await self._get_http()

        # Booking.com currency support is limited — use USD as fallback for non-major currencies
        api_currency = currency if currency in ("USD", "EUR", "GBP", "AED", "SGD", "AUD") else "USD"

        params: dict[str, Any] = {
            "dest_id": dest_id,
            "search_type": dest_type,
            "checkin_date": check_in_date,
            "checkout_date": check_out_date,
            "adults_number": str(max(1, adults)),
            "room_number": "1",
            "order_by": "popularity",
            "locale": "en-gb",
            "currency": api_currency,
            "units": "metric",
            "filter_by_currency": api_currency,
            "page_number": "0",
            "include_adjacency": "true",
        }

        logger.info(
            "Booking.com: searching hotels in '%s' (dest_id=%s) %s → %s",
            destination, dest_id, check_in_date, check_out_date,
        )
        response = await http.get(f"{self.BASE_URL}/v1/hotels/search", params=params)

        if response.status_code != 200:
            logger.error(
                "Booking.com hotel search failed [%s]: %s",
                response.status_code, response.text[:400],
            )
            return []

        body = response.json()
        results: list[dict] = body.get("result", [])
        logger.info("Booking.com returned %d hotels for '%s'", len(results), destination)
        return results
