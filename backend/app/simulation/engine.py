"""Deterministic digital logic simulation engine and truth-table generator."""

from __future__ import annotations

import copy
from typing import Any, Dict, List, Set

from app.data.ic_library import get_ic_model
from app.simulation.breadboard import (
    build_netlist,
    ic_pin_to_breadboard_node,
    resolve_breadboard_strip,
)
from app.simulation.types import LogicLevel, PinState, SimulationResult, ValidationIssue
from app.simulation.validator import validate_circuit_dict


def _eval_two_input_gate(op: str, a: LogicLevel, b: LogicLevel) -> LogicLevel:
    if a == LogicLevel.CONTENTION or b == LogicLevel.CONTENTION:
        return LogicLevel.CONTENTION
    # Deterministic handling of UNKNOWN inputs (no guessing)
    if op == "AND":
        if a == LogicLevel.LOW or b == LogicLevel.LOW:
            return LogicLevel.LOW
        if a == LogicLevel.HIGH and b == LogicLevel.HIGH:
            return LogicLevel.HIGH
        return LogicLevel.UNKNOWN
    if op == "NAND":
        if a == LogicLevel.LOW or b == LogicLevel.LOW:
            return LogicLevel.HIGH
        if a == LogicLevel.HIGH and b == LogicLevel.HIGH:
            return LogicLevel.LOW
        return LogicLevel.UNKNOWN
    if op == "OR":
        if a == LogicLevel.HIGH or b == LogicLevel.HIGH:
            return LogicLevel.HIGH
        if a == LogicLevel.LOW and b == LogicLevel.LOW:
            return LogicLevel.LOW
        return LogicLevel.UNKNOWN
    if op == "NOR":
        if a == LogicLevel.HIGH or b == LogicLevel.HIGH:
            return LogicLevel.LOW
        if a == LogicLevel.LOW and b == LogicLevel.LOW:
            return LogicLevel.HIGH
        return LogicLevel.UNKNOWN
    if op == "XOR":
        if a in (LogicLevel.LOW, LogicLevel.HIGH) and b in (LogicLevel.LOW, LogicLevel.HIGH):
            return LogicLevel.HIGH if a != b else LogicLevel.LOW
        return LogicLevel.UNKNOWN
    return LogicLevel.UNKNOWN


