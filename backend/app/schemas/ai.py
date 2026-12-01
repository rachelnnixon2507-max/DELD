"""AI circuit generation and evidence-based debugging schemas."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class GenerateCircuitRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=600)
    learning_mode: Literal["junior", "engineering"] = "engineering"


class ConfirmedConnectionInput(BaseModel):
    from_node: str
    to_node: str
    confirmed: bool = True
    notes: Optional[str] = None


class ProbeReadingInput(BaseModel):
    channel: int = Field(..., ge=0, le=7)
    target_node: str
    voltage_v: float
    logic_state: Literal["HIGH", "LOW", "FLOAT", "INVALID"]
    is_valid: bool = True
    is_demo_measurement: bool = True


class DebugCircuitRequest(BaseModel):
    experiment_slug: Optional[str] = "7408-and-gate"
    ic_part_number: str = "7408"
    learning_mode: Literal["junior", "engineering"] = "engineering"
    circuit_graph: Dict[str, Any]
    camera_observation: Optional[Dict[str, Any]] = None
    confirmed_connections: List[ConfirmedConnectionInput] = Field(default_factory=list)
    probe_readings: List[ProbeReadingInput] = Field(default_factory=list)
    student_question: Optional[str] = None
