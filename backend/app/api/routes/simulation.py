"""Deterministic digital simulation, circuit validation, and truth-table endpoints."""

from fastapi import APIRouter
from app.schemas.circuit import CircuitGraphSchema
from app.simulation.engine import generate_truth_table, simulate_circuit
from app.simulation.validator import validate_circuit_dict

router = APIRouter(prefix="/simulation", tags=["Simulation Engine"])


@router.post(
    "/validate",
    summary="Validate circuit topology and electrical rules",
    description="Checks breadboard bounds, IC placement, power rail shorts, and missing VCC/GND connections.",
)
async def validate_circuit_endpoint(payload: CircuitGraphSchema):
    graph = payload.model_dump(by_alias=True)
    issues = [i.to_dict() for i in validate_circuit_dict(graph)]
    return {
        "valid": not any(i["severity"] == "error" for i in issues),
        "issues": issues,
    }


@router.post(
    "/run",
    summary="Run deterministic digital logic simulation",
    description="Resolves breadboard strip netlists and evaluates steady-state logic levels across all ICs, wires, and LEDs.",
)
async def run_simulation_endpoint(payload: CircuitGraphSchema):
    graph = payload.model_dump(by_alias=True)
    return simulate_circuit(graph).to_dict()


@router.post(
    "/truth-table",
    summary="Generate simulated truth table",
    description="Enumerates all input switch combinations (up to 6 inputs) and records deterministic LED output states.",
)
async def truth_table_endpoint(payload: CircuitGraphSchema):
    graph = payload.model_dump(by_alias=True)
    return generate_truth_table(graph)
