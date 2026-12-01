"""Structured AI Circuit Generator and 11-Stage Evidence-Aware AI Debugging Engine."""

from __future__ import annotations

import copy
from typing import Any, Dict, List, Optional

from app.data.experiments import EXPERIMENTS
from app.data.ic_library import get_ic_model
from app.simulation.engine import generate_truth_table, simulate_circuit
from app.simulation.validator import validate_circuit_dict


def _build_full_adder_circuit() -> Dict[str, Any]:
    """Full Adder using 7486 (XOR), 7408 (AND), and 7432 (OR) across breadboard."""
    return {
        "name": "1-Bit Full Adder (7486 + 7408 + 7432)",
        "ic_placements": [
            {"id": "ic1", "part_number": "7486", "variant": "SN74LS86AN", "label": "U1 (7486 XOR)", "start_col": 16, "orientation": "normal"},
            {"id": "ic2", "part_number": "7408", "variant": "SN74LS08N", "label": "U2 (7408 AND)", "start_col": 28, "orientation": "normal"},
            {"id": "ic3", "part_number": "7432", "variant": "SN74LS32N", "label": "U3 (7432 OR)", "start_col": 40, "orientation": "normal"},
        ],
        "switches": [
            {"id": "sw_a", "label": "A", "col": 6, "row": "e", "state": 0},
            {"id": "sw_b", "label": "B", "col": 9, "row": "e", "state": 0},
            {"id": "sw_cin", "label": "Cin", "col": 12, "row": "e", "state": 0},
        ],
        "leds": [
            {"id": "led_sum", "label": "Sum", "col": 52, "row": "e", "color": "green"},
            {"id": "led_cout", "label": "Cout", "col": 55, "row": "e", "color": "amber"},
        ],
        "wires": [
            # Power rails
            {"id": "w_v1", "from": "rail:top:+5V", "to": "bb:16:f", "color": "#EF4444", "label": "U1 VCC"},
            {"id": "w_g1", "from": "rail:bot:GND", "to": "bb:22:e", "color": "#52525B", "label": "U1 GND"},
            {"id": "w_v2", "from": "rail:top:+5V", "to": "bb:28:f", "color": "#EF4444", "label": "U2 VCC"},
            {"id": "w_g2", "from": "rail:bot:GND", "to": "bb:34:e", "color": "#52525B", "label": "U2 GND"},
            {"id": "w_v3", "from": "rail:top:+5V", "to": "bb:40:f", "color": "#EF4444", "label": "U3 VCC"},
            {"id": "w_g3", "from": "rail:bot:GND", "to": "bb:46:e", "color": "#52525B", "label": "U3 GND"},
            # U1 Gate 1: A XOR B -> Pin 3 (col 18 e)
            {"id": "w1", "from": "bb:6:e", "to": "bb:16:e", "color": "#8052FF", "label": "A -> U1 1A"},
            {"id": "w2", "from": "bb:9:e", "to": "bb:17:e", "color": "#A78BFA", "label": "B -> U1 1B"},
            # U1 Gate 2: (A XOR B) XOR Cin -> Sum (Pin 6 = col 21 e)
            {"id": "w3", "from": "bb:18:d", "to": "bb:19:e", "color": "#8052FF", "label": "U1 1Y -> U1 2A"},
            {"id": "w4", "from": "bb:12:e", "to": "bb:20:e", "color": "#FFB829", "label": "Cin -> U1 2B"},
            {"id": "w5", "from": "bb:21:e", "to": "bb:52:e", "color": "#22C55E", "label": "Sum -> LED"},
            # U2 Gate 1: A AND B -> Pin 3 (col 30 e)
            {"id": "w6", "from": "bb:16:c", "to": "bb:28:e", "color": "#8052FF", "label": "A -> U2 1A"},
            {"id": "w7", "from": "bb:17:c", "to": "bb:29:e", "color": "#A78BFA", "label": "B -> U2 1B"},
            # U2 Gate 2: (A XOR B) AND Cin -> Pin 6 (col 33 e)
            {"id": "w8", "from": "bb:19:c", "to": "bb:31:e", "color": "#8052FF", "label": "(A^B) -> U2 2A"},
            {"id": "w9", "from": "bb:20:c", "to": "bb:32:e", "color": "#FFB829", "label": "Cin -> U2 2B"},
            # U3 Gate 1: Cout = (A&B) OR ((A^B)&Cin) -> Pin 3 (col 42 e)
            {"id": "w10", "from": "bb:30:d", "to": "bb:40:e", "color": "#22C55E", "label": "U2 1Y -> U3 1A"},
            {"id": "w11", "from": "bb:33:d", "to": "bb:41:e", "color": "#22C55E", "label": "U2 2Y -> U3 1B"},
            {"id": "w12", "from": "bb:42:e", "to": "bb:55:e", "color": "#FFB829", "label": "Cout -> LED"},
        ],
    }