def _eval_ic_outputs(model: Dict[str, Any], pin_levels: Dict[int, LogicLevel], powered: bool) -> Dict[int, LogicLevel]:
    if not powered:
        return {p["pin"]: LogicLevel.UNKNOWN for p in model["pins"] if p["role"] == "output"}

    lm = model["logic_model"]
    lm_type = lm["type"]
    outputs: Dict[int, LogicLevel] = {}

    if lm_type == "quad_2input":
        op = lm["op"]
        for gate in lm["gates"]:
            p_a, p_b = gate["inputs"]
            outputs[gate["output"]] = _eval_two_input_gate(op, pin_levels[p_a], pin_levels[p_b])
        return outputs

    if lm_type == "hex_inverter":
        for gate in lm["gates"]:
            p_a = gate["inputs"][0]
            val = pin_levels[p_a]
            if val == LogicLevel.LOW:
                outputs[gate["output"]] = LogicLevel.HIGH
            elif val == LogicLevel.HIGH:
                outputs[gate["output"]] = LogicLevel.LOW
            else:
                outputs[gate["output"]] = LogicLevel.UNKNOWN
        return outputs

    if lm_type == "decoder_3to8":
        sel = lm["select_pins"]
        en = lm["enable_pins"]
        out_pins = lm["output_pins"]
        g1 = pin_levels[en["G1"]]
        g2a = pin_levels[en["G2A_N"]]
        g2b = pin_levels[en["G2B_N"]]

        # Disabled when G1=0 or G2A_N=1 or G2B_N=1
        if g1 == LogicLevel.LOW or g2a == LogicLevel.HIGH or g2b == LogicLevel.HIGH:
            return {pin: LogicLevel.HIGH for pin in out_pins.values()}

        if g1 != LogicLevel.HIGH or g2a != LogicLevel.LOW or g2b != LogicLevel.LOW:
            return {pin: LogicLevel.UNKNOWN for pin in out_pins.values()}

        a, b, c = pin_levels[sel["A"]], pin_levels[sel["B"]], pin_levels[sel["C"]]
        if any(x not in (LogicLevel.LOW, LogicLevel.HIGH) for x in (a, b, c)):
            return {pin: LogicLevel.UNKNOWN for pin in out_pins.values()}

        idx = (1 if a == LogicLevel.HIGH else 0) + (2 if b == LogicLevel.HIGH else 0) + (4 if c == LogicLevel.HIGH else 0)
        return {pin: (LogicLevel.LOW if out_idx == idx else LogicLevel.HIGH) for out_idx, pin in out_pins.items()}

    if lm_type == "mux_8to1":
        strobe = pin_levels[lm["strobe_n_pin"]]
        y_pin = lm["output_y_pin"]
        w_pin = lm["output_w_pin"]

        if strobe == LogicLevel.HIGH:
            return {y_pin: LogicLevel.LOW, w_pin: LogicLevel.HIGH}
        if strobe != LogicLevel.LOW:
            return {y_pin: LogicLevel.UNKNOWN, w_pin: LogicLevel.UNKNOWN}

        sel = lm["select_pins"]
        a, b, c = pin_levels[sel["A"]], pin_levels[sel["B"]], pin_levels[sel["C"]]
        if any(x not in (LogicLevel.LOW, LogicLevel.HIGH) for x in (a, b, c)):
            return {y_pin: LogicLevel.UNKNOWN, w_pin: LogicLevel.UNKNOWN}

        idx = (1 if a == LogicLevel.HIGH else 0) + (2 if b == LogicLevel.HIGH else 0) + (4 if c == LogicLevel.HIGH else 0)
        d_val = pin_levels[lm["data_pins"][idx]]
        if d_val == LogicLevel.HIGH:
            return {y_pin: LogicLevel.HIGH, w_pin: LogicLevel.LOW}
        if d_val == LogicLevel.LOW:
            return {y_pin: LogicLevel.LOW, w_pin: LogicLevel.HIGH}
        return {y_pin: LogicLevel.UNKNOWN, w_pin: LogicLevel.UNKNOWN}

    return outputs


