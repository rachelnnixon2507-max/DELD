"""Lab Report Generator and Digital Lab Notebook endpoints."""

from datetime import datetime, timezone
from typing import Dict, List
import uuid

from fastapi import APIRouter
from app.data.experiments import EXPERIMENTS
from app.schemas.reports import GenerateReportRequest
from app.simulation.engine import generate_truth_table

router = APIRouter(prefix="/reports", tags=["Lab Notebook & Reports"])

_REPORTS_STORE: List[Dict[str, object]] = []


@router.get(
    "",
    summary="List saved Digital Lab Notebook reports",
    description="Returns historical lab reports preserving simulated vs physically measured distinction.",
)
async def list_reports():
    return {"items": _REPORTS_STORE}


@router.post(
    "/generate",
    summary="Generate a structured digital electronics lab report",
    description="Generates a lab report containing simulated truth tables alongside clearly labeled physically measured observations.",
)
async def generate_report(payload: GenerateReportRequest):
    exp = next((e for e in EXPERIMENTS if e["slug"] == payload.experiment_slug), EXPERIMENTS[0])
    tt = generate_truth_table(payload.circuit_graph)

    report = {
        "id": f"rep-{uuid.uuid4().hex[:8]}",
        "title": f"Lab Report: {exp['title']}",
        "student_name": payload.student_name,
        "learning_mode": payload.learning_mode,
        "aim": exp["aim"],
        "components": exp["components"],
        "pin_connections": payload.circuit_graph.get("wires", []),
        "simulated_truth_table": {
            "label": "SIMULATED (Deterministic Digital Logic Engine)",
            "data": tt,
        },
        "measured_observations": {
            "label": "PHYSICALLY MEASURED / DEMO PROBE RECORDS",
            "rows": payload.measured_observations,
        },
        "conclusion": payload.conclusion_notes
        or f"Verified {exp['title']} logic behavior in simulation; physical observations recorded with explicit hardware/demo provenance.",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    _REPORTS_STORE.insert(0, report)
    return report