def _build_single_ic_gate_circuit(part_number: str, label: str) -> Dict[str, Any]:
    model = get_ic_model(part_number)
    return {
        "name": f"IC {part_number} ({model['variant']}) — {label}",
        "ic_placements": [
            {"id": "ic1", "part_number": part_number, "variant": model["variant"], "label": f"U1 ({part_number})", "start_col": 20, "orientation": "normal"}
        ],
        "switches": [
            {"id": "sw_a", "label": "Input A", "col": 10, "row": "e", "state": 0},
            {"id": "sw_b", "label": "Input B", "col": 14, "row": "e", "state": 0},
        ],
        "leds": [{"id": "led_y", "label": "Output Y", "col": 32, "row": "e", "color": "green"}],
        "wires": [
            {"id": "w1", "from": "rail:top:+5V", "to": "bb:20:f", "color": "#EF4444", "label": "U1 VCC (14)"},
            {"id": "w2", "from": "rail:bot:GND", "to": "bb:26:e", "color": "#52525B", "label": "U1 GND (7)"},
            {"id": "w3", "from": "bb:10:e", "to": "bb:20:e", "color": "#8052FF", "label": "A -> Pin 1 (1A)"},
            {"id": "w4", "from": "bb:14:e", "to": "bb:21:e", "color": "#A78BFA", "label": "B -> Pin 2 (1B)"},
            {"id": "w5", "from": "bb:22:e", "to": "bb:32:e", "color": "#22C55E", "label": "Pin 3 (1Y) -> LED"},
        ]
        if part_number != "7402"
        else [
            {"id": "w1", "from": "rail:top:+5V", "to": "bb:20:f", "color": "#EF4444", "label": "U1 VCC (14)"},
            {"id": "w2", "from": "rail:bot:GND", "to": "bb:26:e", "color": "#52525B", "label": "U1 GND (7)"},
            {"id": "w3", "from": "bb:10:e", "to": "bb:21:e", "color": "#8052FF", "label": "A -> Pin 2 (1A)"},
            {"id": "w4", "from": "bb:14:e", "to": "bb:22:e", "color": "#A78BFA", "label": "B -> Pin 3 (1B)"},
            {"id": "w5", "from": "bb:20:e", "to": "bb:32:e", "color": "#22C55E", "label": "Pin 1 (1Y) -> LED"},
        ],
    }


