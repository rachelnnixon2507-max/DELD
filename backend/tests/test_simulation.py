"""Comprehensive unit tests for breadboard connectivity, validation, and 74xx digital simulation."""

import copy
import sys
import unittest
from pathlib import Path

# Allow running directly from backend/ without editable install
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.data.experiments import EXPERIMENTS
from app.simulation.breadboard import ic_pin_to_breadboard_node, resolve_breadboard_strip
from app.simulation.engine import generate_truth_table, simulate_circuit


def _get_exp(slug: str):
    for exp in EXPERIMENTS:
        if exp["slug"] == slug:
            return copy.deepcopy(exp["starter_circuit"])
    raise KeyError(slug)


class TestBreadboardAndSimulation(unittest.TestCase):
    def test_breadboard_5_hole_strip_connectivity(self):
        self.assertEqual(resolve_breadboard_strip("bb:20:a"), resolve_breadboard_strip("bb:20:e"))
        self.assertNotEqual(resolve_breadboard_strip("bb:20:e"), resolve_breadboard_strip("bb:20:f"))
        self.assertEqual(resolve_breadboard_strip("bb:20:f"), resolve_breadboard_strip("bb:20:j"))

    def test_dip14_and_dip16_pin_mapping(self):
        self.assertEqual(ic_pin_to_breadboard_node(20, 1, 14, "normal"), "bb:20:e")
        self.assertEqual(ic_pin_to_breadboard_node(20, 7, 14, "normal"), "bb:26:e")
        self.assertEqual(ic_pin_to_breadboard_node(20, 14, 14, "normal"), "bb:20:f")
        self.assertEqual(ic_pin_to_breadboard_node(20, 8, 14, "normal"), "bb:26:f")
        self.assertEqual(ic_pin_to_breadboard_node(20, 16, 16, "normal"), "bb:20:f")

    def test_7408_and_gate_truth_table(self):
        circuit = _get_exp("7408-and-gate")
        tt = generate_truth_table(circuit)
        self.assertTrue(tt["supported"])
        self.assertEqual(
            tt["rows"],
            [
                {"Input A": "0", "Input B": "0", "Output Y": "0"},
                {"Input A": "0", "Input B": "1", "Output Y": "0"},
                {"Input A": "1", "Input B": "0", "Output Y": "0"},
                {"Input A": "1", "Input B": "1", "Output Y": "1"},
            ],
        )

    def test_7408_missing_vcc_prevents_output(self):
        circuit = _get_exp("7408-and-gate")
        circuit["switches"][0]["state"] = 1
        circuit["switches"][1]["state"] = 1
        # Remove VCC wire w1
        circuit["wires"] = [w for w in circuit["wires"] if w["id"] != "w1"]
        res = simulate_circuit(circuit)
        self.assertFalse(res.power_ok)
        self.assertFalse(res.valid)
        self.assertTrue(any(i.code == "MISSING_VCC" for i in res.issues))
        self.assertEqual(res.led_states["led_y"]["level"], "X")
        self.assertFalse(res.led_states["led_y"]["lit"])

    def test_7408_floating_input_detected(self):
        circuit = _get_exp("7408-and-gate")
        circuit["switches"][0]["state"] = 1
        # Disconnect Input B (w4)
        circuit["wires"] = [w for w in circuit["wires"] if w["id"] != "w4"]
        res = simulate_circuit(circuit)
        self.assertTrue(any(i.code == "FLOATING_INPUT" for i in res.issues))
        self.assertEqual(res.led_states["led_y"]["level"], "X")

    def test_power_rail_short_circuit_detected(self):
        circuit = _get_exp("7408-and-gate")
        circuit["wires"].append({"id": "bad", "from": "rail:top:+5V", "to": "rail:bot:GND", "color": "#EF4444"})
        res = simulate_circuit(circuit)
        self.assertFalse(res.valid)
        self.assertTrue(any(i.code == "POWER_SHORT_CIRCUIT" for i in res.issues))

    def test_reversed_ic_orientation_flags_warning_and_power_fault(self):
        circuit = _get_exp("7408-and-gate")
        circuit["ic_placements"][0]["orientation"] = "flipped_180"
        res = simulate_circuit(circuit)
        codes = {i.code for i in res.issues}
        self.assertIn("IC_ORIENTATION_REVERSED", codes)
        self.assertIn("REVERSED_POWER_POLARITY", codes)

    def test_half_adder_truth_table(self):
        circuit = _get_exp("half-adder-7486-7408")
        tt = generate_truth_table(circuit)
        self.assertEqual(
            tt["rows"],
            [
                {"Input A": "0", "Input B": "0", "Sum": "0", "Carry": "0"},
                {"Input A": "0", "Input B": "1", "Sum": "1", "Carry": "0"},
                {"Input A": "1", "Input B": "0", "Sum": "1", "Carry": "0"},
                {"Input A": "1", "Input B": "1", "Sum": "0", "Carry": "1"},
            ],
        )

    def test_74138_decoder_active_low_output(self):
        circuit = _get_exp("74138-3to8-decoder")
        # Default A=0, B=0, C=0 -> Y0_N = 0, Y1_N = 1
        res0 = simulate_circuit(circuit)
        self.assertEqual(res0.led_states["led_y0"]["level"], "0")
        self.assertEqual(res0.led_states["led_y1"]["level"], "1")
        # Set A=1 -> Y0_N = 1, Y1_N = 0
        circuit["switches"][0]["state"] = 1
        res1 = simulate_circuit(circuit)
        self.assertEqual(res1.led_states["led_y0"]["level"], "1")
        self.assertEqual(res1.led_states["led_y1"]["level"], "0")

    def test_74151_mux_selection(self):
        circuit = _get_exp("74151-8to1-mux")
        # A=0, B=0 -> selects D0 (=1)
        res0 = simulate_circuit(circuit)
        self.assertEqual(res0.led_states["led_y"]["level"], "1")
        # A=1, B=0 -> selects D1 (=0)
        circuit["switches"][0]["state"] = 1
        res1 = simulate_circuit(circuit)
        self.assertEqual(res1.led_states["led_y"]["level"], "0")


if __name__ == "__main__":
    unittest.main()
