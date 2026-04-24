from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Anthropic
    anthropic_api_key: str = ""

    # RapidAPI — used for both Skyscanner (flights) and Booking.com (hotels)
    rapidapi_key: str = ""

    # Google
    google_maps_api_key: str = ""
    google_places_api_key: str = ""  # can be same as maps

    # Tavily
    tavily_api_key: str = ""

    # Rome2rio
    rome2rio_api_key: str = ""

    # App
    port: int = 8001
    log_level: str = "INFO"

    # Backend callback (for saving itinerary to DB after generation)
    backend_base_url: str = "http://localhost:8080"


@lru_cache
def get_settings() -> Settings:
    return Settings()