def simulate_circuit(circuit: Dict[str, Any]) -> SimulationResult:
    """Run deterministic fixed-point digital simulation over the physical breadboard netlist."""
    issues = validate_circuit_dict(circuit)
    has_fatal = any(i.severity == "error" and i.code in {"INVALID_SCHEMA", "UNSUPPORTED_IC", "IC_OUT_OF_BOUNDS", "IC_OVERLAP", "INVALID_SWITCH", "INVALID_LED", "INVALID_WIRE_NODE", "POWER_SHORT_CIRCUIT"} for i in issues)

    if has_fatal:
        return SimulationResult(valid=False, power_ok=False, issues=issues)

    uf, _ = build_netlist(circuit)

    # Identify +5V and GND roots
    vcc_roots = {uf.find("rail:top:+5V"), uf.find("rail:bot:+5V")}
    gnd_roots = {uf.find("rail:top:GND"), uf.find("rail:bot:GND")}

    # Collect every node->net mapping for UI inspection
    node_to_net: Dict[str, str] = {}
    for rail in ("rail:top:+5V", "rail:top:GND", "rail:bot:+5V", "rail:bot:GND"):
        node_to_net[rail] = uf.find(rail)

    # Collect static drivers (power rails + switches)
    static_drivers: Dict[str, Set[LogicLevel]] = {}
    for vr in vcc_roots:
        static_drivers.setdefault(vr, set()).add(LogicLevel.HIGH)
    for gr in gnd_roots:
        static_drivers.setdefault(gr, set()).add(LogicLevel.LOW)

    for sw in circuit.get("switches", []):
        hole = f"bb:{int(sw['col'])}:{sw['row']}"
        net = uf.find(resolve_breadboard_strip(hole))
        node_to_net[hole] = net
        level = LogicLevel.HIGH if int(sw.get("state", 0)) == 1 else LogicLevel.LOW
        static_drivers.setdefault(net, set()).add(level)

    # Track IC metadata and whether each IC has valid VCC + GND
    ic_infos: List[Dict[str, Any]] = []
    all_power_ok = True
    for ic in circuit.get("ic_placements", []):
        ic_id = str(ic["id"])
        model = get_ic_model(str(ic["part_number"]))
        pin_count = int(model["pin_count"])
        start_col = int(ic["start_col"])
        orientation = str(ic.get("orientation", "normal"))

        pin_nets: Dict[int, str] = {}
        for p in range(1, pin_count + 1):
            hole = ic_pin_to_breadboard_node(start_col, p, pin_count, orientation)
            net = uf.find(resolve_breadboard_strip(hole))
            pin_nets[p] = net
            node_to_net[hole] = net

        vcc_ok = all(pin_nets[p["pin"]] in vcc_roots for p in model["pins"] if p["role"] == "vcc")
        gnd_ok = all(pin_nets[p["pin"]] in gnd_roots for p in model["pins"] if p["role"] == "gnd")
        powered = vcc_ok and gnd_ok
        if not powered:
            all_power_ok = False

        ic_infos.append({
            "id": ic_id,
            "model": model,
            "pin_nets": pin_nets,
            "powered": powered,
        })

    # Fixed-point logic propagation
    net_levels: Dict[str, LogicLevel] = {}
    for _ in range(16):
        next_drivers: Dict[str, Set[LogicLevel]] = {k: set(v) for k, v in static_drivers.items()}

        for info in ic_infos:
            pin_levels = {
                p: net_levels.get(net, LogicLevel.UNKNOWN)
                for p, net in info["pin_nets"].items()
            }
            outputs = _eval_ic_outputs(info["model"], pin_levels, info["powered"])
            for out_pin, out_level in outputs.items():
                if out_level != LogicLevel.UNKNOWN:
                    out_net = info["pin_nets"][out_pin]
                    next_drivers.setdefault(out_net, set()).add(out_level)

        next_levels: Dict[str, LogicLevel] = {}
        all_nets = set(uf.parent.values()) | set(next_drivers.keys())
        for net in all_nets:
            root = uf.find(net)
            vals = next_drivers.get(root, set())
            if len(vals) > 1:
                next_levels[root] = LogicLevel.CONTENTION
            elif len(vals) == 1:
                next_levels[root] = next(iter(vals))
            else:
                next_levels[root] = LogicLevel.UNKNOWN

        if next_levels == net_levels:
            break
        net_levels = next_levels

    # Detect output contention and floating inputs on used gates
    for net, lvl in net_levels.items():
        if lvl == LogicLevel.CONTENTION:
            issues.append(
                ValidationIssue(
                    "error",
                    "SIGNAL_CONTENTION",
                    f"Net '{net}' has conflicting logic drivers (HIGH and LOW shorted together).",
                    node=net,
                )
            )

    pin_states: Dict[str, List[Dict[str, object]]] = {}
    for info in ic_infos:
        ic_id = info["id"]
        model = info["model"]
        p_list: List[Dict[str, object]] = []
        for p_meta in model["pins"]:
            p_num = p_meta["pin"]
            net = info["pin_nets"][p_num]
            lvl = net_levels.get(net, LogicLevel.UNKNOWN)
            p_list.append(
                PinState(
                    pin=p_num,
                    name=p_meta["name"],
                    role=p_meta["role"],
                    net_id=net,
                    level=lvl,
                ).to_dict()
            )

        # Check floating input on gates whose output is connected to a non-trivial net (e.g., an LED or another gate)
        lm = model["logic_model"]
        if lm["type"] in ("quad_2input", "hex_inverter"):
            for gate in lm["gates"]:
                out_net = info["pin_nets"][gate["output"]]
                out_connected = any(
                    uf.find(resolve_breadboard_strip(f"bb:{int(led['col'])}:{led['row']}")) == out_net
                    for led in circuit.get("leds", [])
                ) or len([1 for w in circuit.get("wires", []) if uf.find(resolve_breadboard_strip(str(w["from"]))) == out_net]) > 0
                if out_connected:
                    for in_pin in gate["inputs"]:
                        in_net = info["pin_nets"][in_pin]
                        if net_levels.get(in_net, LogicLevel.UNKNOWN) == LogicLevel.UNKNOWN:
                            issues.append(
                                ValidationIssue(
                                    "warning",
                                    "FLOATING_INPUT",
                                    f"IC {ic_id} pin {in_pin} ({gate['id']}) is floating (unconnected input).",
                                    node=in_net,
                                    component_id=ic_id,
                                )
                            )

        pin_states[ic_id] = p_list

    # Compute LED states
    led_states: Dict[str, Dict[str, object]] = {}
    for led in circuit.get("leds", []):
        led_id = str(led["id"])
        hole = f"bb:{int(led['col'])}:{led['row']}"
        net = uf.find(resolve_breadboard_strip(hole))
        node_to_net[hole] = net
        lvl = net_levels.get(net, LogicLevel.UNKNOWN)
        led_states[led_id] = {
            "id": led_id,
            "label": led.get("label", led_id),
            "color": led.get("color", "green"),
            "net_id": net,
            "level": lvl.value,
            "lit": lvl == LogicLevel.HIGH,
        }

    is_valid = not any(i.severity == "error" for i in issues)
    return SimulationResult(
        valid=is_valid,
        power_ok=all_power_ok and not any(i.code == "POWER_SHORT_CIRCUIT" for i in issues),
        issues=issues,
        net_levels={k: v.value for k, v in net_levels.items()},
        pin_states=pin_states,
        led_states=led_states,
        node_to_net=node_to_net,
    )


