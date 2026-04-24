import logging
import time
from typing import Any

import httpx

from agents.config.settings import get_settings

logger = logging.getLogger(__name__)


class AmadeusAuthError(Exception):
    pass


class AmadeusClient:
    """Async Amadeus REST client — no SDK, pure httpx."""

    def __init__(self) -> None:
        settings = get_settings()
        self._client_id = settings.amadeus_client_id
        self._client_secret = settings.amadeus_client_secret
        self._base_url = settings.amadeus_base_url.rstrip("/")
        self._token: str | None = None
        self._access_token: str | None = None
        self._token_expires_at: float = 0.0
        self._http: httpx.AsyncClient | None = None

    # ------------------------------------------------------------------
    # Lifecycle helpers
    # ------------------------------------------------------------------

    async def _get_http(self) -> httpx.AsyncClient:
        if self._http is None or self._http.is_closed:
            self._http = httpx.AsyncClient(timeout=30.0)
        return self._http

    async def close(self) -> None:
        if self._http and not self._http.is_closed:
            await self._http.aclose()

    # ------------------------------------------------------------------
    # Token management
    # ------------------------------------------------------------------

    async def get_access_token(self) -> str:
        """Return a valid bearer token, refreshing when necessary."""
        # Leave a 30-second buffer before actual expiry
        if self._access_token and time.monotonic() < self._token_expires_at - 30:
            return self._access_token

        http = await self._get_http()
        response = await http.post(
            f"{self._base_url}/v1/security/oauth2/token",
            data={
                "grant_type": "client_credentials",
                "client_id": self._client_id,
                "client_secret": self._client_secret,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )

        if response.status_code != 200:
            raise AmadeusAuthError(
                f"Amadeus token request failed [{response.status_code}]: {response.text}"
            )

        payload = response.json()
        self._access_token = payload["access_token"]
        self._token = self._access_token  # alias for backwards compat
        expires_in: int = payload.get("expires_in", 1799)
        self._token_expires_at = time.monotonic() + expires_in
        logger.info("Amadeus token refreshed, expires in %s seconds", expires_in)
        return self._access_token  # type: ignore[return-value]

    # ------------------------------------------------------------------
    # Flight search
    # ------------------------------------------------------------------

    async def search_flights(
        self,
        origin: str,
        destination: str,
        departure_date: str,
        return_date: str | None,
        adults: int,
        currency: str,
    ) -> list[dict[str, Any]]:
        """
        Search for flight offers.

        Parameters
        ----------
        origin, destination : str
            IATA airport/city codes (e.g. "LHR", "BCN") **or** city names that
            the Amadeus test environment accepts.
        departure_date : str
            ISO date string YYYY-MM-DD.
        return_date : str | None
            ISO date string for round-trip, or None for one-way.
        adults : int
            Number of adult passengers (1–9).
        currency : str
            ISO currency code, e.g. "USD".

        Returns
        -------
        list[dict]
            Raw Amadeus offer dictionaries from the ``data`` array.
        """
        token = await self.get_access_token()
        http = await self._get_http()

        params: dict[str, Any] = {
            "originLocationCode": origin.upper(),
            "destinationLocationCode": destination.upper(),
            "departureDate": departure_date,
            "adults": adults,
            "currencyCode": currency,
            "max": 10,
        }
        if return_date:
            params["returnDate"] = return_date

        response = await http.get(
            f"{self._base_url}/v2/shopping/flight-offers",
            params=params,
            headers={"Authorization": f"Bearer {token}"},
        )

        if response.status_code == 401:
            # Token may have been invalidated server-side — force refresh once
            logger.warning("Amadeus 401, refreshing token and retrying")
            self._access_token = None
            self._token = None
            token = await self.get_access_token()
            response = await http.get(
                f"{self._base_url}/v2/shopping/flight-offers",
                params=params,
                headers={"Authorization": f"Bearer {token}"},
            )

        if response.status_code != 200:
            logger.error(
                "Amadeus flight search failed [%s]: %s",
                response.status_code,
                response.text,
            )
            raise RuntimeError(
                f"Amadeus flight search failed [{response.status_code}]: {response.text}"
            )

        body = response.json()
        return body.get("data", [])

    # ------------------------------------------------------------------
    # Hotel search
    # ------------------------------------------------------------------

    async def search_hotels_by_city(self, city_code: str) -> list[dict]:
        """GET /v1/reference-data/locations/hotels/by-city"""
        token = await self.get_access_token()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{self._base_url}/v1/reference-data/locations/hotels/by-city",
                headers={"Authorization": f"Bearer {token}"},
                params={
                    "cityCode": city_code.upper(),
                    "radius": 50,
                    "radiusUnit": "KM",
                    "hotelSource": "ALL",
                },
            )
            if resp.status_code == 401:
                self._access_token = None
                self._token = None
                token = await self.get_access_token()
                resp = await client.get(
                    f"{self._base_url}/v1/reference-data/locations/hotels/by-city",
                    headers={"Authorization": f"Bearer {token}"},
                    params={
                        "cityCode": city_code.upper(),
                        "radius": 50,
                        "radiusUnit": "KM",
                        "hotelSource": "ALL",
                    },
                )
            if resp.status_code in (400, 404):
                logger.warning(
                    "Hotel city search returned %d for %s: %s",
                    resp.status_code,
                    city_code,
                    resp.text[:200],
                )
                return []
            resp.raise_for_status()
            return resp.json().get("data", [])

    async def search_hotel_offers(
        self,
        hotel_ids: list[str],
        check_in_date: str,
        check_out_date: str,
        adults: int = 1,
        currency_code: str = "USD",
    ) -> list[dict]:
        """GET /v3/shopping/hotel-offers"""
        token = await self.get_access_token()
        params = {
            "hotelIds": ",".join(hotel_ids),
            "checkInDate": check_in_date,
            "checkOutDate": check_out_date,
            "adults": adults,
            "currencyCode": currency_code,
            "bestRateOnly": "true",
        }
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.get(
                f"{self._base_url}/v3/shopping/hotel-offers",
                headers={"Authorization": f"Bearer {token}"},
                params=params,
            )
            if resp.status_code == 401:
                self._access_token = None
                self._token = None
                token = await self.get_access_token()
                resp = await client.get(
                    f"{self._base_url}/v3/shopping/hotel-offers",
                    headers={"Authorization": f"Bearer {token}"},
                    params=params,
                )
            if resp.status_code in (400, 404):
                logger.warning(
                    "Hotel offers returned %d: %s", resp.status_code, resp.text[:200]
                )
                return []
            resp.raise_for_status()
            return resp.json().get("data", [])
