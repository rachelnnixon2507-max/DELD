"""Structured simulation data types (pure Python for zero-dependency testability)."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional


class LogicLevel(str, Enum):
    LOW = "0"
    HIGH = "1"
    UNKNOWN = "X"
    CONTENTION = "ERR"


@dataclass
class ValidationIssue:
    severity: str  # error | warning | info
    code: str
    message: str
    node: Optional[str] = None
    component_id: Optional[str] = None

    def to_dict(self) -> Dict[str, Optional[str]]:
        return {
            "severity": self.severity,
            "code": self.code,
            "message": self.message,
            "node": self.node,
            "component_id": self.component_id,
        }


@dataclass
class PinState:
    pin: int
    name: str
    role: str
    net_id: str
    level: LogicLevel

    def to_dict(self) -> Dict[str, object]:
        return {
            "pin": self.pin,
            "name": self.name,
            "role": self.role,
            "net_id": self.net_id,
            "level": self.level.value,
        }


@dataclass
class SimulationResult:
    valid: bool
    power_ok: bool
    issues: List[ValidationIssue] = field(default_factory=list)
    net_levels: Dict[str, str] = field(default_factory=dict)
    pin_states: Dict[str, List[Dict[str, object]]] = field(default_factory=dict)
    led_states: Dict[str, Dict[str, object]] = field(default_factory=dict)
    node_to_net: Dict[str, str] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, object]:
        return {
            "valid": self.valid,
            "power_ok": self.power_ok,
            "issues": [issue.to_dict() for issue in self.issues],
            "net_levels": self.net_levels,
            "pin_states": self.pin_states,
            "led_states": self.led_states,
            "node_to_net": self.node_to_net,
        }
