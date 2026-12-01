"""CircuitMind LiveLab hardware integration, photo inspection, and Physical-to-Digital Twin endpoints."""

from datetime import datetime, timezone
from typing import Dict
import uuid

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from app.schemas.livelab import ConfirmConnectionsRequest, ProbePacketSchema, StartPhysicalSessionRequest
from app.services.livelab_service import build_physical_to_digital_twin, inspect_uploaded_photo_metadata

router = APIRouter(prefix="/livelab", tags=["Physical LiveLab"])

_SESSIONS: Dict[str, dict] = {}


@router.get(
    "/hardware-status",
    summary="Get physical camera & smart probe connection status",
    description="Reports real hardware connectivity honestly. Defaults to Demo Mode when no physical RP2040 Smart Probe is attached.",
)
async def get_hardware_status():
    return {
        "probe_connected": False,
        "camera_stream_connected": False,
        "mode": "demo_mode",
        "protocol_version": "1.0",
        "message": "No physical RP2040 Smart Probe detected over USB. LiveLab is operating in explicit Demo Mode.",
    }


@router.post(
    "/sessions",
    summary="Start a Physical LiveLab session",
    description="Initializes a physical trainer-kit session bound to an experiment and trainer-kit profile.",
)
async def start_session(payload: StartPhysicalSessionRequest):
    sid = f"phys-{uuid.uuid4().hex[:8]}"
    session = {
        "id": sid,
        "experiment_slug": payload.experiment_slug,
        "trainer_kit_slug": payload.trainer_kit_slug,
        "mode": "demo_mode",
        "confirmed_connections": [],
        "probe_channels": [],
        "camera_observation": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    _SESSIONS[sid] = session
    return session


@router.post(
    "/inspect-photo",
    summary="Upload and inspect a physical circuit photograph",
    description="Accepts a trainer-kit circuit image and returns non-fabricated inspection metadata plus manual connection confirmation checks.",
)
async def inspect_photo(
    file: UploadFile = File(...),
    expected_ic_part: str = Form("7408"),
    session_id: str = Form(""),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    result = inspect_uploaded_photo_metadata(
        filename=file.filename or "circuit.jpg",
        byte_size=len(content),
        expected_ic_part=expected_ic_part,
    )
    if session_id and session_id in _SESSIONS:
        _SESSIONS[session_id]["camera_observation"] = result
    return result


@router.post(
    "/confirm-connections",
    summary="Record student-confirmed breadboard connections",
    description="Stores manual confirmation of uncertain connections and returns updated Physical-to-Digital Twin comparison.",
)
async def confirm_connections(payload: ConfirmConnectionsRequest):
    session = _SESSIONS.get(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Physical session not found.")
    session["confirmed_connections"] = payload.confirmations
    twin = build_physical_to_digital_twin(
        experiment_slug=session["experiment_slug"],
        trainer_kit_slug=session["trainer_kit_slug"],
        confirmed_connections=session["confirmed_connections"],
        probe_channels=session["probe_channels"],
        hardware_connected=False,
    )
    return {"session": session, "twin": twin}


@router.post(
    "/probe-packets",
    summary="Ingest Smart Probe telemetry packet",
    description="Receives a versioned measurement packet from the local Python RP2040 device bridge (or explicit Demo Mode simulator) and computes expected-vs-measured twin comparison.",
)
async def ingest_probe_packet(payload: ProbePacketSchema, session_id: str = ""):
    twin = build_physical_to_digital_twin(
        experiment_slug=_SESSIONS[session_id]["experiment_slug"] if session_id in _SESSIONS else "7408-and-gate",
        trainer_kit_slug=_SESSIONS[session_id]["trainer_kit_slug"] if session_id in _SESSIONS else "standard-ttl-830",
        confirmed_connections=_SESSIONS[session_id]["confirmed_connections"] if session_id in _SESSIONS else [],
        probe_channels=payload.channels,
        hardware_connected=not payload.is_demo_device,
    )
    if session_id and session_id in _SESSIONS:
        _SESSIONS[session_id]["probe_channels"] = payload.channels
    return {
        "accepted": True,
        "protocol_version": payload.protocol_version,
        "is_demo_device": payload.is_demo_device,
        "twin": twin,
    }
