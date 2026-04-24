from datetime import date
from typing import Optional

from pydantic import BaseModel, Field


class PlanRequest(BaseModel):
    session_id: str
    origin: str
    destination: str
    departure_date: date
    return_date: Optional[date] = None
    budget_total: Optional[float] = None
    currency: str = "INR"
    party_size: int = Field(default=1, ge=1, le=20)
    trip_id: Optional[str] = None  # DB trip ID for saving itinerary
    user_preferences: Optional[dict] = None  # e.g. {"vegetarian": true, "budget_hotels": true}


class SelectionUpdate(BaseModel):
    session_id: str
    selection_type: str  # FLIGHT | HOTEL | TRANSPORT
    selection_data: dict


class PdfRequest(BaseModel):
    trip_id: str
    origin: str
    destination: str
    departure_date: str
    return_date: Optional[str] = None
    party_size: int = 1
    itinerary: Optional[dict] = None  # full itinerary data
