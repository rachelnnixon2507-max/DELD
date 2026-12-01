"""Python Local Device Bridge for CircuitMind LiveLab Smart Digital Probe (RP2040-class)."""

from __future__ import annotations

import argparse
import time
from typing import List, Optional

from protocol import PROTOCOL_VERSION, ProbePacket, classify_ttl_voltage, parse_probe_packet


def detect_compatible_ports() -> List[str]:
    """Scan local USB serial ports for an attached RP2040 Smart Probe."""
    try:
        import serial.tools.list_ports  # type: ignore
    except ImportError:
        return []

    ports: List[str] = []
    for port in serial.tools.list_ports.comports():
        desc = (port.description or "").lower()
        if "rp2040" in desc or "circuitmind" in desc or "pico" in desc or "usbmodem" in port.device.lower():
            ports.append(port.device)
    return ports


def build_explicit_demo_packet(step: int = 0) -> ProbePacket:
    """
    Generate an explicitly labeled Demo Mode packet for offline development.
    Never masked as real hardware (is_demo_device=True).
    """
    sample_vectors = [
        (0.08, 0.10, 0.12),  # A=0, B=0, Y=0
        (0.09, 4.88, 0.14),  # A=0, B=1, Y=0
        (4.91, 0.11, 0.13),  # A=1, B=0, Y=0
        (4.92, 4.89, 3.65),  # A=1, B=1, Y=1 (SN74LS08N VOH ~3.4-3.7V)
    ]
    va, vb, vy = sample_vectors[step % len(sample_vectors)]
    channels = [
        {"channel": 0, "target_node": "Input A", "voltage_v": va, "logic_state": classify_ttl_voltage(va), "is_valid": True, "is_demo_measurement": True},
        {"channel": 1, "target_node": "Input B", "voltage_v": vb, "logic_state": classify_ttl_voltage(vb), "is_valid": True, "is_demo_measurement": True},
        {"channel": 2, "target_node": "Output Y", "voltage_v": vy, "logic_state": classify_ttl_voltage(vy), "is_valid": True, "is_demo_measurement": True},
    ]
    return ProbePacket(
        protocol_version=PROTOCOL_VERSION,
        device_id="DEMO-RP2040-SIM",
        firmware_version="1.0.0-demo",
        is_demo_device=True,
        timestamp_ms=int(time.time() * 1000),
        channels=channels,
    )


def run_bridge(api_url: str, port: Optional[str], demo: bool, session_id: str) -> None:
    if not demo and not port:
        detected = detect_compatible_ports()
        if detected:
            port = detected[0]
        else:
            print("[CircuitMind Bridge] ERROR: No compatible RP2040 Smart Probe detected.")
            print("[CircuitMind Bridge] Pass --demo to run explicitly in Demo Mode.")
            return

    if demo:
        print(f"[CircuitMind Bridge] Starting in EXPLICIT DEMO MODE -> {api_url}")
        for idx in range(4):
            pkt = build_explicit_demo_packet(idx)
            parsed = parse_probe_packet(pkt.to_json())
            print(f"  [DEMO PACKET #{idx + 1}] {parsed.to_json()}")
            time.sleep(0.5)
        return

    print(f"[CircuitMind Bridge] Connecting to Smart Probe on {port}...")
    import serial  # type: ignore

    with serial.Serial(port, 115200, timeout=2) as ser:
        while True:
            raw = ser.readline().decode("utf-8", errors="replace").strip()
            if not raw:
                continue
            try:
                pkt = parse_probe_packet(raw)
                print(f"  [LIVE HARDWARE] {pkt.device_id} -> {len(pkt.channels)} channels")
            except Exception as exc:
                print(f"  [PACKET ERROR] {exc}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="CircuitMind LiveLab RP2040 Local Device Bridge")
    parser.add_argument("--api", default="http://localhost:8000/api/v1/livelab/probe-packets")
    parser.add_argument("--port", default=None)
    parser.add_argument("--session-id", default="")
    parser.add_argument("--demo", action="store_true", help="Run in explicit Demo Mode (never labeled as real hardware)")
    args = parser.parse_args()
    run_bridge(args.api, args.port, args.demo, args.session_id)
