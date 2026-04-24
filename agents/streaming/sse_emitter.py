from agents.models.event_models import SseEvent


def format_sse_event(event: SseEvent) -> str:
    """Format a SseEvent as SSE wire format string."""
    data = event.model_dump_json()
    return f"event: {event.event}\ndata: {data}\n\n"
