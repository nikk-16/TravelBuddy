import logging
import re
from typing import Any

import httpx

from agents.config.settings import get_settings

logger = logging.getLogger(__name__)

# City name → IATA airport code lookup for common Indian and international cities
_CITY_TO_IATA: dict[str, str] = {
    # India
    "mumbai": "BOM", "bombay": "BOM",
    "delhi": "DEL", "new delhi": "DEL",
    "bangalore": "BLR", "bengaluru": "BLR",
    "hyderabad": "HYD",
    "chennai": "MAA", "madras": "MAA",
    "kolkata": "CCU", "calcutta": "CCU",
    "ahmedabad": "AMD",
    "pune": "PNQ",
    "goa": "GOI",
    "jaipur": "JAI",
    "kochi": "COK", "cochin": "COK",
    "lucknow": "LKO",
    "varanasi": "VNS",
    "amritsar": "ATQ",
    "bhubaneswar": "BBI",
    "patna": "PAT",
    "ranchi": "IXR",
    "indore": "IDR",
    "srinagar": "SXR",
    "leh": "IXL", "ladakh": "IXL",
    "udaipur": "UDR",
    "jodhpur": "JDH",
    "aurangabad": "IXU",
    "nagpur": "NAG",
    "chandigarh": "IXC",
    "tiruchirappalli": "TRZ", "trichy": "TRZ",
    "coimbatore": "CJB",
    "mangalore": "IXE",
    "visakhapatnam": "VTZ", "vizag": "VTZ",
    "guwahati": "GAU",
    "imphal": "IMF",
    "port blair": "IXZ",
    "bagdogra": "IXB",
    "dehradun": "DED",
    "shimla": "SLV",
    "jammu": "IXJ",
    "rajkot": "RAJ",
    "surat": "STV",
    "vadodara": "BDQ",
    "bhopal": "BHO",
    "raipur": "RPR",
    "agartala": "IXA",
    "dibrugarh": "DIB",
    "jorhat": "JRH",
    "silchar": "IXS",
    "tuticorin": "TCR",
    "madurai": "IXM",
    "salem": "SXV",
    "hubli": "HBX",
    "belgaum": "IXG",
    "vijayawada": "VGA",
    "rajahmundry": "RJA",
    "tirupati": "TIR",
    "mysore": "MYQ",
    "calicut": "CCJ", "kozhikode": "CCJ",
    "kannur": "CNN",
    "thiruvananthapuram": "TRV", "trivandrum": "TRV",
    # International
    "london": "LHR",
    "paris": "CDG",
    "new york": "JFK",
    "dubai": "DXB",
    "singapore": "SIN",
    "bangkok": "BKK",
    "bali": "DPS", "denpasar": "DPS",
    "tokyo": "NRT",
    "sydney": "SYD",
    "toronto": "YYZ",
    "los angeles": "LAX",
    "amsterdam": "AMS",
    "frankfurt": "FRA",
    "zurich": "ZRH",
    "rome": "FCO",
    "milan": "MXP",
    "barcelona": "BCN",
    "madrid": "MAD",
    "istanbul": "IST",
    "kuala lumpur": "KUL",
    "hong kong": "HKG",
    "seoul": "ICN",
    "beijing": "PEK",
    "shanghai": "PVG",
    "doha": "DOH",
    "abu dhabi": "AUH",
    "muscat": "MCT",
    "colombo": "CMB",
    "kathmandu": "KTM",
    "dhaka": "DAC",
    "nairobi": "NBO",
    "johannesburg": "JNB",
    "cairo": "CAI",
    "moscow": "SVO",
    "vienna": "VIE",
    "brussels": "BRU",
    "copenhagen": "CPH",
    "stockholm": "ARN",
    "oslo": "OSL",
    "helsinki": "HEL",
    "athens": "ATH",
    "lisbon": "LIS",
    "prague": "PRG",
    "warsaw": "WAW",
    "budapest": "BUD",
    "miami": "MIA",
    "chicago": "ORD",
    "san francisco": "SFO",
    "seattle": "SEA",
    "dallas": "DFW",
    "houston": "IAH",
    "boston": "BOS",
    "vancouver": "YVR",
    "montreal": "YUL",
    "mexico city": "MEX",
    "sao paulo": "GRU",
    "buenos aires": "EZE",
    "auckland": "AKL",
    "melbourne": "MEL",
    "perth": "PER",
    "brisbane": "BNE",
    "cape town": "CPT",
    "casablanca": "CMN",
    "manila": "MNL",
    "jakarta": "CGK",
    "ho chi minh city": "SGN", "saigon": "SGN",
    "hanoi": "HAN",
    "taipei": "TPE",
    "osaka": "KIX",
    "phuket": "HKT",
    "chiang mai": "CNX",
    "maldives": "MLE", "male": "MLE",
    "mauritius": "MRU",
    "seychelles": "SEZ",
    "nairobi": "NBO",
    "addis ababa": "ADD",
    "lagos": "LOS",
    "accra": "ACC",
    "zurich": "ZRH",
    "geneva": "GVA",
    "nice": "NCE",
    "lyon": "LYS",
    "munich": "MUC",
    "berlin": "BER",
    "hamburg": "HAM",
    "dusseldorf": "DUS",
    "zurich": "ZRH",
}


