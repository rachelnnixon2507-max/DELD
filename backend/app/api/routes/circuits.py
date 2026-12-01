"""Versioned circuits CRUD endpoints."""

from datetime import datetime, timezone
from typing import Dict, List
import uuid

from fastapi import APIRouter, HTTPException
from app.data.experiments import EXPERIMENTS
from app.schemas.circuit import CircuitSaveRequest
from app.simulation.validator import validate_circuit_dict

router = APIRouter(prefix="/circuits", tags=["Circuits"])

_CIRCUITS_STORE: Dict[str, dict] = {
    "cir-7408-starter": {
        "id": "cir-7408-starter",
        "project_id": "proj-default",
        "name": "IC 7408 — 2-Input AND Gate",
        "source": "manual",
        "current_version": 1,
        "versions": [
            {
                "version_number": 1,
                "commit_message": "Starter 7408 AND Gate circuit",
                "graph": EXPERIMENTS[0]["starter_circuit"],
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        ],
    }
}


@router.get(
    "",
    summary="List saved circuits",
    description="Returns all saved circuits with their latest version metadata.",
)
async def list_circuits():
    return {"items": list(_CIRCUITS_STORE.values())}


@router.post(
    "",
    summary="Save circuit or append new circuit version",
    description="Validates circuit structure and creates a versioned snapshot.",
)
async def save_circuit(payload: CircuitSaveRequest):
    graph = payload.graph.model_dump(by_alias=True)
    issues = [i.to_dict() for i in validate_circuit_dict(graph)]
    cid = f"cir-{uuid.uuid4().hex[:8]}"
    record = {
        "id": cid,
        "project_id": payload.project_id or "proj-default",
        "name": payload.name,
        "source": payload.source,
        "current_version": 1,
        "versions": [
            {
                "version_number": 1,
                "commit_message": payload.commit_message,
                "graph": graph,
                "is_valid": not any(i["severity"] == "error" for i in issues),
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        ],
    }
    _CIRCUITS_STORE[cid] = record
    return record


@router.get(
    "/{circuit_id}",
    summary="Get circuit with version history",
    description="Returns full version history and latest circuit graph.",
)
async def get_circuit(circuit_id: str):
    if circuit_id not in _CIRCUITS_STORE:
        raise HTTPException(status_code=404, detail="Circuit not found.")
    return _CIRCUITS_STORE[circuit_id]
