"""Physical LiveLab, trainer kit, camera inspection, and probe telemetry schemas."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class StartPhysicalSessionRequest(BaseModel):
    experiment_slug: str
    trainer_kit_slug: str = "standard-ttl-830"


class ConfirmConnectionsRequest(BaseModel):
    session_id: str
    confirmations: List[Dict[str, Any]]


class ProbePacketSchema(BaseModel):
    protocol_version: str = "1.0"
    device_id: str
    firmware_version: str
    is_demo_device: bool = True
    channels: List[Dict[str, Any]]
    timestamp_ms: int