def generate_truth_table(circuit: Dict[str, Any]) -> Dict[str, Any]:
    """Enumerate all binary input combinations for switches (up to 6 switches) and record LED outputs."""
    switches = circuit.get("switches", [])
    leds = circuit.get("leds", [])

    if len(switches) > 6:
        return {
            "supported": False,
            "reason": "Truth table enumeration is capped at 6 input switches (64 combinations).",
            "columns": [],
            "rows": [],
        }

    if not switches:
        sim = simulate_circuit(circuit)
        row = {str(l.get("label", l["id"])): sim.led_states.get(str(l["id"]), {}).get("level", "X") for l in leds}
        return {
            "supported": True,
            "input_columns": [],
            "output_columns": [str(l.get("label", l["id"])) for l in leds],
            "rows": [row] if leds else [],
            "valid": sim.valid,
        }

    input_cols = [str(sw.get("label", sw["id"])) for sw in switches]
    output_cols = [str(led.get("label", led["id"])) for led in leds]
    rows: List[Dict[str, str]] = []

    total = 1 << len(switches)
    for mask in range(total):
        test_circuit = copy.deepcopy(circuit)
        row: Dict[str, str] = {}
        for idx, sw in enumerate(test_circuit["switches"]):
            bit = (mask >> (len(switches) - 1 - idx)) & 1
            sw["state"] = bit
            row[input_cols[idx]] = str(bit)

        sim = simulate_circuit(test_circuit)
        for idx, led in enumerate(leds):
            lid = str(led["id"])
            row[output_cols[idx]] = str(sim.led_states.get(lid, {}).get("level", "X"))
        rows.append(row)

    return {
        "supported": True,
        "input_columns": input_cols,
        "output_columns": output_cols,
        "rows": rows,
        "valid": True,
    }
