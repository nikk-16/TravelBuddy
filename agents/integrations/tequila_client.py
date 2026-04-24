import logging
from datetime import datetime
from typing import Any

import httpx

from agents.config.settings import get_settings

logger = logging.getLogger(__name__)

# City name → IATA airport code for India and common international cities
_CITY_TO_IATA: dict[str, str] = {
    # India — domestic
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
    "jammu": "IXJ",
    "rajkot": "RAJ",
    "vadodara": "BDQ",
    "bhopal": "BHO",
    "raipur": "RPR",
    "madurai": "IXM",
    "tirupati": "TIR",
    "mysore": "MYQ",
    "calicut": "CCJ", "kozhikode": "CCJ",
    "kannur": "CNN",
    "thiruvananthapuram": "TRV", "trivandrum": "TRV",
    "vijayawada": "VGA",
    "hubli": "HBX",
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
    "geneva": "GVA",
    "nice": "NCE",
    "munich": "MUC",
    "berlin": "BER",
    "addis ababa": "ADD",
    "lagos": "LOS",
    "accra": "ACC",
}


def resolve_iata(city_or_code: str) -> str:
    """Return IATA airport code from a city name, or pass through if already a 3-letter code."""
    s = city_or_code.strip()
    normalized = s.lower()

    if normalized in _CITY_TO_IATA:
        return _CITY_TO_IATA[normalized]

    if len(s) == 3 and s.isalpha():
        return s.upper()

    for city, code in _CITY_TO_IATA.items():
        if city in normalized or normalized in city:
            return code

    logger.warning("Could not resolve IATA code for '%s', using raw value", city_or_code)
    return s[:3].upper()


def _to_tequila_date(iso_date: str) -> str:
    """Convert YYYY-MM-DD → DD/MM/YYYY (Tequila API format)."""
    try:
        return datetime.strptime(iso_date, "%Y-%m-%d").strftime("%d/%m/%Y")
    except ValueError:
        return iso_date


class TequilaClient:
    """
    Async Kiwi.com Tequila API client.
    Covers all Indian carriers (IndiGo, Air India, SpiceJet, Akasa, AirAsia India)
    plus global routes. Supports INR natively and returns direct booking deep-links.
    """

    BASE_URL = "https://api.tequila.kiwi.com"

    def __init__(self) -> None:
        settings = get_settings()
        self._api_key = settings.tequila_api_key
        self._http: httpx.AsyncClient | None = None

    async def _get_http(self) -> httpx.AsyncClient:
        if self._http is None or self._http.is_closed:
            self._http = httpx.AsyncClient(
                timeout=30.0,
                headers={"apikey": self._api_key},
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
        dep_date = _to_tequila_date(departure_date)

        params: dict[str, Any] = {
            "fly_from": origin_code,
            "fly_to": dest_code,
            "date_from": dep_date,
            "date_to": dep_date,        # same = exact day, not a window
            "adults": max(1, min(adults, 9)),
            "curr": currency,
            "limit": 15,
            "sort": "price",
            "max_stopovers": 2,
            "partner_market": "in",     # India partner market for local fares
            "locale": "en",
        }

        if return_date:
            ret_date = _to_tequila_date(return_date)
            params["return_from"] = ret_date
            params["return_to"] = ret_date

        http = await self._get_http()
        logger.info(
            "Tequila: %s → %s on %s (return: %s, adults: %d, currency: %s)",
            origin_code, dest_code, departure_date, return_date, adults, currency,
        )
        response = await http.get(f"{self.BASE_URL}/v2/search", params=params)

        if response.status_code != 200:
            logger.error(
                "Tequila flight search failed [%s]: %s",
                response.status_code, response.text[:400],
            )
            raise RuntimeError(
                f"Tequila flight search failed [{response.status_code}]: {response.text[:300]}"
            )

        body = response.json()
        results: list[dict] = body.get("data", [])
        logger.info("Tequila returned %d results for %s→%s", len(results), origin_code, dest_code)
        return results
