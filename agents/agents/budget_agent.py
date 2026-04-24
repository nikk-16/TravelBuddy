import logging
from typing import Optional

from agents.agents.base_agent import BaseAgent
from agents.models.response_models import AgentResult, BudgetEstimate

logger = logging.getLogger(__name__)

# Approximate meal cost per person per meal in common currencies
_MEAL_COST_BY_CURRENCY = {
    "INR": 350,
    "USD": 15,
    "EUR": 14,
    "GBP": 12,
    "AUD": 20,
    "SGD": 18,
    "AED": 50,
    "JPY": 1500,
    "THB": 250,
}


class BudgetAgent(BaseAgent):
    async def run(  # type: ignore[override]
        self,
        party_size: int = 1,
        num_days: int = 3,
        currency: str = "INR",
        flights: Optional[list] = None,
        hotels: Optional[list] = None,
        attractions: Optional[list] = None,
        restaurants: Optional[list] = None,
        **kwargs,
    ) -> AgentResult:
        logger.info(
            "BudgetAgent calculating for %d people, %d days, %s",
            party_size,
            num_days,
            currency,
        )
        try:
            breakdown: list[dict] = []
            transport_total = 0.0
            accommodation_total = 0.0
            activities_total = 0.0
            food_total = 0.0
            misc_total = 0.0

            # --- Flights ---
            if flights:
                for f in flights[:1]:  # use selected/cheapest flight
                    price = float(f.get("price", 0)) * party_size
                    transport_total += price
                    breakdown.append({
                        "category": "Flight",
                        "item": f"{f.get('airline', '')} {f.get('flight_number', '')}".strip(),
                        "amount": round(price, 2),
                        "currency": f.get("currency", currency),
                        "per_person": round(float(f.get("price", 0)), 2),
                    })

            # --- Hotels ---
            if hotels:
                for h in hotels[:1]:  # use selected hotel
                    price = float(h.get("total_price", 0))
                    accommodation_total += price
                    breakdown.append({
                        "category": "Hotel",
                        "item": h.get("name", "Hotel"),
                        "amount": round(price, 2),
                        "currency": h.get("currency", currency),
                        "nights": num_days,
                        "per_night": round(h.get("price_per_night", 0), 2),
                    })

            # --- Attractions ---
            if attractions:
                for a in attractions[:5]:
                    price_each = float(a.get("price") or 0)
                    price = price_each * party_size
                    activities_total += price
                    if price > 0:
                        breakdown.append({
                            "category": "Attraction",
                            "item": a.get("name", "Attraction"),
                            "amount": round(price, 2),
                            "currency": a.get("currency", currency),
                            "per_person": price_each,
                        })

            # --- Food estimate ---
            avg_meal = _MEAL_COST_BY_CURRENCY.get(currency.upper(), 350)
            food_total = float(avg_meal * 3 * num_days * party_size)
            breakdown.append({
                "category": "Food",
                "item": f"Estimated meals ({num_days} days × 3 meals × {party_size} {'person' if party_size == 1 else 'people'})",
                "amount": round(food_total, 2),
                "currency": currency,
                "per_person_per_day": avg_meal * 3,
            })

            # --- Miscellaneous (10%) ---
            misc_base = transport_total + accommodation_total + activities_total + food_total
            misc_total = round(misc_base * 0.10, 2)
            breakdown.append({
                "category": "Miscellaneous",
                "item": "Tips, local transport, emergencies (10%)",
                "amount": misc_total,
                "currency": currency,
            })

            grand_total = (
                transport_total
                + accommodation_total
                + activities_total
                + food_total
                + misc_total
            )
            per_person = round(grand_total / max(party_size, 1), 2)

            estimate = BudgetEstimate(
                transport_total=round(transport_total, 2),
                accommodation_total=round(accommodation_total, 2),
                activities_total=round(activities_total, 2),
                food_total=round(food_total, 2),
                misc_total=round(misc_total, 2),
                grand_total=round(grand_total, 2),
                per_person_total=per_person,
                currency=currency,
                breakdown=breakdown,
            )

            return AgentResult(
                agent_name="BudgetAgent",
                status="COMPLETE",
                data=estimate.model_dump(),
                metadata={"party_size": party_size, "num_days": num_days},
            )
        except Exception as e:
            logger.error("BudgetAgent error: %s", e, exc_info=True)
            return AgentResult(
                agent_name="BudgetAgent", status="ERROR", error=str(e)
            )
