import logging
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from agents.config.settings import get_settings
from agents.routers import health, orchestrator

settings = get_settings()

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    stream=sys.stdout,
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("TravelBuddy Agents service starting on port %d", settings.port)
    yield
    logger.info("TravelBuddy Agents service shutting down")


app = FastAPI(
    title="TravelBuddy Agents",
    description="AI agent orchestration service for TravelBuddy",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.include_router(health.router, tags=["Health"])
app.include_router(orchestrator.router, tags=["Orchestrator"])


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "agents.main:app",
        host="0.0.0.0",
        port=settings.port,
        reload=False,
        workers=1,
    )
