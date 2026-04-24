from typing import Any

FLIGHT_TOOLS: list[dict[str, Any]] = [
    {
        "name": "search_flights",
        "description": (
            "Search for available flights between two cities. "
            "Returns flight options with prices and times."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "origin": {
                    "type": "string",
                    "description": "Origin city or IATA code (e.g. 'Mumbai' or 'BOM')",
                },
                "destination": {
                    "type": "string",
                    "description": "Destination city or IATA code (e.g. 'Paris' or 'CDG')",
                },
                "departure_date": {
                    "type": "string",
                    "description": "Departure date YYYY-MM-DD",
                },
                "return_date": {
                    "type": "string",
                    "description": "Return date YYYY-MM-DD (omit for one-way)",
                },
                "adults": {
                    "type": "integer",
                    "description": "Number of adult passengers",
                    "default": 1,
                },
                "currency": {
                    "type": "string",
                    "description": "Currency code e.g. INR, USD",
                    "default": "INR",
                },
            },
            "required": ["origin", "destination", "departure_date", "adults"],
        },
    },
    {
        "name": "search_hotels",
        "description": (
            "Search for hotels at the destination. "
            "Returns hotel options with prices per night."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "destination": {
                    "type": "string",
                    "description": "Destination city name (e.g. 'Paris', 'Delhi', 'Goa')",
                },
                "check_in_date": {
                    "type": "string",
                    "description": "Check-in date YYYY-MM-DD",
                },
                "check_out_date": {
                    "type": "string",
                    "description": "Check-out date YYYY-MM-DD",
                },
                "adults": {
                    "type": "integer",
                    "description": "Number of adults",
                    "default": 1,
                },
                "currency": {
                    "type": "string",
                    "description": "Currency code",
                    "default": "USD",
                },
            },
            "required": ["destination", "check_in_date", "check_out_date", "adults"],
        },
    },
    {
        "name": "get_attractions",
        "description": "Find top tourist attractions and things to do at the destination.",
        "input_schema": {
            "type": "object",
            "properties": {
                "destination": {
                    "type": "string",
                    "description": "Destination city name",
                },
                "currency": {
                    "type": "string",
                    "description": "Currency code",
                    "default": "INR",
                },
            },
            "required": ["destination"],
        },
    },
    {
        "name": "get_restaurants",
        "description": "Find top restaurants and local food options at the destination.",
        "input_schema": {
            "type": "object",
            "properties": {
                "destination": {
                    "type": "string",
                    "description": "Destination city name",
                },
                "cuisine_preferences": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Preferred cuisines",
                },
                "currency": {
                    "type": "string",
                    "description": "Currency code",
                    "default": "INR",
                },
            },
            "required": ["destination"],
        },
    },
    {
        "name": "build_itinerary",
        "description": (
            "Generate a detailed day-by-day itinerary with time blocks, "
            "activities, meals, and tips."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "origin": {"type": "string"},
                "destination": {"type": "string"},
                "departure_date": {"type": "string"},
                "return_date": {"type": "string"},
                "party_size": {"type": "integer"},
                "currency": {"type": "string"},
                "budget_total": {"type": "number"},
                "flights": {
                    "type": "array",
                    "description": "Selected flight data",
                },
                "hotels": {
                    "type": "array",
                    "description": "Selected hotel data",
                },
                "preferences": {"type": "object"},
            },
            "required": [
                "origin",
                "destination",
                "departure_date",
                "party_size",
                "currency",
            ],
        },
    },
    {
        "name": "calculate_budget",
        "description": "Calculate total trip budget estimate based on all selected options.",
        "input_schema": {
            "type": "object",
            "properties": {
                "flights": {"type": "array"},
                "hotels": {"type": "array"},
                "attractions": {"type": "array"},
                "restaurants": {"type": "array"},
                "party_size": {"type": "integer", "default": 1},
                "num_days": {"type": "integer"},
                "currency": {"type": "string", "default": "INR"},
            },
            "required": ["party_size", "num_days", "currency"],
        },
    },
]

ALL_TOOLS = FLIGHT_TOOLS
