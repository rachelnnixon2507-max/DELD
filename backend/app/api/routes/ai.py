"""AI Circuit Generator and Evidence-Aware AI Debugging endpoints."""

from fastapi import APIRouter, HTTPException
from app.schemas.ai import DebugCircuitRequest, GenerateCircuitRequest
from app.services.ai_service import generate_circuit_from_prompt, run_multistage_debugger

router = APIRouter(prefix="/ai", tags=["AI Engine"])


@router.post(
    "/generate-circuit",
    summary="Generate validated circuit from natural language",
    description="Interprets a natural-language electronics request into a validated structured circuit without executing arbitrary code.",
)
async def generate_circuit_endpoint(payload: GenerateCircuitRequest):
    try:
        return generate_circuit_from_prompt(payload.prompt, payload.learning_mode)
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post(
    "/debug",
    summary="Run 11-stage evidence-aware AI circuit debugger",
    description="Combines experiment specs, IC datasheets, deterministic simulation, camera observations, confirmed connections, and probe readings while separating Confirmed, Likely, and Unverified findings.",
)
async def debug_circuit_endpoint(payload: DebugCircuitRequest):
    try:
        return run_multistage_debugger(
            experiment_slug=payload.experiment_slug,
            ic_part_number=payload.ic_part_number,
            learning_mode=payload.learning_mode,
            circuit_graph=payload.circuit_graph,
            camera_observation=payload.camera_observation,
            confirmed_connections=[c.model_dump() for c in payload.confirmed_connections],
            probe_readings=[p.model_dump() for p in payload.probe_readings],
            student_question=payload.student_question,
        )
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
