"""Structured electronics experiments library with starter circuits and Junior/Engineering guides."""

from __future__ import annotations

from typing import Any, Dict, List


TRAINER_KITS: List[Dict[str, Any]] = [
    {
        "id": "kit-std-ttl-830",
        "slug": "standard-ttl-830",
        "name": "Standard College Digital IC Trainer Kit (830-Tie Breadboard)",
        "manufacturer": "Academic Standard TTL Bench",
        "supply_voltage_v": 5.0,
        "switch_count": 8,
        "led_count": 8,
        "breadboard_tie_points": 830,
        "regions": ["+5V / GND Power Supply", "8 Logic Input Toggle Switches (SW0-SW7)", "8 Buffered LED Indicators (L0-L7)", "830-Point Breadboard"],
    },
    {
        "id": "kit-compact-edu",
        "slug": "compact-edu-400",
        "name": "CircuitMind Junior Starter Kit (400-Tie Breadboard)",
        "manufacturer": "CircuitMind Edu",
        "supply_voltage_v": 5.0,
        "switch_count": 4,
        "led_count": 4,
        "breadboard_tie_points": 400,
        "regions": ["5V USB Regulated Rail", "4 Push/Slide Switches", "4 Resistor-Protected LEDs", "400-Point Breadboard"],
    },
]


def _make_7408_starter_circuit() -> Dict[str, Any]:
    """Verified 7408 Quad 2-Input AND Gate circuit on standard 63-column breadboard."""
    return {
        "name": "IC 7408 — 2-Input AND Gate (Gate 1)",
        "ic_placements": [
            {
                "id": "ic1",
                "part_number": "7408",
                "variant": "SN74LS08N",
                "label": "U1 (7408)",
                "start_col": 20,
                "orientation": "normal",  # notch left: bottom row e pins 1..7 (cols 20..26), top row f pins 14..8 (cols 20..26)
            }
        ],
        "switches": [
            {"id": "sw_a", "label": "Input A", "col": 10, "row": "e", "state": 0},
            {"id": "sw_b", "label": "Input B", "col": 14, "row": "e", "state": 0},
        ],
        "leds": [
            {"id": "led_y", "label": "Output Y", "col": 32, "row": "e", "color": "green"},
        ],
        "wires": [
            # Power & Ground to U1 (Pin 14 = col 20 top, Pin 7 = col 26 bottom)
            {"id": "w1", "from": "rail:top:+5V", "to": "bb:20:f", "color": "#EF4444", "label": "U1 VCC (Pin 14)"},
            {"id": "w2", "from": "rail:bot:GND", "to": "bb:26:e", "color": "#52525B", "label": "U1 GND (Pin 7)"},
            # Inputs to Gate 1 (Pin 1 = col 20 e, Pin 2 = col 21 e)
            {"id": "w3", "from": "bb:10:e", "to": "bb:20:e", "color": "#8052FF", "label": "SW A -> Pin 1 (1A)"},
            {"id": "w4", "from": "bb:14:e", "to": "bb:21:e", "color": "#A78BFA", "label": "SW B -> Pin 2 (1B)"},
            # Output Gate 1 (Pin 3 = col 22 e) to LED
            {"id": "w5", "from": "bb:22:e", "to": "bb:32:e", "color": "#22C55E", "label": "Pin 3 (1Y) -> LED Y"},
        ],
    }


