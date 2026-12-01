"""Real logical breadboard connectivity model and Union-Find netlist builder."""

from __future__ import annotations

from typing import Dict, List, Optional, Tuple

from app.data.ic_library import get_ic_model

MIN_COL = 1
MAX_COL = 63
BOTTOM_ROWS = {"a", "b", "c", "d", "e"}
TOP_ROWS = {"f", "g", "h", "i", "j"}
POWER_RAILS = {
    "rail:top:+5V": "rail:top:+5V",
    "rail:top:GND": "rail:top:GND",
    "rail:bot:+5V": "rail:bot:+5V",
    "rail:bot:GND": "rail:bot:GND",
}


def resolve_breadboard_strip(node: str) -> str:
    """Resolve a breadboard hole or rail coordinate into its underlying conductive strip ID."""
    if node in POWER_RAILS:
        return POWER_RAILS[node]

    if node.startswith("bb:"):
        parts = node.split(":")
        if len(parts) != 3:
            raise ValueError(f"Invalid breadboard node format: {node}")
        col = int(parts[1])
        row = parts[2].lower()
        if col < MIN_COL or col > MAX_COL:
            raise ValueError(f"Breadboard column out of range ({MIN_COL}..{MAX_COL}): {col}")
        if row in BOTTOM_ROWS:
            return f"strip:bot:{col}"
        if row in TOP_ROWS:
            return f"strip:top:{col}"
        raise ValueError(f"Invalid breadboard row '{row}' in node {node}")

    raise ValueError(f"Unsupported node identifier: {node}")


def ic_pin_to_breadboard_node(
    start_col: int,
    pin_number: int,
    pin_count: int,
    orientation: str = "normal",
) -> str:
    """Map an IC physical pin (1..pin_count) to its exact breadboard hole coordinate."""
    half = pin_count // 2
    if pin_number < 1 or pin_number > pin_count:
        raise ValueError(f"Pin {pin_number} invalid for {pin_count}-pin IC")

    if orientation == "normal":
        # Notch faces left: bottom row e holds pins 1..half (left to right),
        # top row f holds pins pin_count..half+1 (left to right).
        if pin_number <= half:
            col = start_col + (pin_number - 1)
            row = "e"
        else:
            col = start_col + (pin_count - pin_number)
            row = "f"
    elif orientation == "flipped_180":
        # Inserted backwards (notch faces right): pin 1 lands top-right!
        if pin_number <= half:
            col = start_col + (half - pin_number)
            row = "f"
        else:
            col = start_col + (pin_number - half - 1)
            row = "e"
    else:
        raise ValueError(f"Invalid IC orientation: {orientation}")

    if col < MIN_COL or col > MAX_COL:
        raise ValueError(f"IC pin {pin_number} falls outside breadboard columns: {col}")
    return f"bb:{col}:{row}"


class DisjointSet:
    """Union-Find structure for resolving electrical nets."""

    def __init__(self) -> None:
        self.parent: Dict[str, str] = {}

    def find(self, item: str) -> str:
        if item not in self.parent:
            self.parent[item] = item
        if self.parent[item] != item:
            self.parent[item] = self.find(self.parent[item])
        return self.parent[item]

    def union(self, a: str, b: str) -> None:
        ra = self.find(a)
        rb = self.find(b)
        if ra != rb:
            # Prefer canonical power rail names as roots for deterministic net naming
            if rb.startswith("rail:") and not ra.startswith("rail:"):
                self.parent[ra] = rb
            else:
                self.parent[rb] = ra


def build_netlist(circuit: Dict[str, object]) -> Tuple[DisjointSet, Dict[str, str]]:
    """Build electrical nets from power rails, jumper wires, switches, LEDs, and IC pins."""
    uf = DisjointSet()
    for rail in POWER_RAILS.values():
        uf.find(rail)

    # Register IC pin nodes on their breadboard strips
    ic_pin_nodes: Dict[str, str] = {}
    for ic in circuit.get("ic_placements", []):  # type: ignore[union-attr]
        ic_id = str(ic["id"])
        model = get_ic_model(str(ic["part_number"]))
        pin_count = int(model["pin_count"])
        start_col = int(ic["start_col"])
        orientation = str(ic.get("orientation", "normal"))
        for pin_num in range(1, pin_count + 1):
            hole = ic_pin_to_breadboard_node(start_col, pin_num, pin_count, orientation)
            strip = resolve_breadboard_strip(hole)
            uf.find(strip)
            ic_pin_nodes[f"{ic_id}:pin:{pin_num}"] = strip

    # Register switches & LEDs on their strips
    for sw in circuit.get("switches", []):  # type: ignore[union-attr]
        strip = resolve_breadboard_strip(f"bb:{int(sw['col'])}:{sw['row']}")
        uf.find(strip)

    for led in circuit.get("leds", []):  # type: ignore[union-attr]
        strip = resolve_breadboard_strip(f"bb:{int(led['col'])}:{led['row']}")
        uf.find(strip)

    # Union all wires
    for wire in circuit.get("wires", []):  # type: ignore[union-attr]
        from_strip = resolve_breadboard_strip(str(wire["from"]))
        to_strip = resolve_breadboard_strip(str(wire["to"]))
        uf.union(from_strip, to_strip)

    return uf, ic_pin_nodes


def get_strip_net_id(uf: DisjointSet, strip: str) -> str:
    return uf.find(strip)


def resolve_node_net(uf: DisjointSet, node: str) -> Optional[str]:
    try:
        strip = resolve_breadboard_strip(node)
    except ValueError:
        return None
    return uf.find(strip)
