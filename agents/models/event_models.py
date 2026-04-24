from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


class SseEvent(BaseModel):
    event: str
    session_id: str
    agent_name: str | None = None
    status: str | None = None
    data: Any | None = None
    alternatives: list | None = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    message: str | None = None
