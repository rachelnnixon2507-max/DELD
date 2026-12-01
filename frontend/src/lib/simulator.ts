import { IC_LIBRARY } from '../data/icLibrary';
import { EXPERIMENTS } from '../data/experiments';
import {
  CircuitGraph,
  DebugReport,
  DiagnosticFinding,
  ICModelSpec,
  LearningMode,
  LedState,
  LogicLevel,
  PinState,
  ProbeChannelReading,
  SimulationResult,
  TruthTableResult,
  ValidationIssue,
} from '../types/circuit';

const BOTTOM_ROWS = new Set(['a', 'b', 'c', 'd', 'e']);
const TOP_ROWS = new Set(['f', 'g', 'h', 'i', 'j']);
const POWER_RAILS = new Set(['rail:top:+5V', 'rail:top:GND', 'rail:bot:+5V', 'rail:bot:GND']);

export function resolveBreadboardStrip(node: string): string {
  if (POWER_RAILS.has(node)) return node;
  if (node.startsWith('bb:')) {
    const [, colStr, rowRaw] = node.split(':');
    const col = Number(colStr);
    const row = (rowRaw || '').toLowerCase();
    if (!Number.isInteger(col) || col < 1 || col > 63) {
      throw new Error(`Breadboard column out of range (1..63): ${node}`);
    }
    if (BOTTOM_ROWS.has(row)) return `strip:bot:${col}`;
    if (TOP_ROWS.has(row)) return `strip:top:${col}`;
  }
  throw new Error(`Invalid breadboard node: ${node}`);
}

export function icPinToBreadboardNode(
  startCol: number,
  pinNumber: number,
  pinCount: number,
  orientation: 'normal' | 'flipped_180' = 'normal'
): string {
  const half = pinCount / 2;
  if (orientation === 'normal') {
    if (pinNumber <= half) {
      return `bb:${startCol + (pinNumber - 1)}:e`;
    }
    return `bb:${startCol + (pinCount - pinNumber)}:f`;
  }
  if (pinNumber <= half) {
    return `bb:${startCol + (half - pinNumber)}:f`;
  }
  return `bb:${startCol + (pinNumber - half - 1)}:e`;
}

class DisjointSet {
  parent: Record<string, string> = {};

  find(item: string): string {
    if (!(item in this.parent)) this.parent[item] = item;
    if (this.parent[item] !== item) {
      this.parent[item] = this.find(this.parent[item]);
    }
    return this.parent[item];
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      if (rb.startsWith('rail:') && !ra.startsWith('rail:')) {
        this.parent[ra] = rb;
      } else {
        this.parent[rb] = ra;
      }
    }
  }
}

function evalTwoInput(op: string, a: LogicLevel, b: LogicLevel): LogicLevel {
  if (a === 'ERR' || b === 'ERR') return 'ERR';
  if (op === 'AND') {
    if (a === '0' || b === '0') return '0';
    if (a === '1' && b === '1') return '1';
    return 'X';
  }
  if (op === 'NAND') {
    if (a === '0' || b === '0') return '1';
    if (a === '1' && b === '1') return '0';
    return 'X';
  }
  if (op === 'OR') {
    if (a === '1' || b === '1') return '1';
    if (a === '0' && b === '0') return '0';
    return 'X';
  }
  if (op === 'NOR') {
    if (a === '1' || b === '1') return '0';
    if (a === '0' && b === '0') return '1';
    return 'X';
  }
  if (op === 'XOR') {
    if ((a === '0' || a === '1') && (b === '0' || b === '1')) {
      return a !== b ? '1' : '0';
    }
    return 'X';
  }
  return 'X';
}