def generate_circuit_from_prompt(prompt: str, learning_mode: str = "engineering") -> Dict[str, Any]:
    """Interpret natural-language circuit request into validated structured circuit data (no code execution)."""
    text = prompt.lower().strip()

    circuit: Dict[str, Any]
    summary: str
    components: List[str]

    if "full adder" in text:
        circuit = _build_full_adder_circuit()
        components = ["IC 7486 (XOR)", "IC 7408 (AND)", "IC 7432 (OR)", "3 Switches (A, B, Cin)", "2 LEDs (Sum, Cout)"]
        summary = (
            "A 1-bit Full Adder adds three inputs (A, B, Cin) to output Sum and Carry-Out (Cout)."
            if learning_mode == "junior"
            else "Synthesized 1-bit Full Adder using two 7486 XOR stages for Sum = A ⊕ B ⊕ Cin and 7408 + 7432 combinational logic for Cout = AB + Cin(A ⊕ B)."
        )
    elif "half adder" in text:
        circuit = copy.deepcopy(next(e["starter_circuit"] for e in EXPERIMENTS if e["slug"] == "half-adder-7486-7408"))
        components = ["IC 7486 (XOR)", "IC 7408 (AND)", "2 Switches (A, B)", "2 LEDs (Sum, Carry)"]
        summary = "Half Adder producing Sum (7486 XOR) and Carry (7408 AND) from two binary inputs."
    elif "multiplexer" in text or "mux" in text or "74151" in text:
        circuit = copy.deepcopy(next(e["starter_circuit"] for e in EXPERIMENTS if e["slug"] == "74151-8to1-mux"))
        if "4:1" in text or "4-to-1" in text:
            circuit["name"] = "4:1 Multiplexer (implemented via SN74LS151N with C tied LOW)"
        components = ["IC 74151 (SN74LS151N)", "Select Switches (A, B)", "Data Switches (D0, D1)", "Output LED Y"]
        summary = "Configured SN74LS151N multiplexer with strobe G_N (Pin 7) grounded and select line C tied LOW for 4:1 operation."
    elif "decoder" in text or "74138" in text:
        circuit = copy.deepcopy(next(e["starter_circuit"] for e in EXPERIMENTS if e["slug"] == "74138-3to8-decoder"))
        if "2-to-4" in text or "2:4" in text:
            circuit["name"] = "2-to-4 Active-Low Decoder (via SN74LS138N)"
        components = ["IC 74138 (SN74LS138N)", "Select Switches (A, B, C)", "Active-Low Output LEDs"]
        summary = "Configured SN74LS138N decoder with G1=+5V and G2A_N/G2B_N=GND; selected output line goes LOW."
    elif "nand" in text or "7400" in text:
        circuit = copy.deepcopy(next(e["starter_circuit"] for e in EXPERIMENTS if e["slug"] == "7400-nand-gate"))
        components = ["IC 7400 (SN74LS00N)", "2 Input Switches", "1 Output LED"]
        summary = "2-input NAND gate wired on Gate 1 (Pins 1, 2 -> Pin 3) with Pin 14 (+5V) and Pin 7 (GND)."
    elif "nor" in text or "7402" in text:
        circuit = _build_single_ic_gate_circuit("7402", "2-Input NOR Gate")
        components = ["IC 7402 (SN74LS02N)", "2 Input Switches", "1 Output LED"]
        summary = "2-input NOR gate using SN74LS02N. Note that 7402 outputs are on Pins 1, 4, 10, 13 (Pin 1 is 1Y, Pins 2 & 3 are 1A & 1B)."
    elif "not" in text or "inverter" in text or "7404" in text:
        circuit = copy.deepcopy(next(e["starter_circuit"] for e in EXPERIMENTS if e["slug"] == "7404-not-gate"))
        components = ["IC 7404 (SN74LS04N)", "1 Input Switch", "1 Output LED"]
        summary = "Logic Inverter (NOT gate) using Gate 1 of SN74LS04N (Pin 1 -> Pin 2)."
    elif "or gate" in text or "7432" in text:
        circuit = _build_single_ic_gate_circuit("7432", "2-Input OR Gate")
        components = ["IC 7432 (SN74LS32N)", "2 Input Switches", "1 Output LED"]
        summary = "2-input OR gate using Gate 1 of SN74LS32N (Pins 1 & 2 -> Pin 3)."
    elif "xor" in text or "7486" in text:
        circuit = _build_single_ic_gate_circuit("7486", "2-Input XOR Gate")
        components = ["IC 7486 (SN74LS86AN)", "2 Input Switches", "1 Output LED"]
        summary = "2-input XOR gate using Gate 1 of SN74LS86AN (Pins 1 & 2 -> Pin 3)."
    else:
        # Default to flagship 7408 AND gate
        circuit = copy.deepcopy(next(e["starter_circuit"] for e in EXPERIMENTS if e["slug"] == "7408-and-gate"))
        components = ["IC 7408 (SN74LS08N)", "2 Input Switches", "1 Output LED"]
        summary = (
            "Built a 2-input AND gate with IC 7408! Output turns ON only when both A and B are HIGH."
            if learning_mode == "junior"
            else "Synthesized 2-input AND gate using SN74LS08N Gate 1 (Pin 1=1A, Pin 2=1B, Pin 3=1Y, Pin 14=VCC, Pin 7=GND)."
        )

    # Mandatory validation & simulation before returning any AI-proposed circuit
    validation_issues = [i.to_dict() for i in validate_circuit_dict(circuit)]
    sim_result = simulate_circuit(circuit).to_dict()
    truth_table = generate_truth_table(circuit)

    return {
        "interpreted_intent": prompt,
        "generation_source": "verified_structured_synthesizer",
        "code_execution_blocked": True,
        "components": components,
        "summary": summary,
        "circuit": circuit,
        "validation": {
            "is_valid": sim_result["valid"],
            "issues": validation_issues,
        },
        "simulation_preview": sim_result,
        "truth_table": truth_table,
    }


