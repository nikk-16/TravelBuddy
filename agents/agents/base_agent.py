from abc import ABC, abstractmethod

from agents.models.response_models import AgentResult


class BaseAgent(ABC):
    @abstractmethod
    async def run(self, **kwargs) -> AgentResult:
        """Execute this agent and return a structured result."""
