import logging
from typing import Any

import httpx

from agents.config.settings import get_settings

logger = logging.getLogger(__name__)

# Static cache of city/airport → (skyId, entityId) for common Indian and international airports.
# skyId = IATA code, entityId = Skyscanner numeric ID.
# Avoids a live airport-lookup API call for the most common routes.
_AIRPORT_CACHE: dict[str, tuple[str, str]] = {
    # India
    "mumbai": ("BOM", "27544008"), "bombay": ("BOM", "27544008"),
    "bom": ("BOM", "27544008"),
    "delhi": ("DEL", "27536550"), "new delhi": ("DEL", "27536550"),
    "del": ("DEL", "27536550"),
    "bangalore": ("BLR", "27539801"), "bengaluru": ("BLR", "27539801"),
    "blr": ("BLR", "27539801"),
    "hyderabad": ("HYD", "27539774"),
    "hyd": ("HYD", "27539774"),
    "chennai": ("MAA", "27539833"), "madras": ("MAA", "27539833"),
    "maa": ("MAA", "27539833"),
    "kolkata": ("CCU", "27536551"), "calcutta": ("CCU", "27536551"),
    "ccu": ("CCU", "27536551"),
    "goa": ("GOI", "27539645"),
    "goi": ("GOI", "27539645"),
    "kochi": ("COK", "27539677"), "cochin": ("COK", "27539677"),
    "cok": ("COK", "27539677"),
    "jaipur": ("JAI", "27539808"),
    "jai": ("JAI", "27539808"),
    "ahmedabad": ("AMD", "27539535"),
    "amd": ("AMD", "27539535"),
    "pune": ("PNQ", "27539884"),
    "pnq": ("PNQ", "27539884"),
    "lucknow": ("LKO", "27539843"),
    "lko": ("LKO", "27539843"),
    "varanasi": ("VNS", "27539950"),
    "leh": ("IXL", "27539782"), "ladakh": ("IXL", "27539782"),
    "udaipur": ("UDR", "27539933"),
    "amritsar": ("ATQ", "27539551"),
    "thiruvananthapuram": ("TRV", "27539931"), "trivandrum": ("TRV", "27539931"),
    "trv": ("TRV", "27539931"),
    "coimbatore": ("CJB", "27539644"),
    "cjb": ("CJB", "27539644"),
    "calicut": ("CCJ", "27539627"), "kozhikode": ("CCJ", "27539627"),
    "ccj": ("CCJ", "27539627"),
    "visakhapatnam": ("VTZ", "27539954"), "vizag": ("VTZ", "27539954"),
    "guwahati": ("GAU", "27539671"),
    "srinagar": ("SXR", "27539914"),
    "chandigarh": ("IXC", "27539676"),
    "nagpur": ("NAG", "27539864"),
    "indore": ("IDR", "27539795"),
    "bhopal": ("BHO", "27539596"),
    "patna": ("PAT", "27539876"),
    "raipur": ("RPR", "27539886"),
    "jodhpur": ("JDH", "27539811"),
    "madurai": ("IXM", "27539845"),
    "tirupati": ("TIR", "27539929"),
    "vijayawada": ("VGA", "27539953"),
    "port blair": ("IXZ", "27539792"),
    "vadodara": ("BDQ", "27539555"),
    "rajkot": ("RAJ", "27539888"),
    "jammu": ("IXJ", "27539802"),
    "dehradun": ("DED", "27539652"),
    # International
    "dubai": ("DXB", "27544031"),
    "dxb": ("DXB", "27544031"),
    "london": ("LON", "27544008"),   # uses LON as city code
    "lhr": ("LHR", "27544008"),
    "heathrow": ("LHR", "27544008"),
    "paris": ("PAR", "27544016"),
    "cdg": ("CDG", "27544016"),
    "new york": ("NYC", "27537542"),
    "jfk": ("JFK", "27537542"),
    "singapore": ("SIN", "27539535"),
    "sin": ("SIN", "27539535"),
    "bangkok": ("BKK", "27539627"),
    "bkk": ("BKK", "27539627"),
    "bali": ("DPS", "27540898"), "denpasar": ("DPS", "27540898"),
    "dps": ("DPS", "27540898"),
    "tokyo": ("TYO", "27544074"),
    "nrt": ("NRT", "27544074"),
    "sydney": ("SYD", "27544090"),
    "syd": ("SYD", "27544090"),
    "kuala lumpur": ("KUL", "27539535"),
    "kul": ("KUL", "27539535"),
    "hong kong": ("HKG", "27544026"),
    "hkg": ("HKG", "27544026"),
    "doha": ("DOH", "27537546"),
    "doh": ("DOH", "27537546"),
    "abu dhabi": ("AUH", "27537543"),
    "auh": ("AUH", "27537543"),
    "muscat": ("MCT", "27539535"),
    "colombo": ("CMB", "27539535"),
    "kathmandu": ("KTM", "27539818"),
    "frankfurt": ("FRA", "27544020"),
    "fra": ("FRA", "27544020"),
    "amsterdam": ("AMS", "27544010"),
    "ams": ("AMS", "27544010"),
    "toronto": ("YYZ", "27537667"),
    "yyz": ("YYZ", "27537667"),
    "istanbul": ("IST", "27544060"),
    "ist": ("IST", "27544060"),
    "seoul": ("ICN", "27544041"),
    "icn": ("ICN", "27544041"),
    "melbourne": ("MEL", "27544078"),
    "mel": ("MEL", "27544078"),
    "los angeles": ("LAX", "27537533"),
    "lax": ("LAX", "27537533"),
    "maldives": ("MLE", "27539858"), "male": ("MLE", "27539858"),
    "phuket": ("HKT", "27539539"),
    "mauritius": ("MRU", "27539860"),
}


