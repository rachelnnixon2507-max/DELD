export type LearningMode = 'junior' | 'engineering';

export type ScreenId =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'ai-generator'
  | 'virtual-lab'
  | 'physical-livelab'
  | 'ai-assistant'
  | 'experiments'
  | 'notebook'
  | 'reports';

export type LogicLevel = '0' | '1' | 'X' | 'ERR';

export type BreadboardRow = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j';

export interface ICPinSpec {
  pin: number;
  name: string;
  role: 'input' | 'output' | 'vcc' | 'gnd';
  gate?: string;
}

export interface ICModelSpec {
  part_number: string;
  variant: string;
  other_supported_variants: string[];
  manufacturer: string;
  family: string;
  package: 'DIP-14' | 'DIP-16';
  pin_count: 14 | 16;
  name: string;
  description: string;
  datasheet_reference: string;
  variant_note: string;
  electrical_specs: {
    vcc_min_v: number;
    vcc_nom_v: number;
    vcc_max_v: number;
    vih_min_v: number;
    vil_max_v: number;
    voh_min_v: number;
    vol_max_v: number;
    tpd_typ_ns: number;
    max_io_sink_ma: number;
  };
  pins: ICPinSpec[];
  logic_model:
    | {
        type: 'quad_2input';
        op: 'AND' | 'NAND' | 'OR' | 'NOR' | 'XOR';
        gates: { id: string; inputs: [number, number]; output: number }[];
      }
    | {
        type: 'hex_inverter';
        op: 'NOT';
        gates: { id: string; inputs: [number]; output: number }[];
      }
    | {
        type: 'decoder_3to8';
        select_pins: { A: number; B: number; C: number };
        enable_pins: { G1: number; G2A_N: number; G2B_N: number };
        output_pins: Record<number, number>;
      }
    | {
        type: 'mux_8to1';
        select_pins: { A: number; B: number; C: number };
        strobe_n_pin: number;
        data_pins: Record<number, number>;
        output_y_pin: number;
        output_w_pin: number;
      };
}

export interface ICPlacement {
  id: string;
  part_number: string;
  variant?: string;
  label: string;
  start_col: number;
  orientation: 'normal' | 'flipped_180';
}

export interface SwitchComponent {
  id: string;
  label: string;
  col: number;
  row: BreadboardRow;
  state: 0 | 1;
}

export interface LedComponent {
  id: string;
  label: string;
  col: number;
  row: BreadboardRow;
  color: 'green' | 'red' | 'amber' | 'violet';
}

export interface WireConnection {
  id: string;
  from: string;
  to: string;
  color: string;
  label?: string;
}

export interface CircuitGraph {
  name: string;
  ic_placements: ICPlacement[];
  switches: SwitchComponent[];
  leds: LedComponent[];
  wires: WireConnection[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  node?: string | null;
  component_id?: string | null;
}

export interface PinState {
  pin: number;
  name: string;
  role: string;
  net_id: string;
  level: LogicLevel;
}

export interface LedState {
  id: string;
  label: string;
  color: string;
  net_id: string;
  level: LogicLevel;
  lit: boolean;
}

export interface SimulationResult {
  valid: boolean;
  power_ok: boolean;
  issues: ValidationIssue[];
  net_levels: Record<string, LogicLevel>;
  pin_states: Record<string, PinState[]>;
  led_states: Record<string, LedState>;
  node_to_net: Record<string, string>;
}

export interface TruthTableResult {
  supported: boolean;
  reason?: string;
  input_columns: string[];
  output_columns: string[];
  rows: Record<string, string>[];
  valid: boolean;
}

export interface ExperimentSpec {
  id: string;
  slug: string;
  title: string;
  category:
    | 'Basic logic gates'
    | 'Combinational circuits'
    | 'Sequential circuits'
    | 'Digital IC experiments'
    | 'Advanced electronics';
  difficulty: 'Beginner' | 'Intermediate' | 'Engineering';
  target_mode: 'both' | 'junior' | 'engineering';
  ic_part_number: string;
  aim: string;
  components: string[];
  procedure: string[];
  expected_truth_table: Record<string, string | number>[];
  junior_notes: string;
  engineering_notes: string;
  starter_circuit: CircuitGraph;
}

export interface TrainerKitProfile {
  id: string;
  slug: string;
  name: string;
  manufacturer: string;
  supply_voltage_v: number;
  switch_count: number;
  led_count: number;
  breadboard_tie_points: number;
  regions: string[];
}

export interface ProbeChannelReading {
  channel: number;
  target_node: string;
  voltage_v: number;
  logic_state: 'HIGH' | 'LOW' | 'FLOAT' | 'INVALID';
  is_valid: boolean;
  is_demo_measurement: boolean;
}

export interface ManualCheckItem {
  id: string;
  label: string;
  confirmed: boolean;
}

export interface CameraInspectionResult {
  status: 'awaiting_confirmation' | 'confirmed';
  image_filename: string;
  image_preview_url?: string;
  image_size_bytes: number;
  expected_ic_part: string;
  detected_ic_part: string | null;
  orientation_status: 'unverified' | 'confirmed_normal' | 'reversed';
  confidence: number;
  notice: string;
  required_manual_checks: ManualCheckItem[];
}

export interface DiagnosticFinding {
  category: string;
  title: string;
  evidence: string;
  action: string;
}

export interface DebugReport {
  pipeline_stages_completed: number;
  ic_variant: string;
  learning_mode: LearningMode;
  confirmed_problems: DiagnosticFinding[];
  likely_problems: DiagnosticFinding[];
  unverified_possibilities: DiagnosticFinding[];
  explanation: string;
  simulation_valid: boolean;
  power_ok: boolean;
}

export interface StudentUser {
  id: string;
  email: string;
  full_name: string;
  learning_mode: LearningMode;
  institution: string;
  semester_or_grade: string;
}

export interface SavedCircuitRecord {
  id: string;
  name: string;
  source: 'manual' | 'ai_generated' | 'physical_twin';
  updated_at: string;
  version: number;
  graph: CircuitGraph;
}

export interface NotebookEntry {
  id: string;
  experiment_title: string;
  ic_part: string;
  created_at: string;
  circuit_name: string;
  photo_filename?: string;
  mode: 'demo_mode' | 'hardware_connected';
  probe_readings: ProbeChannelReading[];
  debug_summary: string;
  truth_table: TruthTableResult;
}

export interface LabReportRecord {
  id: string;
  title: string;
  student_name: string;
  learning_mode: LearningMode;
  aim: string;
  components: string[];
  pin_connections: WireConnection[];
  simulated_truth_table: TruthTableResult;
  measured_observations: ProbeChannelReading[];
  conclusion: string;
  created_at: string;
}
