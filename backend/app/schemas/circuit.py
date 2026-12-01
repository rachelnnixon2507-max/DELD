"""Circuit, simulation, and truth table schemas."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class ICPlacementSchema(BaseModel):
    id: str
    part_number: str
    variant: Optional[str] = None
    label: str
    start_col: int = Field(..., ge=1, le=63)
    orientation: Literal["normal", "flipped_180"] = "normal"


class SwitchSchema(BaseModel):
    id: str
    label: str
    col: int = Field(..., ge=1, le=63)
    row: Literal["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]
    state: Literal[0, 1] = 0


class LedSchema(BaseModel):
    id: str
    label: str
    col: int = Field(..., ge=1, le=63)
    row: Literal["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]
    color: Literal["green", "red", "amber", "violet"] = "green"


class WireSchema(BaseModel):
    id: str
    from_node: str = Field(..., alias="from")
    to_node: str = Field(..., alias="to")
    color: str = "#8052FF"
    label: Optional[str] = None

    model_config = {"populate_by_name": True}


class CircuitGraphSchema(BaseModel):
    name: str = "Untitled Circuit"
    ic_placements: List[ICPlacementSchema] = Field(default_factory=list)
    switches: List[SwitchSchema] = Field(default_factory=list)
    leds: List[LedSchema] = Field(default_factory=list)
    wires: List[Dict[str, Any]] = Field(default_factory=list)


class CircuitSaveRequest(BaseModel):
    project_id: Optional[str] = None
    name: str
    commit_message: str = "Manual save"
    graph: CircuitGraphSchema
    source: Literal["manual", "ai_generated", "physical_twin"] = "manual"