function evalIcOutputs(
  model: ICModelSpec,
  pinLevels: Record<number, LogicLevel>,
  powered: boolean
): Record<number, LogicLevel> {
  const outputs: Record<number, LogicLevel> = {};
  if (!powered) {
    for (const p of model.pins) {
      if (p.role === 'output') outputs[p.pin] = 'X';
    }
    return outputs;
  }

  const lm = model.logic_model;
  if (lm.type === 'quad_2input') {
    for (const gate of lm.gates) {
      outputs[gate.output] = evalTwoInput(lm.op, pinLevels[gate.inputs[0]], pinLevels[gate.inputs[1]]);
    }
    return outputs;
  }
  if (lm.type === 'hex_inverter') {
    for (const gate of lm.gates) {
      const v = pinLevels[gate.inputs[0]];
      outputs[gate.output] = v === '0' ? '1' : v === '1' ? '0' : 'X';
    }
    return outputs;
  }
  if (lm.type === 'decoder_3to8') {
    const g1 = pinLevels[lm.enable_pins.G1];
    const g2a = pinLevels[lm.enable_pins.G2A_N];
    const g2b = pinLevels[lm.enable_pins.G2B_N];
    if (g1 === '0' || g2a === '1' || g2b === '1') {
      Object.values(lm.output_pins).forEach((p) => (outputs[p] = '1'));
      return outputs;
    }
    if (g1 !== '1' || g2a !== '0' || g2b !== '0') {
      Object.values(lm.output_pins).forEach((p) => (outputs[p] = 'X'));
      return outputs;
    }
    const a = pinLevels[lm.select_pins.A];
    const b = pinLevels[lm.select_pins.B];
    const c = pinLevels[lm.select_pins.C];
    if (![a, b, c].every((v) => v === '0' || v === '1')) {
      Object.values(lm.output_pins).forEach((p) => (outputs[p] = 'X'));
      return outputs;
    }
    const idx = (a === '1' ? 1 : 0) + (b === '1' ? 2 : 0) + (c === '1' ? 4 : 0);
    Object.entries(lm.output_pins).forEach(([k, pin]) => {
      outputs[pin] = Number(k) === idx ? '0' : '1';
    });
    return outputs;
  }
  if (lm.type === 'mux_8to1') {
    const strobe = pinLevels[lm.strobe_n_pin];
    if (strobe === '1') {
      return { [lm.output_y_pin]: '0', [lm.output_w_pin]: '1' };
    }
    if (strobe !== '0') {
      return { [lm.output_y_pin]: 'X', [lm.output_w_pin]: 'X' };
    }
    const a = pinLevels[lm.select_pins.A];
    const b = pinLevels[lm.select_pins.B];
    const c = pinLevels[lm.select_pins.C];
    if (![a, b, c].every((v) => v === '0' || v === '1')) {
      return { [lm.output_y_pin]: 'X', [lm.output_w_pin]: 'X' };
    }
    const idx = (a === '1' ? 1 : 0) + (b === '1' ? 2 : 0) + (c === '1' ? 4 : 0);
    const dv = pinLevels[lm.data_pins[idx]];
    if (dv === '1') return { [lm.output_y_pin]: '1', [lm.output_w_pin]: '0' };
    if (dv === '0') return { [lm.output_y_pin]: '0', [lm.output_w_pin]: '1' };
    return { [lm.output_y_pin]: 'X', [lm.output_w_pin]: 'X' };
  }
  return outputs;
}

