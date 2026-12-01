"""CircuitMind LiveLab Physical-to-Digital Twin and honest hardware status service."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List

from app.data.experiments import EXPERIMENTS, TRAINER_KITS
from app.simulation.engine import simulate_circuit


def inspect_uploaded_photo_metadata(
    filename: str,
    byte_size: int,
    expected_ic_part: str,
) -> Dict[str, Any]:
    """
    Analyze uploaded physical circuit photograph metadata.
    CRITICAL RULE: Never fabricate computer-vision detections or hidden electrical connectivity.
    Unless a configured vision model inspects the image, detections are explicitly flagged as
    awaiting visual/manual confirmation.
    """
    return {
        "status": "awaiting_confirmation",
        "hardware_vision_mode": "manual_assisted_demo",
        "image_filename": filename,
        "image_size_bytes": byte_size,
        "expected_ic_part": expected_ic_part,
        "detected_ic_part": None,
        "orientation_status": "unverified",
        "confidence": 0.0,
        "notice": (
            "Photo uploaded successfully. Automated CV inference requires an active vision model key; "
            "CircuitMind will never fabricate IC markings or hidden breadboard connectivity. "
            "Please confirm IC orientation and jumper connections below."
        ),
        "required_manual_checks": [
            {"id": "chk_notch", "label": f"IC {expected_ic_part} notch faces LEFT (Pin 1 at bottom-left)", "confirmed": False},
            {"id": "chk_vcc", "label": "VCC pin wired securely to +5V rail", "confirmed": False},
            {"id": "chk_gnd", "label": "GND pin wired securely to GND rail", "confirmed": False},
            {"id": "chk_inputs", "label": "Input switches wired to gate inputs (no floating pins)", "confirmed": False},
            {"id": "chk_output", "label": "Gate output wired to LED / Smart Probe channel", "confirmed": False},
        ],
    }


def build_physical_to_digital_twin(
    *,
    experiment_slug: str,
    trainer_kit_slug: str,
    confirmed_connections: List[Dict[str, Any]],
    probe_channels: List[Dict[str, Any]],
    hardware_connected: bool = False,
) -> Dict[str, Any]:
    """Merge confirmed physical observations and probe readings against virtual simulation."""
    exp = next((e for e in EXPERIMENTS if e["slug"] == experiment_slug), EXPERIMENTS[0])
    kit = next((k for k in TRAINER_KITS if k["slug"] == trainer_kit_slug), TRAINER_KITS[0])

    intended_circuit = exp["starter_circuit"]
    sim = simulate_circuit(intended_circuit)

    confirmed_count = sum(1 for c in confirmed_connections if c.get("confirmed"))
    total_checks = len(confirmed_connections)

    mismatches: List[Dict[str, str]] = []
    comparisons: List[Dict[str, Any]] = []

    for ch in probe_channels:
        target = ch.get("target_node", "")
        measured_state = ch.get("logic_state", "FLOAT")
        is_demo = ch.get("is_demo_measurement", True)

        # Look up simulated LED or pin level if mapped
        expected_state = "UNKNOWN"
        for led in sim.led_states.values():
            if led["label"] == target or led["id"] == target:
                expected_state = "HIGH" if led["level"] == "1" else ("LOW" if led["level"] == "0" else "FLOAT")

        matches = expected_state == measured_state if expected_state != "UNKNOWN" else None
        comparisons.append({
            "channel": ch.get("channel"),
            "target_node": target,
            "simulated_expected": expected_state,
            "physically_measured": measured_state,
            "voltage_v": ch.get("voltage_v"),
            "matches": matches,
            "source_label": "Demo Mode (Simulated Probe)" if is_demo else "Live Smart Probe Hardware",
        })

        if matches is False:
            mismatches.append({
                "node": target,
                "expected": expected_state,
                "measured": measured_state,
                "severity": "error",
                "note": "Measured logic level differs from simulated twin.",
            })

    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "mode": "hardware_connected" if hardware_connected else "demo_mode",
        "experiment_slug": exp["slug"],
        "trainer_kit": kit["name"],
        "simulation_valid": sim.valid,
        "confirmed_connections": f"{confirmed_count}/{total_checks}" if total_checks else "0/0",
        "comparisons": comparisons,
        "mismatches": mismatches,
    }
