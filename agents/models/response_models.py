from typing import Any, Optional

from pydantic import BaseModel


class FlightOffer(BaseModel):
    id: str
    airline: str
    airline_code: str = ""
    flight_number: str
    origin: str
    destination: str
    departure_datetime: str
    arrival_datetime: str
    duration_minutes: int
    price: float
    currency: str
    cabin_class: str
    booking_url: Optional[str] = None
    stops: int = 0
    layover_airports: list[str] = []
    baggage_included: bool = False


class HotelOffer(BaseModel):
    id: str
    name: str
    address: str
    city: str
    star_rating: int = 3
    price_per_night: float
    total_price: float
    currency: str
    check_in: str
    check_out: str
    room_type: str
    amenities: list[str] = []
    booking_url: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    images: list[str] = []
    review_score: Optional[float] = None


class TransportOption(BaseModel):
    id: str
    transport_type: str  # TRAIN | BUS | CAR | RIDESHARE
    provider: str
    origin: str
    destination: str
    departure_datetime: Optional[str] = None
    arrival_datetime: Optional[str] = None
    duration_minutes: Optional[int] = None
    price: Optional[float] = None
    currency: str = "INR"
    booking_url: Optional[str] = None
    distance_km: Optional[float] = None


class Attraction(BaseModel):
    id: str
    name: str
    description: str
    category: str  # MUSEUM | PARK | TEMPLE | BEACH | etc.
    address: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    price: Optional[float] = None
    currency: str = "INR"
    duration_minutes: Optional[int] = None
    opening_hours: Optional[str] = None
    booking_url: Optional[str] = None
    rating: Optional[float] = None
    images: list[str] = []


class Restaurant(BaseModel):
    id: str
    name: str
    cuisine: str
    address: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    price_level: int = 2  # 1-4
    avg_price_per_person: Optional[float] = None
    currency: str = "INR"
    rating: Optional[float] = None
    opening_hours: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None


class ItineraryDay(BaseModel):
    day_number: int
    date: str
    theme: str
    blocks: list[dict]  # List of time blocks


class ItineraryPlan(BaseModel):
    total_days: int
    days: list[ItineraryDay]
    total_estimated_cost: Optional[float] = None
    currency: str = "INR"
    summary: str
    tips: list[str] = []


class BudgetEstimate(BaseModel):
    transport_total: float
    accommodation_total: float
    activities_total: float
    food_total: float
    misc_total: float
    grand_total: float
    per_person_total: float
    currency: str = "INR"
    breakdown: list[dict]


class AgentResult(BaseModel):
    agent_name: str
    status: str  # COMPLETE | ERROR | PARTIAL
    data: Optional[Any] = None
    alternatives: Optional[list] = None
    error: Optional[str] = None
    metadata: Optional[dict] = None