export function simulateCircuit(circuit: CircuitGraph): SimulationResult {
  const issues: ValidationIssue[] = [];
  const uf = new DisjointSet();
  POWER_RAILS.forEach((r) => uf.find(r));

  const occupiedCols = new Map<number, string>();
  for (const ic of circuit.ic_placements) {
    const model = IC_LIBRARY[ic.part_number];
    if (!model) {
      issues.push({ severity: 'error', code: 'UNSUPPORTED_IC', message: `Unsupported IC '${ic.part_number}'`, component_id: ic.id });
      continue;
    }
    const half = model.pin_count / 2;
    const endCol = ic.start_col + half - 1;
    if (ic.start_col < 1 || endCol > 63) {
      issues.push({
        severity: 'error',
        code: 'IC_OUT_OF_BOUNDS',
        message: `${ic.label} exceeds breadboard columns (1–63).`,
        component_id: ic.id,
      });
      continue;
    }
    for (let c = ic.start_col; c <= endCol; c++) {
      if (occupiedCols.has(c)) {
        issues.push({
          severity: 'error',
          code: 'IC_OVERLAP',
          message: `${ic.label} overlaps with ${occupiedCols.get(c)} at column ${c}.`,
          component_id: ic.id,
        });
        break;
      }
      occupiedCols.set(c, ic.label);
    }
    if (ic.orientation === 'flipped_180') {
      issues.push({
        severity: 'warning',
        code: 'IC_ORIENTATION_REVERSED',
        message: `${ic.label} is rotated 180° (notch right). VCC/GND pins are inverted!`,
        component_id: ic.id,
      });
    }
    for (let p = 1; p <= model.pin_count; p++) {
      uf.find(resolveBreadboardStrip(icPinToBreadboardNode(ic.start_col, p, model.pin_count, ic.orientation)));
    }
  }

  for (const sw of circuit.switches) {
    uf.find(resolveBreadboardStrip(`bb:${sw.col}:${sw.row}`));
  }
  for (const led of circuit.leds) {
    uf.find(resolveBreadboardStrip(`bb:${led.col}:${led.row}`));
  }
  for (const wire of circuit.wires) {
    try {
      uf.union(resolveBreadboardStrip(wire.from), resolveBreadboardStrip(wire.to));
    } catch (err) {
      issues.push({
        severity: 'error',
        code: 'INVALID_WIRE_NODE',
        message: (err as Error).message,
        component_id: wire.id,
      });
    }
  }

  const vccRoots = new Set([uf.find('rail:top:+5V'), uf.find('rail:bot:+5V')]);
  const gndRoots = new Set([uf.find('rail:top:GND'), uf.find('rail:bot:GND')]);
  for (const vr of vccRoots) {
    if (gndRoots.has(vr)) {
      issues.push({
        severity: 'error',
        code: 'POWER_SHORT_CIRCUIT',
        message: 'Direct short circuit detected between +5V and GND rails!',
      });
      return { valid: false, power_ok: false, issues, net_levels: {}, pin_states: {}, led_states: {}, node_to_net: {} };
    }
  }

  const nodeToNet: Record<string, string> = {};
  POWER_RAILS.forEach((r) => (nodeToNet[r] = uf.find(r)));

  const staticDrivers: Record<string, Set<LogicLevel>> = {};
  vccRoots.forEach((r) => {
    staticDrivers[r] = staticDrivers[r] || new Set();
    staticDrivers[r].add('1');
  });
  gndRoots.forEach((r) => {
    staticDrivers[r] = staticDrivers[r] || new Set();
    staticDrivers[r].add('0');
  });

  for (const sw of circuit.switches) {
    const hole = `bb:${sw.col}:${sw.row}`;
    const net = uf.find(resolveBreadboardStrip(hole));
    nodeToNet[hole] = net;
    staticDrivers[net] = staticDrivers[net] || new Set();
    staticDrivers[net].add(sw.state === 1 ? '1' : '0');
  }

  let allPowerOk = true;
  const icInfos = circuit.ic_placements
    .filter((ic) => IC_LIBRARY[ic.part_number])
    .map((ic) => {
      const model = IC_LIBRARY[ic.part_number];
      const pinNets: Record<number, string> = {};
      for (let p = 1; p <= model.pin_count; p++) {
        const hole = icPinToBreadboardNode(ic.start_col, p, model.pin_count, ic.orientation);
        const net = uf.find(resolveBreadboardStrip(hole));
        pinNets[p] = net;
        nodeToNet[hole] = net;
      }
      for (const p of model.pins) {
        if (p.role === 'vcc') {
          if (gndRoots.has(pinNets[p.pin])) {
            issues.push({ severity: 'error', code: 'REVERSED_POWER_POLARITY', message: `${ic.label} VCC (Pin ${p.pin}) is wired to GND!`, component_id: ic.id });
          } else if (!vccRoots.has(pinNets[p.pin])) {
            issues.push({ severity: 'error', code: 'MISSING_VCC', message: `${ic.label} Pin ${p.pin} (VCC) is not connected to +5V.`, component_id: ic.id });
          }
        }
        if (p.role === 'gnd') {
          if (vccRoots.has(pinNets[p.pin])) {
            issues.push({ severity: 'error', code: 'REVERSED_POWER_POLARITY', message: `${ic.label} GND (Pin ${p.pin}) is wired to +5V!`, component_id: ic.id });
          } else if (!gndRoots.has(pinNets[p.pin])) {
            issues.push({ severity: 'error', code: 'MISSING_GND', message: `${ic.label} Pin ${p.pin} (GND) is not connected to GND.`, component_id: ic.id });
          }
        }
      }
      const powered =
        model.pins.filter((p) => p.role === 'vcc').every((p) => vccRoots.has(pinNets[p.pin])) &&
        model.pins.filter((p) => p.role === 'gnd').every((p) => gndRoots.has(pinNets[p.pin]));
      if (!powered) allPowerOk = false;
      return { ic, model, pinNets, powered };
    });

  let netLevels: Record<string, LogicLevel> = {};
  for (let iter = 0; iter < 16; iter++) {
    const nextDrivers: Record<string, Set<LogicLevel>> = {};
    Object.entries(staticDrivers).forEach(([k, v]) => (nextDrivers[k] = new Set(v)));

    for (const info of icInfos) {
      const pinLvls: Record<number, LogicLevel> = {};
      Object.entries(info.pinNets).forEach(([p, net]) => {
        pinLvls[Number(p)] = netLevels[net] || 'X';
      });
      const outs = evalIcOutputs(info.model, pinLvls, info.powered);
      Object.entries(outs).forEach(([p, lvl]) => {
        if (lvl !== 'X') {
          const net = info.pinNets[Number(p)];
          nextDrivers[net] = nextDrivers[net] || new Set();
          nextDrivers[net].add(lvl);
        }
      });
    }

    const nextLevels: Record<string, LogicLevel> = {};
    const allNets = new Set([...Object.values(uf.parent), ...Object.keys(nextDrivers)]);
    allNets.forEach((n) => {
      const root = uf.find(n);
      const vals = nextDrivers[root];
      if (!vals || vals.size === 0) nextLevels[root] = 'X';
      else if (vals.size > 1) nextLevels[root] = 'ERR';
      else nextLevels[root] = vals.values().next().value as LogicLevel;
    });

    const changed = Object.keys(nextLevels).some((k) => nextLevels[k] !== netLevels[k]);
    netLevels = nextLevels;
    if (!changed) break;
  }

  Object.entries(netLevels).forEach(([net, lvl]) => {
    if (lvl === 'ERR') {
      issues.push({
        severity: 'error',
        code: 'SIGNAL_CONTENTION',
        message: `Signal contention on net ${net} (HIGH and LOW drivers shorted).`,
        node: net,
      });
    }
  });

  const pinStates: Record<string, PinState[]> = {};
  for (const info of icInfos) {
    pinStates[info.ic.id] = info.model.pins.map((p) => ({
      pin: p.pin,
      name: p.name,
      role: p.role,
      net_id: info.pinNets[p.pin],
      level: netLevels[info.pinNets[p.pin]] || 'X',
    }));

    if (info.model.logic_model.type === 'quad_2input' || info.model.logic_model.type === 'hex_inverter') {
      for (const gate of info.model.logic_model.gates) {
        const outNet = info.pinNets[gate.output];
        const outConnected =
          circuit.leds.some((l) => uf.find(resolveBreadboardStrip(`bb:${l.col}:${l.row}`)) === outNet) ||
          circuit.wires.some((w) => uf.find(resolveBreadboardStrip(w.from)) === outNet);
        if (outConnected) {
          for (const inPin of gate.inputs) {
            const inNet = info.pinNets[inPin];
            if ((netLevels[inNet] || 'X') === 'X') {
              issues.push({
                severity: 'warning',
                code: 'FLOATING_INPUT',
                message: `${info.ic.label} Pin ${inPin} (${gate.id}) is floating (unconnected input).`,
                component_id: info.ic.id,
                node: inNet,
              });
            }
          }
        }
      }
    }
  }

  const ledStates: Record<string, LedState> = {};
  for (const led of circuit.leds) {
    const hole = `bb:${led.col}:${led.row}`;
    const net = uf.find(resolveBreadboardStrip(hole));
    nodeToNet[hole] = net;
    const lvl = netLevels[net] || 'X';
    ledStates[led.id] = {
      id: led.id,
      label: led.label,
      color: led.color,
      net_id: net,
      level: lvl,
      lit: lvl === '1',
    };
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    power_ok: allPowerOk,
    issues,
    net_levels: netLevels,
    pin_states: pinStates,
    led_states: ledStates,
    node_to_net: nodeToNet,
  };
}