def _resolve(city_or_code: str) -> tuple[str, str] | None:
    """Return (skyId, entityId) from static cache, case-insensitive."""
    return _AIRPORT_CACHE.get(city_or_code.strip().lower())


class SkyscannerClient:
    """
    Async Skyscanner flight search via RapidAPI (sky-scrapper).
    Reuses the same RAPIDAPI_KEY as the Booking.com hotel client.
    Covers all Indian carriers and global routes.
    """

    BASE_URL = "https://sky-scrapper.p.rapidapi.com"
    HOST = "sky-scrapper.p.rapidapi.com"

    def __init__(self) -> None:
        settings = get_settings()
        self._api_key = settings.rapidapi_key
        self._http: httpx.AsyncClient | None = None

    def _headers(self) -> dict[str, str]:
        return {
            "X-RapidAPI-Key": self._api_key,
            "X-RapidAPI-Host": self.HOST,
        }

    async def _get_http(self) -> httpx.AsyncClient:
        if self._http is None or self._http.is_closed:
            self._http = httpx.AsyncClient(timeout=30.0, headers=self._headers())
        return self._http

    async def close(self) -> None:
        if self._http and not self._http.is_closed:
            await self._http.aclose()

    async def _lookup_airport(self, query: str) -> tuple[str, str] | None:
        """Call the airport search endpoint and return (skyId, entityId)."""
        http = await self._get_http()
        resp = await http.get(
            f"{self.BASE_URL}/api/v1/flights/searchAirport",
            params={"query": query, "locale": "en-US"},
        )
        if resp.status_code != 200:
            logger.warning("Skyscanner airport lookup failed [%s] for '%s'", resp.status_code, query)
            return None

        data: list[dict] = resp.json().get("data", [])
        if not data:
            return None

        first = data[0]
        return first.get("skyId", ""), first.get("entityId", "")

    async def _get_airport(self, city_or_code: str) -> tuple[str, str]:
        """Resolve city/code to (skyId, entityId), using cache then live lookup."""
        cached = _resolve(city_or_code)
        if cached:
            return cached

        result = await self._lookup_airport(city_or_code)
        if result and result[0] and result[1]:
            # Cache for this process lifetime
            _AIRPORT_CACHE[city_or_code.strip().lower()] = result
            return result

        # Last resort: use code as skyId with empty entityId (may still work)
        code = city_or_code.strip().upper()[:3]
        logger.warning("Could not resolve airport for '%s', using '%s' with no entityId", city_or_code, code)
        return code, ""

    async def search_flights(
        self,
        origin: str,
        destination: str,
        departure_date: str,
        return_date: str | None,
        adults: int,
        currency: str,
    ) -> list[dict[str, Any]]:
        origin_sky, origin_entity = await self._get_airport(origin)
        dest_sky, dest_entity = await self._get_airport(destination)

        params: dict[str, Any] = {
            "originSkyId": origin_sky,
            "destinationSkyId": dest_sky,
            "originEntityId": origin_entity,
            "destinationEntityId": dest_entity,
            "date": departure_date,
            "cabinClass": "economy",
            "adults": max(1, min(adults, 8)),
            "currency": currency,
            "market": "IN",
            "locale": "en-US",
            "sortBy": "best",
            "limit": 10,
        }
        if return_date:
            params["returnDate"] = return_date

        http = await self._get_http()
        logger.info(
            "Skyscanner: %s(%s) → %s(%s) on %s (return: %s, adults: %d)",
            origin_sky, origin_entity, dest_sky, dest_entity,
            departure_date, return_date, adults,
        )
        resp = await http.get(f"{self.BASE_URL}/api/v2/flights/searchFlightsComplete", params=params)

        if resp.status_code != 200:
            logger.error("Skyscanner search failed [%s]: %s", resp.status_code, resp.text[:400])
            raise RuntimeError(f"Skyscanner search failed [{resp.status_code}]: {resp.text[:300]}")

        body = resp.json()
        itineraries: list[dict] = body.get("data", {}).get("itineraries", [])
        logger.info("Skyscanner returned %d itineraries for %s→%s", len(itineraries), origin_sky, dest_sky)
        return itineraries
