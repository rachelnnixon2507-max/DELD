"""FastAPI application entrypoint."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import ai, auth, circuits, experiments, health, livelab, reports, simulation
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Backend API for CircuitMind AI — LiveLab: deterministic digital circuit simulation, "
        "verified 74xx IC library, AI-assisted circuit synthesis and debugging, and RP2040 Smart Probe telemetry."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

prefix = settings.API_V1_PREFIX
app.include_router(health.router, prefix=prefix)
app.include_router(auth.router, prefix=prefix)
app.include_router(experiments.router, prefix=prefix)
app.include_router(simulation.router, prefix=prefix)
app.include_router(circuits.router, prefix=prefix)
app.include_router(ai.router, prefix=prefix)
app.include_router(livelab.router, prefix=prefix)
app.include_router(reports.router, prefix=prefix)