export function generateTruthTable(circuit: CircuitGraph): TruthTableResult {
  if (circuit.switches.length > 6) {
    return {
      supported: false,
      reason: 'Truth table enumeration supports up to 6 switches.',
      input_columns: [],
      output_columns: [],
      rows: [],
      valid: false,
    };
  }
  const inputCols = circuit.switches.map((s) => s.label);
  const outputCols = circuit.leds.map((l) => l.label);
  const rows: Record<string, string>[] = [];
  const total = 1 << circuit.switches.length;

  for (let mask = 0; mask < total; mask++) {
    const copy: CircuitGraph = JSON.parse(JSON.stringify(circuit));
    const row: Record<string, string> = {};
    copy.switches.forEach((sw, idx) => {
      const bit = ((mask >> (copy.switches.length - 1 - idx)) & 1) as 0 | 1;
      sw.state = bit;
      row[inputCols[idx]] = String(bit);
    });
    const sim = simulateCircuit(copy);
    copy.leds.forEach((led, idx) => {
      row[outputCols[idx]] = sim.led_states[led.id]?.level || 'X';
    });
    rows.push(row);
  }

  return {
    supported: true,
    input_columns: inputCols,
    output_columns: outputCols,
    rows,
    valid: true,
  };
}

export function synthesizeCircuitLocal(prompt: string, mode: LearningMode) {
  const t = prompt.toLowerCase();
  let circuit: CircuitGraph;
  let summary: string;
  let components: string[];

  if (t.includes('full adder')) {
    circuit = {
      name: '1-Bit Full Adder (7486 + 7408 + 7432)',
      ic_placements: [
        { id: 'ic1', part_number: '7486', variant: 'SN74LS86AN', label: 'U1 (7486 XOR)', start_col: 16, orientation: 'normal' },
        { id: 'ic2', part_number: '7408', variant: 'SN74LS08N', label: 'U2 (7408 AND)', start_col: 28, orientation: 'normal' },
        { id: 'ic3', part_number: '7432', variant: 'SN74LS32N', label: 'U3 (7432 OR)', start_col: 40, orientation: 'normal' },
      ],
      switches: [
        { id: 'sw_a', label: 'A', col: 6, row: 'e', state: 0 },
        { id: 'sw_b', label: 'B', col: 9, row: 'e', state: 0 },
        { id: 'sw_cin', label: 'Cin', col: 12, row: 'e', state: 0 },
      ],
      leds: [
        { id: 'led_sum', label: 'Sum', col: 52, row: 'e', color: 'green' },
        { id: 'led_cout', label: 'Cout', col: 55, row: 'e', color: 'amber' },
      ],
      wires: [
        { id: 'wv1', from: 'rail:top:+5V', to: 'bb:16:f', color: '#ff9592', label: 'U1 VCC' },
        { id: 'wg1', from: 'rail:bot:GND', to: 'bb:22:e', color: '#6e727a', label: 'U1 GND' },
        { id: 'wv2', from: 'rail:top:+5V', to: 'bb:28:f', color: '#ff9592', label: 'U2 VCC' },
        { id: 'wg2', from: 'rail:bot:GND', to: 'bb:34:e', color: '#6e727a', label: 'U2 GND' },
        { id: 'wv3', from: 'rail:top:+5V', to: 'bb:40:f', color: '#ff9592', label: 'U3 VCC' },
        { id: 'wg3', from: 'rail:bot:GND', to: 'bb:46:e', color: '#6e727a', label: 'U3 GND' },
        { id: 'w1', from: 'bb:6:e', to: 'bb:16:e', color: '#9281f7', label: 'A -> U1 1A' },
        { id: 'w2', from: 'bb:9:e', to: 'bb:17:e', color: '#baa7ff', label: 'B -> U1 1B' },
        { id: 'w3', from: 'bb:18:d', to: 'bb:19:e', color: '#9281f7', label: 'U1 1Y -> U1 2A' },
        { id: 'w4', from: 'bb:12:e', to: 'bb:20:e', color: '#ffca16', label: 'Cin -> U1 2B' },
        { id: 'w5', from: 'bb:21:e', to: 'bb:52:e', color: '#3ad389', label: 'Sum -> LED' },
        { id: 'w6', from: 'bb:16:c', to: 'bb:28:e', color: '#9281f7', label: 'A -> U2 1A' },
        { id: 'w7', from: 'bb:17:c', to: 'bb:29:e', color: '#baa7ff', label: 'B -> U2 1B' },
        { id: 'w8', from: 'bb:19:c', to: 'bb:31:e', color: '#9281f7', label: '(A^B) -> U2 2A' },
        { id: 'w9', from: 'bb:20:c', to: 'bb:32:e', color: '#ffca16', label: 'Cin -> U2 2B' },
        { id: 'w10', from: 'bb:30:d', to: 'bb:40:e', color: '#3ad389', label: 'U2 1Y -> U3 1A' },
        { id: 'w11', from: 'bb:33:d', to: 'bb:41:e', color: '#3ad389', label: 'U2 2Y -> U3 1B' },
        { id: 'w12', from: 'bb:42:e', to: 'bb:55:e', color: '#ffca16', label: 'Cout -> LED' },
      ],
    };
    components = ['IC 7486 (XOR)', 'IC 7408 (AND)', 'IC 7432 (OR)', '3 Switches', '2 LEDs'];
    summary =
      mode === 'junior'
        ? 'Adds three inputs (A, B, Cin) into Sum and Carry-Out!'
        : 'Synthesized 1-bit Full Adder using 7486 XOR for Sum and 7408/7432 for Carry-Out.';
  } else if (t.includes('half adder')) {
    circuit = JSON.parse(JSON.stringify(EXPERIMENTS.find((e) => e.slug === 'half-adder-7486-7408')!.starter_circuit));
    components = ['IC 7486 (XOR)', 'IC 7408 (AND)', '2 Switches', '2 LEDs'];
    summary = 'Half Adder with 7486 XOR (Sum) and 7408 AND (Carry).';
  } else if (t.includes('mux') || t.includes('multiplexer') || t.includes('74151')) {
    circuit = JSON.parse(JSON.stringify(EXPERIMENTS.find((e) => e.slug === '74151-8to1-mux')!.starter_circuit));
    if (t.includes('4:1')) circuit.name = '4:1 Multiplexer (SN74LS151N)';
    components = ['IC 74151 (SN74LS151N)', 'Select Switches (A, B)', 'Data Inputs (D0, D1)', 'LED Y'];
    summary = 'Multiplexer configured on SN74LS151N with active-low strobe G_N tied to GND.';
  } else if (t.includes('decoder') || t.includes('74138')) {
    circuit = JSON.parse(JSON.stringify(EXPERIMENTS.find((e) => e.slug === '74138-3to8-decoder')!.starter_circuit));
    if (t.includes('2-to-4') || t.includes('2:4')) circuit.name = '2-to-4 Decoder (SN74LS138N)';
    components = ['IC 74138 (SN74LS138N)', 'Select Switches', 'Active-Low LEDs'];
    summary = 'Configured SN74LS138N decoder with G1=+5V and G2A_N=G2B_N=GND.';
  } else if (t.includes('nand') || t.includes('7400')) {
    circuit = JSON.parse(JSON.stringify(EXPERIMENTS.find((e) => e.slug === '7400-nand-gate')!.starter_circuit));
    components = ['IC 7400 (SN74LS00N)', '2 Switches', '1 LED'];
    summary = '2-input NAND gate on SN74LS00N Gate 1 (Pins 1, 2 -> Pin 3).';
  } else if (t.includes('not') || t.includes('inverter') || t.includes('7404')) {
    circuit = JSON.parse(JSON.stringify(EXPERIMENTS.find((e) => e.slug === '7404-not-gate')!.starter_circuit));
    components = ['IC 7404 (SN74LS04N)', '1 Switch', '1 LED'];
    summary = 'Logic Inverter on SN74LS04N (Pin 1 -> Pin 2).';
  } else if (t.includes('nor') || t.includes('7402')) {
    circuit = {
      name: 'IC 7402 — 2-Input NOR Gate',
      ic_placements: [{ id: 'ic1', part_number: '7402', variant: 'SN74LS02N', label: 'U1 (7402)', start_col: 20, orientation: 'normal' }],
      switches: [
        { id: 'sw_a', label: 'Input A', col: 10, row: 'e', state: 0 },
        { id: 'sw_b', label: 'Input B', col: 14, row: 'e', state: 0 },
      ],
      leds: [{ id: 'led_y', label: 'Output Y', col: 32, row: 'e', color: 'green' }],
      wires: [
        { id: 'w1', from: 'rail:top:+5V', to: 'bb:20:f', color: '#ff9592', label: 'VCC (14)' },
        { id: 'w2', from: 'rail:bot:GND', to: 'bb:26:e', color: '#6e727a', label: 'GND (7)' },
        { id: 'w3', from: 'bb:10:e', to: 'bb:21:e', color: '#9281f7', label: 'A -> Pin 2 (1A)' },
        { id: 'w4', from: 'bb:14:e', to: 'bb:22:e', color: '#baa7ff', label: 'B -> Pin 3 (1B)' },
        { id: 'w5', from: 'bb:20:e', to: 'bb:32:e', color: '#3ad389', label: 'Pin 1 (1Y) -> LED' },
      ],
    };
    components = ['IC 7402 (SN74LS02N)', '2 Switches', '1 LED'];
    summary = '2-input NOR gate on SN74LS02N. Note Pin 1 is output 1Y and Pins 2, 3 are inputs 1A, 1B.';
  } else if (t.includes('or gate') || t.includes('7432')) {
    circuit = {
      name: 'IC 7432 — 2-Input OR Gate',
      ic_placements: [{ id: 'ic1', part_number: '7432', variant: 'SN74LS32N', label: 'U1 (7432)', start_col: 20, orientation: 'normal' }],
      switches: [
        { id: 'sw_a', label: 'Input A', col: 10, row: 'e', state: 0 },
        { id: 'sw_b', label: 'Input B', col: 14, row: 'e', state: 0 },
      ],
      leds: [{ id: 'led_y', label: 'Output Y', col: 32, row: 'e', color: 'green' }],
      wires: [
        { id: 'w1', from: 'rail:top:+5V', to: 'bb:20:f', color: '#ff9592', label: 'VCC (14)' },
        { id: 'w2', from: 'rail:bot:GND', to: 'bb:26:e', color: '#6e727a', label: 'GND (7)' },
        { id: 'w3', from: 'bb:10:e', to: 'bb:20:e', color: '#9281f7', label: 'A -> Pin 1' },
        { id: 'w4', from: 'bb:14:e', to: 'bb:21:e', color: '#baa7ff', label: 'B -> Pin 2' },
        { id: 'w5', from: 'bb:22:e', to: 'bb:32:e', color: '#3ad389', label: 'Pin 3 -> LED' },
      ],
    };
    components = ['IC 7432 (SN74LS32N)', '2 Switches', '1 LED'];
    summary = '2-input OR gate on SN74LS32N Gate 1.';
  } else {
    circuit = JSON.parse(JSON.stringify(EXPERIMENTS[0].starter_circuit));
    components = ['IC 7408 (SN74LS08N)', '2 Switches (A, B)', '1 Output LED'];
    summary =
      mode === 'junior'
        ? 'Built an AND gate using IC 7408! Turn both switches ON to light the LED.'
        : 'Synthesized 2-input AND gate using SN74LS08N Gate 1 (Pins 1 & 2 -> Pin 3, Pin 14=+5V, Pin 7=GND).';
  }

  const sim = simulateCircuit(circuit);
  const truthTable = generateTruthTable(circuit);
  return {
    interpreted_intent: prompt,
    components,
    summary,
    circuit,
    sim,
    truthTable,
  };
}

