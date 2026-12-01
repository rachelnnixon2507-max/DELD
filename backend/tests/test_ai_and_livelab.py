"""Unit tests for AI generator validation, 11-stage AI debugger, LiveLab twin, and Smart Probe protocol."""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
sys.path.insert(0, str(ROOT / "hardware" / "bridge"))

from app.services.ai_service import generate_circuit_from_prompt, run_multistage_debugger
from app.services.livelab_service import build_physical_to_digital_twin, inspect_uploaded_photo_metadata
from protocol import PROTOCOL_VERSION, classify_ttl_voltage, parse_probe_packet


class TestAIAndLiveLab(unittest.TestCase):
    def test_ai_generator_creates_valid_full_adder(self):
        res = generate_circuit_from_prompt("Design a full adder using gates", learning_mode="engineering")
        self.assertTrue(res["code_execution_blocked"])
        self.assertTrue(res["validation"]["is_valid"])
        self.assertEqual(len(res["truth_table"]["rows"]), 8)
        # Verify 1 + 1 + 1 -> Sum=1, Cout=1
        last_row = res["truth_table"]["rows"][-1]
        self.assertEqual(last_row["Sum"], "1")
        self.assertEqual(last_row["Cout"], "1")

    def test_ai_generator_creates_valid_7408_and_gate(self):
        res = generate_circuit_from_prompt("Build an AND gate using IC 7408", learning_mode="junior")
        self.assertTrue(res["validation"]["is_valid"])
        self.assertEqual(res["truth_table"]["rows"][-1]["Output Y"], "1")

    def test_debugger_separates_confirmed_likely_and_unverified(self):
        bad_circuit = {
            "name": "Broken 7408",
            "ic_placements": [{"id": "ic1", "part_number": "7408", "label": "U1", "start_col": 20, "orientation": "normal"}],
            "switches": [{"id": "sw_a", "label": "A", "col": 10, "row": "e", "state": 1}],
            "leds": [{"id": "led_y", "label": "Output Y", "col": 32, "row": "e", "color": "green"}],
            "wires": [
                {"id": "w2", "from": "rail:bot:GND", "to": "bb:26:e"},
                {"id": "w3", "from": "bb:10:e", "to": "bb:20:e"},
                {"id": "w5", "from": "bb:22:e", "to": "bb:32:e"},
            ],
        }
        report = run_multistage_debugger(
            experiment_slug="7408-and-gate",
            ic_part_number="7408",
            learning_mode="engineering",
            circuit_graph=bad_circuit,
            confirmed_connections=[{"from_node": "rail:top:+5V", "to_node": "Pin 14", "confirmed": False}],
        )
        self.assertEqual(report["pipeline_stages_completed"], 11)
        self.assertTrue(any("VCC" in p["title"] for p in report["confirmed_problems"]))
        self.assertTrue(any("Floating" in p["title"] for p in report["likely_problems"]))
        self.assertTrue(len(report["unverified_possibilities"]) >= 1)

    def test_photo_inspection_never_fabricates_cv(self):
        meta = inspect_uploaded_photo_metadata("breadboard.jpg", 42000, "7408")
        self.assertEqual(meta["orientation_status"], "unverified")
        self.assertIsNone(meta["detected_ic_part"])
        self.assertTrue(len(meta["required_manual_checks"]) >= 4)

    def test_physical_to_digital_twin_detects_mismatch(self):
        twin = build_physical_to_digital_twin(
            experiment_slug="7408-and-gate",
            trainer_kit_slug="standard-ttl-830",
            confirmed_connections=[{"id": "chk1", "confirmed": True}],
            probe_channels=[
                {"channel": 2, "target_node": "Output Y", "voltage_v": 4.2, "logic_state": "HIGH", "is_demo_measurement": True}
            ],
            hardware_connected=False,
        )
        self.assertEqual(twin["mode"], "demo_mode")
        # Starter circuit has A=0, B=0 -> simulated expected LOW, so HIGH probe reading is a mismatch
        self.assertEqual(len(twin["mismatches"]), 1)

    def test_smart_probe_protocol_parser_and_thresholds(self):
        self.assertEqual(classify_ttl_voltage(0.3), "LOW")
        self.assertEqual(classify_ttl_voltage(1.4), "FLOAT")
        self.assertEqual(classify_ttl_voltage(3.6), "HIGH")
        self.assertEqual(classify_ttl_voltage(9.0), "INVALID")

        raw = f'{{"protocol_version": "{PROTOCOL_VERSION}", "device_id": "RP2040-1", "firmware_version": "1.0.0", "is_demo_device": true, "timestamp_ms": 123, "channels": [{{"channel": 0, "target_node": "1Y", "voltage_v": 3.5}}]}}'
        pkt = parse_probe_packet(raw)
        self.assertEqual(pkt.channels[0]["logic_state"], "HIGH")
        self.assertTrue(pkt.is_demo_device)


if __name__ == "__main__":
    unittest.main()
