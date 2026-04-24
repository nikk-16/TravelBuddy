import logging

import httpx

from agents.config.settings import get_settings

logger = logging.getLogger(__name__)


class TavilyClient:
    BASE_URL = "https://api.tavily.com"

    def __init__(self) -> None:
        settings = get_settings()
        self._key = settings.tavily_api_key

    async def search(
        self,
        query: str,
        max_results: int = 5,
        search_depth: str = "basic",
    ) -> list[dict]:
        """Search web using Tavily. Returns list of {title, url, content, score}."""
        if not self._key:
            logger.warning("Tavily API key not set, skipping web search")
            return []
        payload = {
            "api_key": self._key,
            "query": query,
            "max_results": max_results,
            "search_depth": search_depth,
            "include_answer": True,
            "include_raw_content": False,
        }
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(f"{self.BASE_URL}/search", json=payload)
            resp.raise_for_status()
            data = resp.json()
            return data.get("results", [])

    async def get_travel_info(self, destination: str, query_type: str) -> str:
        """Get specific travel info: 'visa requirements', 'best time to visit', 'local currency', etc."""
        query = f"{query_type} for {destination} travel 2025"
        results = await self.search(query, max_results=3, search_depth="advanced")
        if not results:
            return ""
        return "\n".join(r.get("content", "") for r in results[:3])
