"""Versioned USB packet protocol for CircuitMind LiveLab RP2040 Smart Probe."""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any, Dict, List

PROTOCOL_VERSION = "1.0"

# SN74LSxx TTL logic thresholds (Volts at probe tip before 5V->3.3V divider)
TTL_VIL_MAX = 0.8
TTL_VIH_MIN = 2.0
TTL_VCC_MAX_SAFE = 5.5


def classify_ttl_voltage(voltage_v: float) -> str:
    """Classify measured tip voltage into HIGH, LOW, FLOAT, or INVALID."""
    if voltage_v < -0.3 or voltage_v > TTL_VCC_MAX_SAFE:
        return "INVALID"
    if voltage_v <= TTL_VIL_MAX:
        return "LOW"
    if voltage_v >= TTL_VIH_MIN:
        return "HIGH"
    return "FLOAT"


@dataclass
class ProbePacket:
    protocol_version: str
    device_id: str
    firmware_version: str
    is_demo_device: bool
    timestamp_ms: int
    channels: List[Dict[str, Any]]

    def to_json(self) -> str:
        return json.dumps(
            {
                "protocol_version": self.protocol_version,
                "device_id": self.device_id,
                "firmware_version": self.firmware_version,
                "is_demo_device": self.is_demo_device,
                "timestamp_ms": self.timestamp_ms,
                "channels": self.channels,
            }
        )


def parse_probe_packet(raw_line: str) -> ProbePacket:
    """Parse and validate a newline-delimited JSON USB packet from the Smart Probe."""
    data = json.loads(raw_line)
    version = str(data.get("protocol_version", ""))
    if version != PROTOCOL_VERSION:
        raise ValueError(f"Unsupported probe protocol version '{version}'; expected '{PROTOCOL_VERSION}'.")

    channels = data.get("channels", [])
    if not isinstance(channels, list) or not channels:
        raise ValueError("Probe packet must include a non-empty 'channels' list.")

    normalized_channels: List[Dict[str, Any]] = []
    for ch in channels:
        voltage = float(ch["voltage_v"])
        expected_state = classify_ttl_voltage(voltage)
        normalized_channels.append(
            {
                "channel": int(ch["channel"]),
                "target_node": str(ch.get("target_node", f"CH{ch['channel']}")),
                "voltage_v": round(voltage, 3),
                "logic_state": expected_state,
                "is_valid": bool(ch.get("is_valid", True)) and expected_state != "INVALID",
                "is_demo_measurement": bool(data.get("is_demo_device", True)),
            }
        )

    return ProbePacket(
        protocol_version=version,
        device_id=str(data["device_id"]),
        firmware_version=str(data.get("firmware_version", "unknown")),
        is_demo_device=bool(data.get("is_demo_device", True)),
        timestamp_ms=int(data.get("timestamp_ms", 0)),
        channels=normalized_channels,
    )
