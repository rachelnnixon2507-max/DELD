"""Strict circuit structure and electrical rule validation."""

from __future__ import annotations

from typing import Any, Dict, List, Set

from app.data.ic_library import get_ic_model
from app.simulation.breadboard import (
    MAX_COL,
    MIN_COL,
    build_netlist,
    ic_pin_to_breadboard_node,
    resolve_breadboard_strip,
)
from app.simulation.types import ValidationIssue


def validate_circuit_dict(circuit: Dict[str, Any]) -> List[ValidationIssue]:
    """Validate structured circuit data (including AI-generated circuits) prior to simulation."""
    issues: List[ValidationIssue] = []

    if not isinstance(circuit, dict):
        return [ValidationIssue("error", "INVALID_SCHEMA", "Circuit payload must be a JSON object.")]

    occupied_ic_cols: Dict[int, str] = {}
    ic_placements = circuit.get("ic_placements", [])
    switches = circuit.get("switches", [])
    leds = circuit.get("leds", [])
    wires = circuit.get("wires", [])

    if not isinstance(ic_placements, list) or not isinstance(switches, list) or not isinstance(leds, list) or not isinstance(wires, list):
        return [ValidationIssue("error", "INVALID_SCHEMA", "ic_placements, switches, leds, and wires must be lists.")]

    # 1. Validate ICs and check physical column overlap
    for ic in ic_placements:
        ic_id = str(ic.get("id", "unknown"))
        part = str(ic.get("part_number", ""))
        try:
            model = get_ic_model(part)
        except KeyError:
            issues.append(ValidationIssue("error", "UNSUPPORTED_IC", f"Unsupported IC model '{part}'.", component_id=ic_id))
            continue

        start_col = int(ic.get("start_col", 0))
        half = int(model["pin_count"]) // 2
        end_col = start_col + half - 1
        if start_col < MIN_COL or end_col > MAX_COL:
            issues.append(
                ValidationIssue(
                    "error",
                    "IC_OUT_OF_BOUNDS",
                    f"IC {part} ({ic_id}) spans columns {start_col}-{end_col}, outside breadboard bounds ({MIN_COL}-{MAX_COL}).",
                    component_id=ic_id,
                )
            )
            continue

        for c in range(start_col, end_col + 1):
            if c in occupied_ic_cols:
                issues.append(
                    ValidationIssue(
                        "error",
                        "IC_OVERLAP",
                        f"IC {ic_id} overlaps with {occupied_ic_cols[c]} at column {c}.",
                        component_id=ic_id,
                    )
                )
                break
            occupied_ic_cols[c] = ic_id

        orientation = str(ic.get("orientation", "normal"))
        if orientation == "flipped_180":
            issues.append(
                ValidationIssue(
                    "warning",
                    "IC_ORIENTATION_REVERSED",
                    f"IC {ic.get('label', part)} is placed with 180° reversed orientation (notch right). VCC/GND pins are swapped!",
                    component_id=ic_id,
                )
            )

    # 2. Validate switches, LEDs, and wires syntax
    for sw in switches:
        try:
            resolve_breadboard_strip(f"bb:{int(sw['col'])}:{sw['row']}")
        except (KeyError, TypeError, ValueError) as exc:
            issues.append(ValidationIssue("error", "INVALID_SWITCH", str(exc), component_id=str(sw.get("id"))))

    for led in leds:
        try:
            resolve_breadboard_strip(f"bb:{int(led['col'])}:{led['row']}")
        except (KeyError, TypeError, ValueError) as exc:
            issues.append(ValidationIssue("error", "INVALID_LED", str(exc), component_id=str(led.get("id"))))

    for wire in wires:
        for end in ("from", "to"):
            node = str(wire.get(end, ""))
            try:
                resolve_breadboard_strip(node)
            except ValueError as exc:
                issues.append(ValidationIssue("error", "INVALID_WIRE_NODE", str(exc), node=node, component_id=str(wire.get("id"))))

    if any(i.severity == "error" for i in issues):
        return issues

    # 3. Build netlist and check power shorts / IC supply connections
    uf, _ = build_netlist(circuit)
    vcc_roots: Set[str] = {uf.find("rail:top:+5V"), uf.find("rail:bot:+5V")}
    gnd_roots: Set[str] = {uf.find("rail:top:GND"), uf.find("rail:bot:GND")}

    if vcc_roots & gnd_roots:
        issues.append(
            ValidationIssue(
                "error",
                "POWER_SHORT_CIRCUIT",
                "Direct short circuit detected between +5V supply rail and GND rail!",
            )
        )

    for ic in ic_placements:
        ic_id = str(ic["id"])
        model = get_ic_model(str(ic["part_number"]))
        pin_count = int(model["pin_count"])
        start_col = int(ic["start_col"])
        orientation = str(ic.get("orientation", "normal"))

        vcc_pins = [p["pin"] for p in model["pins"] if p["role"] == "vcc"]
        gnd_pins = [p["pin"] for p in model["pins"] if p["role"] == "gnd"]

        for p in vcc_pins:
            hole = ic_pin_to_breadboard_node(start_col, p, pin_count, orientation)
            net = uf.find(resolve_breadboard_strip(hole))
            if net in gnd_roots:
                issues.append(
                    ValidationIssue(
                        "error",
                        "REVERSED_POWER_POLARITY",
                        f"IC {ic.get('label', model['part_number'])} VCC (Pin {p}) is wired to GND!",
                        node=hole,
                        component_id=ic_id,
                    )
                )
            elif net not in vcc_roots:
                issues.append(
                    ValidationIssue(
                        "error",
                        "MISSING_VCC",
                        f"IC {ic.get('label', model['part_number'])} Pin {p} (VCC) is not connected to +5V.",
                        node=hole,
                        component_id=ic_id,
                    )
                )

        for p in gnd_pins:
            hole = ic_pin_to_breadboard_node(start_col, p, pin_count, orientation)
            net = uf.find(resolve_breadboard_strip(hole))
            if net in vcc_roots:
                issues.append(
                    ValidationIssue(
                        "error",
                        "REVERSED_POWER_POLARITY",
                        f"IC {ic.get('label', model['part_number'])} GND (Pin {p}) is wired to +5V!",
                        node=hole,
                        component_id=ic_id,
                    )
                )
            elif net not in gnd_roots:
                issues.append(
                    ValidationIssue(
                        "error",
                        "MISSING_GND",
                        f"IC {ic.get('label', model['part_number'])} Pin {p} (GND) is not connected to GND.",
                        node=hole,
                        component_id=ic_id,
                    )
                )

    return issues