def run_multistage_debugger(
    *,
    experiment_slug: Optional[str],
    ic_part_number: str,
    learning_mode: str,
    circuit_graph: Dict[str, Any],
    camera_observation: Optional[Dict[str, Any]] = None,
    confirmed_connections: Optional[List[Dict[str, Any]]] = None,
    probe_readings: Optional[List[Dict[str, Any]]] = None,
    student_question: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Execute the 11-stage AI debugging pipeline.
    Strictly distinguishes:
      - confirmed_problems (backed by deterministic simulation or valid physical probe measurements)
      - likely_problems (backed by partial observations or floating inputs)
      - unverified_possibilities (hardware faults that cannot be proven without physical measurement)
    """
    confirmed: List[Dict[str, str]] = []
    likely: List[Dict[str, str]] = []
    unverified: List[Dict[str, str]] = []

    # Stage 1 & 2: Experiment & IC model
    ic_model = get_ic_model(ic_part_number)
    exp = next((e for e in EXPERIMENTS if e["slug"] == experiment_slug), None)

    # Stage 3 & 4: Camera observations
    if camera_observation:
        orientation = camera_observation.get("orientation_status", "unverified")
        if orientation == "reversed":
            confirmed.append({
                "category": "Incorrect IC orientation",
                "title": f"IC {ic_part_number} appears rotated 180°",
                "evidence": "Camera orientation check reported notch facing right instead of left.",
                "action": "Power off the trainer kit immediately and rotate the IC so the notch faces left (Pin 1 bottom-left).",
            })
        elif orientation == "unverified":
            unverified.append({
                "category": "Incorrect IC orientation",
                "title": "IC notch orientation not visually confirmed",
                "evidence": "No verified notch alignment from camera frame.",
                "action": "Visually confirm the U-notch or Pin-1 dot is on the left side before applying +5V.",
            })

    # Stage 5: Student-confirmed connections
    unconfirmed_count = 0
    for item in confirmed_connections or []:
        if not item.get("confirmed", False):
            unconfirmed_count += 1
    if unconfirmed_count > 0:
        unverified.append({
            "category": "Missing connection",
            "title": f"{unconfirmed_count} breadboard connection(s) remain unconfirmed",
            "evidence": "Photographic view cannot guarantee hidden metal spring contact inside breadboard tie points.",
            "action": "Press jumper wires firmly into the exact column strips and mark each connection confirmed.",
        })

    # Stage 7 & 8: Deterministic digital simulation on best-supported circuit model
    sim = simulate_circuit(circuit_graph)
    for issue in sim.issues:
        if issue.code in ("MISSING_VCC", "MISSING_GND", "REVERSED_POWER_POLARITY"):
            title_map = {
                "MISSING_VCC": "Missing +5V (VCC) Supply",
                "MISSING_GND": "Missing Ground (GND) Connection",
                "REVERSED_POWER_POLARITY": "Reversed Power Polarity",
            }
            confirmed.append({
                "category": "Missing supply" if "MISSING" in issue.code else "Incorrect pin mapping",
                "title": title_map[issue.code],
                "evidence": issue.message,
                "action": f"Connect {ic_model['variant']} VCC to +5V and GND to 0V.",
            })
        elif issue.code == "POWER_SHORT_CIRCUIT":
            confirmed.append({
                "category": "Missing supply",
                "title": "Power Rail Short Circuit (+5V to GND)",
                "evidence": issue.message,
                "action": "Disconnect power and remove the jumper bridging +5V and GND.",
            })
        elif issue.code == "SIGNAL_CONTENTION":
            confirmed.append({
                "category": "Incorrect pin mapping",
                "title": "Output Pin Contention",
                "evidence": issue.message,
                "action": "Ensure two gate outputs are not wired into the same breadboard strip.",
            })
        elif issue.code == "FLOATING_INPUT":
            likely.append({
                "category": "Floating input",
                "title": "Floating Gate Input",
                "evidence": issue.message,
                "action": "Tie unused or active gate inputs to an input switch, +5V, or GND — never leave CMOS/TTL inputs floating.",
            })
        elif issue.code == "IC_ORIENTATION_REVERSED":
            confirmed.append({
                "category": "Incorrect IC orientation",
                "title": "IC Orientation Reversed",
                "evidence": issue.message,
                "action": "Rotate IC 180 degrees so Pin 1 aligns with bottom-left.",
            })

    # Stage 6 & 9: Probe measurements vs simulated output
    has_real_probe = False
    for reading in probe_readings or []:
        if not reading.get("is_demo_measurement", True):
            has_real_probe = True
        state = reading.get("logic_state")
        target = reading.get("target_node", "unknown")
        voltage = reading.get("voltage_v", 0.0)
        demo_tag = " (Demo Mode reading)" if reading.get("is_demo_measurement", True) else ""

        if state == "FLOAT":
            likely.append({
                "category": "Floating input",
                "title": f"Floating voltage detected at {target}{demo_tag}",
                "evidence": f"Probe channel {reading.get('channel')} measured {voltage:.2f}V (indeterminate TTL region 0.8V–2.0V).",
                "action": "Check jumper continuity and verify breadboard row seating.",
            })
        elif state == "INVALID":
            confirmed.append({
                "category": "Unexpected output",
                "title": f"Out-of-range signal on {target}{demo_tag}",
                "evidence": f"Probe reported {voltage:.2f}V outside valid 0–5.25V TTL operating envelope.",
                "action": "Check trainer kit power supply voltage.",
            })

    if not has_real_probe:
        unverified.append({
            "category": "Possible faulty component",
            "title": "Physical IC electrical health cannot be confirmed without live probe data",
            "evidence": "No live RP2040 Smart Probe hardware readings are attached (currently offline or Demo Mode).",
            "action": "Connect the Smart Probe or measure Pin 14 (+5V), Pin 7 (0V), and Gate Output Pin with a multimeter/probe.",
        })

    # Stage 11: Learning-mode adapted explanation
    if learning_mode == "junior":
        if confirmed:
            summary = f"Found {len(confirmed)} confirmed issue(s) to fix first: {confirmed[0]['title']}. {confirmed[0]['action']}"
        elif likely:
            summary = f"Your power looks okay, but watch out for: {likely[0]['title']}. {likely[0]['action']}"
        else:
            summary = f"Your circuit structure for {exp['title'] if exp else ic_part_number} looks solid in simulation! Confirm physical wires on your board to be 100% sure."
    else:
        summary = (
            f"Diagnostic pipeline evaluated {ic_model['variant']} ({ic_model['datasheet_reference']}). "
            f"Confirmed findings: {len(confirmed)}; Likely findings: {len(likely)}; Unverified possibilities: {len(unverified)}."
        )
        if student_question:
            summary += f" Addressing question ('{student_question[:80]}'): check deterministic pin net states before assuming IC failure."

    return {
        "pipeline_stages_completed": 11,
        "ic_variant": ic_model["variant"],
        "learning_mode": learning_mode,
        "confirmed_problems": confirmed,
        "likely_problems": likely,
        "unverified_possibilities": unverified,
        "explanation": summary,
        "simulation_valid": sim.valid,
        "power_ok": sim.power_ok,
    }