export function runLocalDebugger(params: {
  circuit: CircuitGraph;
  icPart: string;
  mode: LearningMode;
  orientationStatus?: 'unverified' | 'confirmed_normal' | 'reversed';
  unconfirmedCount?: number;
  probeReadings?: ProbeChannelReading[];
  question?: string;
}): DebugReport {
  const sim = simulateCircuit(params.circuit);
  const model = IC_LIBRARY[params.icPart] || IC_LIBRARY['7408'];
  const confirmed: DiagnosticFinding[] = [];
  const likely: DiagnosticFinding[] = [];
  const unverified: DiagnosticFinding[] = [];

  if (params.orientationStatus === 'reversed') {
    confirmed.push({
      category: 'Incorrect IC orientation',
      title: `IC ${params.icPart} rotated 180°`,
      evidence: 'Orientation marked reversed; VCC and GND pins are inverted.',
      action: 'Remove power immediately and seat the IC with its notch facing left.',
    });
  } else if (params.orientationStatus === 'unverified') {
    unverified.push({
      category: 'Incorrect IC orientation',
      title: 'IC notch alignment not visually confirmed',
      evidence: 'Camera inspection cannot verify hidden Pin-1 seating without user confirmation.',
      action: 'Confirm the U-notch faces left before powering the trainer kit.',
    });
  }

  for (const issue of sim.issues) {
    if (['MISSING_VCC', 'MISSING_GND', 'REVERSED_POWER_POLARITY', 'POWER_SHORT_CIRCUIT', 'SIGNAL_CONTENTION'].includes(issue.code)) {
      confirmed.push({
        category: issue.code.includes('VCC') || issue.code.includes('GND') || issue.code.includes('SHORT') ? 'Missing supply' : 'Incorrect pin mapping',
        title: issue.code.replace(/_/g, ' '),
        evidence: issue.message,
        action: `Verify ${model.variant} power rails (+5V Pin ${model.pin_count}, GND Pin ${model.pin_count / 2}) and net routing.`,
      });
    } else if (issue.code === 'FLOATING_INPUT') {
      likely.push({
        category: 'Floating input',
        title: 'Floating Gate Input',
        evidence: issue.message,
        action: 'Connect the input pin to a valid switch, +5V, or GND.',
      });
    } else if (issue.code === 'IC_ORIENTATION_REVERSED') {
      confirmed.push({
        category: 'Incorrect IC orientation',
        title: 'Virtual IC Orientation Reversed',
        evidence: issue.message,
        action: 'Flip IC orientation back to normal (notch left).',
      });
    }
  }

  if ((params.unconfirmedCount || 0) > 0) {
    unverified.push({
      category: 'Missing connection',
      title: `${params.unconfirmedCount} physical connection check(s) unconfirmed`,
      evidence: 'Breadboard spring contacts cannot be proven by a single top-down photograph.',
      action: 'Confirm each jumper wire seating in the Physical LiveLab checklist.',
    });
  }

  const hasLiveHardware = (params.probeReadings || []).some((r) => !r.is_demo_measurement);
  for (const r of params.probeReadings || []) {
    if (r.logic_state === 'FLOAT') {
      likely.push({
        category: 'Floating input',
        title: `Indeterminate voltage on ${r.target_node}${r.is_demo_measurement ? ' (Demo Mode)' : ''}`,
        evidence: `Channel ${r.channel} read ${r.voltage_v.toFixed(2)}V (0.8V–2.0V undefined TTL zone).`,
        action: 'Check jumper continuity and switch pull-down/pull-up state.',
      });
    } else if (r.logic_state === 'INVALID') {
      confirmed.push({
        category: 'Unexpected output',
        title: `Over-voltage / out-of-range on ${r.target_node}`,
        evidence: `Channel ${r.channel} read ${r.voltage_v.toFixed(2)}V outside safe 0–5.5V TTL envelope.`,
        action: 'Disconnect probe and check trainer kit supply regulator.',
      });
    }
  }

  if (!hasLiveHardware) {
    unverified.push({
      category: 'Possible faulty component',
      title: 'Physical silicon health unverified (No Live Probe Attached)',
      evidence: 'Smart Probe is disconnected or in Demo Mode; hardware output voltage has not been measured.',
      action: 'Attach an RP2040 Smart Probe or measure Pin 14 / output pin with a DMM.',
    });
  }

  const explanation =
    params.mode === 'junior'
      ? confirmed.length > 0
        ? `Let's fix ${confirmed[0].title} first: ${confirmed[0].evidence}`
        : likely.length > 0
          ? `Power looks good! Next, check this likely issue: ${likely[0].evidence}`
          : 'Your simulated circuit wiring looks great! Make sure your physical wires match the diagram.'
      : `Analyzed ${model.variant} (${model.datasheet_reference}). Confirmed: ${confirmed.length}, Likely: ${likely.length}, Unverified: ${unverified.length}.${params.question ? ` Note on "${params.question}": inspect confirmed net drivers before replacing the IC.` : ''}`;

  return {
    pipeline_stages_completed: 11,
    ic_variant: model.variant,
    learning_mode: params.mode,
    confirmed_problems: confirmed,
    likely_problems: likely,
    unverified_possibilities: unverified,
    explanation,
    simulation_valid: sim.valid,
    power_ok: sim.power_ok,
  };
}