EXPERIMENTS: List[Dict[str, Any]] = [
    {
        "id": "exp-7408-and",
        "slug": "7408-and-gate",
        "title": "Verification of 2-Input AND Gate using IC 7408",
        "category": "Basic logic gates",
        "difficulty": "Beginner",
        "target_mode": "both",
        "ic_part_number": "7408",
        "aim": "To construct, simulate, and physically verify the truth table of a 2-input AND logic gate using TTL IC SN74LS08N.",
        "components": ["IC 7408 (SN74LS08N)", "2 Input Switches (A, B)", "1 Output LED + 330Ω Resistor", "+5V DC Power Supply", "Jumper Wires", "830-Point Breadboard"],
        "procedure": [
            "Place IC 7408 across the center ravine of the breadboard with the orientation notch facing left (Pin 1 at bottom-left).",
            "Connect Pin 14 (VCC) to the +5V power rail and Pin 7 (GND) to the Ground rail.",
            "Connect Input Switch A to Pin 1 (1A) and Input Switch B to Pin 2 (1B).",
            "Connect Pin 3 (1Y) to Output LED Y (with current-limiting resistor to GND).",
            "Toggle all four input combinations (00, 01, 10, 11) and record LED / Smart Probe output states.",
        ],
        "expected_truth_table": [
            {"A": 0, "B": 0, "Y": 0},
            {"A": 0, "B": 1, "Y": 0},
            {"A": 1, "B": 0, "Y": 0},
            {"A": 1, "B": 1, "Y": 1},
        ],
        "junior_notes": "An AND gate works like two switches in series: the light turns ON only when BOTH Input A and Input B are ON (1).",
        "engineering_notes": "SN74LS08N operates at 4.75V–5.25V. Always verify Pin 14 (+5V) and Pin 7 (GND) before toggling inputs; leaving TTL inputs floating may read as HIGH due to internal emitter pull-up, masking open-wire faults.",
        "starter_circuit": _make_7408_starter_circuit(),
    },
    {
        "id": "exp-7400-nand",
        "slug": "7400-nand-gate",
        "title": "Universal NAND Gate Verification using IC 7400",
        "category": "Basic logic gates",
        "difficulty": "Beginner",
        "target_mode": "both",
        "ic_part_number": "7400",
        "aim": "To study the universal NAND gate operation and verify its truth table using IC SN74LS00N.",
        "components": ["IC 7400 (SN74LS00N)", "2 Input Switches", "1 Output LED", "+5V Supply", "Jumper Wires"],
        "procedure": [
            "Seat IC 7400 across the center gap; confirm notch faces left.",
            "Wire Pin 14 to +5V and Pin 7 to GND.",
            "Wire Switch A to Pin 1 (1A), Switch B to Pin 2 (1B), and Pin 3 (1Y) to Output LED.",
            "Verify that output stays HIGH unless both inputs are HIGH.",
        ],
        "expected_truth_table": [
            {"A": 0, "B": 0, "Y": 1},
            {"A": 0, "B": 1, "Y": 1},
            {"A": 1, "B": 0, "Y": 1},
            {"A": 1, "B": 1, "Y": 0},
        ],
        "junior_notes": "NAND means 'NOT AND'. The LED stays ON for every combination except when both inputs are 1.",
        "engineering_notes": "NAND is functionally complete: any Boolean expression can be synthesized exclusively from 7400 gates.",
        "starter_circuit": {
            "name": "IC 7400 — 2-Input NAND Gate",
            "ic_placements": [{"id": "ic1", "part_number": "7400", "variant": "SN74LS00N", "label": "U1 (7400)", "start_col": 20, "orientation": "normal"}],
            "switches": [
                {"id": "sw_a", "label": "Input A", "col": 10, "row": "e", "state": 0},
                {"id": "sw_b", "label": "Input B", "col": 14, "row": "e", "state": 0},
            ],
            "leds": [{"id": "led_y", "label": "Output Y", "col": 32, "row": "e", "color": "amber"}],
            "wires": [
                {"id": "w1", "from": "rail:top:+5V", "to": "bb:20:f", "color": "#EF4444", "label": "U1 VCC"},
                {"id": "w2", "from": "rail:bot:GND", "to": "bb:26:e", "color": "#52525B", "label": "U1 GND"},
                {"id": "w3", "from": "bb:10:e", "to": "bb:20:e", "color": "#8052FF", "label": "SW A -> 1A"},
                {"id": "w4", "from": "bb:14:e", "to": "bb:21:e", "color": "#A78BFA", "label": "SW B -> 1B"},
                {"id": "w5", "from": "bb:22:e", "to": "bb:32:e", "color": "#FFB829", "label": "1Y -> LED"},
            ],
        },
    },
    {
        "id": "exp-7404-not",
        "slug": "7404-not-gate",
        "title": "Logic Inversion using IC 7404 Hex Inverter",
        "category": "Basic logic gates",
        "difficulty": "Beginner",
        "target_mode": "both",
        "ic_part_number": "7404",
        "aim": "To verify logic inversion (NOT operation) using IC SN74LS04N.",
        "components": ["IC 7404 (SN74LS04N)", "1 Input Switch", "1 Output LED", "+5V Supply", "Jumper Wires"],
        "procedure": [
            "Insert IC 7404 across the center divider.",
            "Connect Pin 14 to +5V and Pin 7 to GND.",
            "Connect Input A to Pin 1 (1A) and Pin 2 (1Y) to the LED.",
            "Observe opposite output states for A=0 and A=1.",
        ],
        "expected_truth_table": [
            {"A": 0, "Y": 1},
            {"A": 1, "Y": 0},
        ],
        "junior_notes": "A NOT gate is an opposite-maker: put 0 in, get 1 out; put 1 in, get 0 out.",
        "engineering_notes": "SN74LS04N contains 6 inverters. Pin 2 is output 1Y for input 1A on Pin 1.",
        "starter_circuit": {
            "name": "IC 7404 — NOT Inverter",
            "ic_placements": [{"id": "ic1", "part_number": "7404", "variant": "SN74LS04N", "label": "U1 (7404)", "start_col": 20, "orientation": "normal"}],
            "switches": [{"id": "sw_a", "label": "Input A", "col": 10, "row": "e", "state": 0}],
            "leds": [{"id": "led_y", "label": "Output Y", "col": 32, "row": "e", "color": "green"}],
            "wires": [
                {"id": "w1", "from": "rail:top:+5V", "to": "bb:20:f", "color": "#EF4444", "label": "U1 VCC"},
                {"id": "w2", "from": "rail:bot:GND", "to": "bb:26:e", "color": "#52525B", "label": "U1 GND"},
                {"id": "w3", "from": "bb:10:e", "to": "bb:20:e", "color": "#8052FF", "label": "SW A -> 1A"},
                {"id": "w4", "from": "bb:21:e", "to": "bb:32:e", "color": "#22C55E", "label": "1Y -> LED"},
            ],
        },
    },
    {
        "id": "exp-half-adder",
        "slug": "half-adder-7486-7408",
        "title": "Half Adder Circuit using IC 7486 (XOR) & IC 7408 (AND)",
        "category": "Combinational circuits",
        "difficulty": "Intermediate",
        "target_mode": "engineering",
        "ic_part_number": "7486",
        "aim": "To design and verify a 1-bit Half Adder producing Sum (A ⊕ B) and Carry (A · B).",
        "components": ["IC 7486 (XOR)", "IC 7408 (AND)", "2 Input Switches (A, B)", "2 Output LEDs (Sum, Carry)", "+5V Supply"],
        "procedure": [
            "Place IC 7486 (U1) at col 18 and IC 7408 (U2) at col 30 across the center gap.",
            "Power both ICs: Pin 14 -> +5V, Pin 7 -> GND.",
            "Route Input A and Input B to both U1 (pins 1, 2) and U2 (pins 1, 2).",
            "Connect U1 pin 3 to Sum LED and U2 pin 3 to Carry LED.",
        ],
        "expected_truth_table": [
            {"A": 0, "B": 0, "Sum": 0, "Carry": 0},
            {"A": 0, "B": 1, "Sum": 1, "Carry": 0},
            {"A": 1, "B": 0, "Sum": 1, "Carry": 0},
            {"A": 1, "B": 1, "Sum": 0, "Carry": 1},
        ],
        "junior_notes": "Adds two binary digits! 1 + 1 = 10 in binary, so Sum is 0 and Carry is 1.",
        "engineering_notes": "Combines SN74LS86AN for modulo-2 addition (Sum) and SN74LS08N for carry generation.",
        "starter_circuit": {
            "name": "Half Adder (7486 XOR + 7408 AND)",
            "ic_placements": [
                {"id": "ic1", "part_number": "7486", "variant": "SN74LS86AN", "label": "U1 (7486)", "start_col": 18, "orientation": "normal"},
                {"id": "ic2", "part_number": "7408", "variant": "SN74LS08N", "label": "U2 (7408)", "start_col": 32, "orientation": "normal"},
            ],
            "switches": [
                {"id": "sw_a", "label": "Input A", "col": 8, "row": "e", "state": 0},
                {"id": "sw_b", "label": "Input B", "col": 12, "row": "e", "state": 0},
            ],
            "leds": [
                {"id": "led_sum", "label": "Sum", "col": 44, "row": "e", "color": "green"},
                {"id": "led_carry", "label": "Carry", "col": 48, "row": "e", "color": "amber"},
            ],
            "wires": [
                {"id": "w1", "from": "rail:top:+5V", "to": "bb:18:f", "color": "#EF4444", "label": "U1 VCC"},
                {"id": "w2", "from": "rail:bot:GND", "to": "bb:24:e", "color": "#52525B", "label": "U1 GND"},
                {"id": "w3", "from": "rail:top:+5V", "to": "bb:32:f", "color": "#EF4444", "label": "U2 VCC"},
                {"id": "w4", "from": "rail:bot:GND", "to": "bb:38:e", "color": "#52525B", "label": "U2 GND"},
                {"id": "w5", "from": "bb:8:e", "to": "bb:18:e", "color": "#8052FF", "label": "A -> U1 1A"},
                {"id": "w6", "from": "bb:12:e", "to": "bb:19:e", "color": "#A78BFA", "label": "B -> U1 1B"},
                {"id": "w7", "from": "bb:18:d", "to": "bb:32:e", "color": "#8052FF", "label": "A -> U2 1A"},
                {"id": "w8", "from": "bb:19:d", "to": "bb:33:e", "color": "#A78BFA", "label": "B -> U2 1B"},
                {"id": "w9", "from": "bb:20:e", "to": "bb:44:e", "color": "#22C55E", "label": "U1 1Y -> Sum"},
                {"id": "w10", "from": "bb:34:e", "to": "bb:48:e", "color": "#FFB829", "label": "U2 1Y -> Carry"},
            ],
        },
    },
    {
        "id": "exp-74138-decoder",
        "slug": "74138-3to8-decoder",
        "title": "3-to-8 Line Decoder using IC 74138",
        "category": "Digital IC experiments",
        "difficulty": "Intermediate",
        "target_mode": "engineering",
        "ic_part_number": "74138",
        "aim": "To verify active-low 3-to-8 binary decoding using SN74LS138N.",
        "components": ["IC 74138 (SN74LS138N)", "3 Select Switches (A, B, C)", "Output LEDs", "+5V Supply"],
        "procedure": [
            "Place 16-pin IC 74138 across the center divider.",
            "Connect Pin 16 to +5V and Pin 8 to GND.",
            "Enable the decoder: tie G1 (Pin 6) to +5V, and tie G2A_N (Pin 4) and G2B_N (Pin 5) to GND.",
            "Drive select inputs A (Pin 1), B (Pin 2), C (Pin 3) and observe active-low outputs Y0_N..Y7_N.",
        ],
        "expected_truth_table": [
            {"C": 0, "B": 0, "A": 0, "Y0_N": 0, "Y1_N": 1, "Y2_N": 1, "Y3_N": 1},
            {"C": 0, "B": 0, "A": 1, "Y0_N": 1, "Y1_N": 0, "Y2_N": 1, "Y3_N": 1},
            {"C": 0, "B": 1, "A": 0, "Y0_N": 1, "Y1_N": 1, "Y2_N": 0, "Y3_N": 1},
            {"C": 0, "B": 1, "A": 1, "Y0_N": 1, "Y1_N": 1, "Y2_N": 1, "Y3_N": 0},
        ],
        "junior_notes": "A decoder acts like a train track switch: a 3-bit binary address selects which 1 of 8 outputs goes LOW.",
        "engineering_notes": "SN74LS138N outputs are active-LOW; unselected lines remain HIGH. Ensure G1=1 and G2A_N=G2B_N=0.",
        "starter_circuit": {
            "name": "IC 74138 — 3-to-8 Decoder (Y0_N..Y3_N)",
            "ic_placements": [{"id": "ic1", "part_number": "74138", "variant": "SN74LS138N", "label": "U1 (74138)", "start_col": 20, "orientation": "normal"}],
            "switches": [
                {"id": "sw_a", "label": "Select A", "col": 8, "row": "e", "state": 0},
                {"id": "sw_b", "label": "Select B", "col": 11, "row": "e", "state": 0},
                {"id": "sw_c", "label": "Select C", "col": 14, "row": "e", "state": 0},
            ],
            "leds": [
                {"id": "led_y0", "label": "Y0_N", "col": 34, "row": "f", "color": "amber"},
                {"id": "led_y1", "label": "Y1_N", "col": 37, "row": "f", "color": "amber"},
            ],
            "wires": [
                {"id": "w1", "from": "rail:top:+5V", "to": "bb:20:f", "color": "#EF4444", "label": "U1 VCC (16)"},
                {"id": "w2", "from": "rail:bot:GND", "to": "bb:27:e", "color": "#52525B", "label": "U1 GND (8)"},
                {"id": "w3", "from": "rail:bot:GND", "to": "bb:23:e", "color": "#52525B", "label": "G2A_N -> GND"},
                {"id": "w4", "from": "rail:bot:GND", "to": "bb:24:e", "color": "#52525B", "label": "G2B_N -> GND"},
                {"id": "w5", "from": "rail:top:+5V", "to": "bb:25:e", "color": "#EF4444", "label": "G1 -> +5V"},
                {"id": "w6", "from": "bb:8:e", "to": "bb:20:e", "color": "#8052FF", "label": "A -> Pin 1"},
                {"id": "w7", "from": "bb:11:e", "to": "bb:21:e", "color": "#A78BFA", "label": "B -> Pin 2"},
                {"id": "w8", "from": "bb:14:e", "to": "bb:22:e", "color": "#FFB829", "label": "C -> Pin 3"},
                {"id": "w9", "from": "bb:21:f", "to": "bb:34:f", "color": "#22C55E", "label": "Y0_N (15) -> LED"},
                {"id": "w10", "from": "bb:22:f", "to": "bb:37:f", "color": "#22C55E", "label": "Y1_N (14) -> LED"},
            ],
        },
    },
    {
        "id": "exp-74151-mux",
        "slug": "74151-8to1-mux",
        "title": "8-to-1 Multiplexer using IC 74151",
        "category": "Combinational circuits",
        "difficulty": "Engineering",
        "target_mode": "engineering",
        "ic_part_number": "74151",
        "aim": "To route one of 8 data inputs to output Y using select lines A, B, C on SN74LS151N.",
        "components": ["IC 74151 (SN74LS151N)", "Select & Data Switches", "Output LED Y", "+5V Supply"],
        "procedure": [
            "Place 16-pin IC 74151 across the center ravine.",
            "Connect Pin 16 to +5V, Pin 8 to GND, and Pin 7 (G_N strobe) to GND.",
            "Connect data inputs D0..D3 and select inputs A (Pin 11), B (Pin 10), C (Pin 9).",
            "Observe output Y (Pin 5) matching the selected data channel.",
        ],
        "expected_truth_table": [
            {"C": 0, "B": 0, "A": 0, "Selected": "D0"},
            {"C": 0, "B": 0, "A": 1, "Selected": "D1"},
            {"C": 0, "B": 1, "A": 0, "Selected": "D2"},
            {"C": 0, "B": 1, "A": 1, "Selected": "D3"},
        ],
        "junior_notes": "A multiplexer is like a digital selector knob picking one input channel out of eight.",
        "engineering_notes": "Pin 5 provides Y and Pin 6 provides W (inverted Y). Ensure G_N (Pin 7) is tied LOW.",
        "starter_circuit": {
            "name": "IC 74151 — 8:1 Multiplexer",
            "ic_placements": [{"id": "ic1", "part_number": "74151", "variant": "SN74LS151N", "label": "U1 (74151)", "start_col": 20, "orientation": "normal"}],
            "switches": [
                {"id": "sw_a", "label": "Select A", "col": 8, "row": "e", "state": 0},
                {"id": "sw_b", "label": "Select B", "col": 11, "row": "e", "state": 0},
                {"id": "sw_d0", "label": "Data D0", "col": 14, "row": "e", "state": 1},
                {"id": "sw_d1", "label": "Data D1", "col": 17, "row": "e", "state": 0},
            ],
            "leds": [{"id": "led_y", "label": "Mux Y", "col": 34, "row": "e", "color": "green"}],
            "wires": [
                {"id": "w1", "from": "rail:top:+5V", "to": "bb:20:f", "color": "#EF4444", "label": "U1 VCC (16)"},
                {"id": "w2", "from": "rail:bot:GND", "to": "bb:27:e", "color": "#52525B", "label": "U1 GND (8)"},
                {"id": "w3", "from": "rail:bot:GND", "to": "bb:26:e", "color": "#52525B", "label": "G_N (7) -> GND"},
                {"id": "w4", "from": "rail:bot:GND", "to": "bb:27:f", "color": "#52525B", "label": "C (9) -> GND"},
                {"id": "w5", "from": "bb:8:e", "to": "bb:25:f", "color": "#8052FF", "label": "A -> Pin 11"},
                {"id": "w6", "from": "bb:11:e", "to": "bb:26:f", "color": "#A78BFA", "label": "B -> Pin 10"},
                {"id": "w7", "from": "bb:14:e", "to": "bb:23:e", "color": "#FFB829", "label": "D0 -> Pin 4"},
                {"id": "w8", "from": "bb:17:e", "to": "bb:22:e", "color": "#FFB829", "label": "D1 -> Pin 3"},
                {"id": "w9", "from": "bb:24:e", "to": "bb:34:e", "color": "#22C55E", "label": "Y (5) -> LED"},
            ],
        },
    },
]
