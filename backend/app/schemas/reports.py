"""Lab report and notebook schemas."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class GenerateReportRequest(BaseModel):
    experiment_slug: str
    student_name: str = "Student"
    learning_mode: str = "engineering"
    circuit_graph: Dict[str, Any]
    measured_observations: List[Dict[str, Any]] = Field(default_factory=list)
    conclusion_notes: Optional[str] = None