def resolve_iata(city_or_code: str) -> str:
    """Return IATA airport code from a city name or pass through if already a code."""
    s = city_or_code.strip()
    normalized = s.lower()

    if normalized in _CITY_TO_IATA:
        return _CITY_TO_IATA[normalized]

    # Already a 3-letter IATA code
    if len(s) == 3 and s.isalpha():
        return s.upper()

    # Partial match — city name contains a known key or vice-versa
    for city, code in _CITY_TO_IATA.items():
        if city in normalized or normalized in city:
            return code

    # Best-effort: take first 3 letters uppercased
    logger.warning("Could not resolve IATA code for '%s', using raw value", city_or_code)
    return s[:3].upper()


def _duration_to_minutes(duration: str) -> int:
    if not duration:
        return 0
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?", duration)
    if not m:
        return 0
    return int(m.group(1) or 0) * 60 + int(m.group(2) or 0)


class DuffelClient:
    """Async Duffel Flights API client — real airline inventory."""

    BASE_URL = "https://api.duffel.com"
    API_VERSION = "v2"

    def __init__(self) -> None:
        settings = get_settings()
        self._token = settings.duffel_access_token
        self._http: httpx.AsyncClient | None = None

    async def _get_http(self) -> httpx.AsyncClient:
        if self._http is None or self._http.is_closed:
            self._http = httpx.AsyncClient(
                timeout=60.0,
                headers={
                    "Authorization": f"Bearer {self._token}",
                    "Duffel-Version": self.API_VERSION,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
            )
        return self._http

    async def close(self) -> None:
        if self._http and not self._http.is_closed:
            await self._http.aclose()

    async def search_flights(
        self,
        origin: str,
        destination: str,
        departure_date: str,
        return_date: str | None,
        adults: int,
        currency: str,
    ) -> list[dict[str, Any]]:
        origin_code = resolve_iata(origin)
        dest_code = resolve_iata(destination)

        slices: list[dict] = [
            {"origin": origin_code, "destination": dest_code, "departure_date": departure_date}
        ]
        if return_date:
            slices.append(
                {"origin": dest_code, "destination": origin_code, "departure_date": return_date}
            )

        passengers = [{"type": "adult"} for _ in range(max(1, min(adults, 9)))]

        payload = {
            "data": {
                "slices": slices,
                "passengers": passengers,
                "cabin_class": "economy",
                "return_offers": True,
            }
        }

        http = await self._get_http()
        logger.info(
            "Duffel: searching %s → %s on %s (return: %s, adults: %d)",
            origin_code, dest_code, departure_date, return_date, adults,
        )
        response = await http.post(f"{self.BASE_URL}/air/offer_requests", json=payload)

        if response.status_code not in (200, 201):
            logger.error(
                "Duffel flight search failed [%s]: %s", response.status_code, response.text[:400]
            )
            raise RuntimeError(
                f"Duffel flight search failed [{response.status_code}]: {response.text[:300]}"
            )

        body = response.json()
        offers: list[dict] = body.get("data", {}).get("offers", [])
        logger.info(
            "Duffel returned %d offers for %s→%s", len(offers), origin_code, dest_code
        )
        return offers
