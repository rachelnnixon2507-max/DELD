import React, { useMemo, useState } from 'react';
import {
  Cable,
  Cpu,
  Lightbulb,
  Play,
  Redo2,
  RotateCw,
  Save,
  Table2,
  ToggleLeft,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BreadboardCanvas } from '../components/BreadboardCanvas';
import { Badge, Button, Card, StatusBanner, StatusDot } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { EXPERIMENTS } from '../data/experiments';
import { IC_LIBRARY } from '../data/icLibrary';
import { generateTruthTable, simulateCircuit } from '../lib/simulator';
import { BreadboardRow } from '../types/circuit';

const WIRE_COLORS = [
  { name: 'Iris Violet', hex: '#9281f7' },
  { name: 'Signal Blue', hex: '#3b9eff' },
  { name: 'Pulse Green', hex: '#3ad389' },
  { name: 'Alarm Red', hex: '#ff9592' },
  { name: 'Ash GND', hex: '#6e727a' },
];

export const VirtualLabPage: React.FC = () => {
  const {
    circuit,
    setCircuit,
    undoCircuit,
    redoCircuit,
    canUndo,
    canRedo,
    saveCurrentCircuit,
    learningMode,
    setScreen,
  } = useApp();

  const [interactionMode, setInteractionMode] = useState<'select' | 'wire' | 'place_ic' | 'place_switch' | 'place_led'>('select');
  const [pendingIcPart, setPendingIcPart] = useState<string>('7408');
  const [wireColor, setWireColor] = useState<string>('#9281f7');
  const [selectedIcId, setSelectedIcId] = useState<string | null>(circuit.ic_placements[0]?.id || null);
  const [simEnabled, setSimEnabled] = useState(true);
  const [saveFeedback, setSaveFeedback] = useState(false);

  const simulation = useMemo(() => {
    if (!simEnabled) {
      return {
        valid: true,
        power_ok: false,
        issues: [],
        net_levels: {},
        pin_states: {},
        led_states: {},
        node_to_net: {},
      };
    }
    return simulateCircuit(circuit);
  }, [circuit, simEnabled]);

  const truthTable = useMemo(() => generateTruthTable(circuit), [circuit]);

  const selectedIc = circuit.ic_placements.find((ic) => ic.id === selectedIcId) || circuit.ic_placements[0] || null;
  const selectedIcSpec = selectedIc ? IC_LIBRARY[selectedIc.part_number] : null;

  const handleToggleSwitch = (switchId: string) => {
    setCircuit({
      ...circuit,
      switches: circuit.switches.map((sw) =>
        sw.id === switchId ? { ...sw, state: sw.state === 1 ? 0 : 1 } : sw
      ),
    });
  };

  const handleAddWire = (fromNode: string, toNode: string) => {
    setCircuit({
      ...circuit,
      wires: [
        ...circuit.wires,
        {
          id: `w-${Date.now()}`,
          from: fromNode,
          to: toNode,
          color: wireColor,
          label: `${fromNode} → ${toNode}`,
        },
      ],
    });
  };

  const handleDeleteWire = (wireId: string) => {
    setCircuit({
      ...circuit,
      wires: circuit.wires.filter((w) => w.id !== wireId),
    });
  };

  const handlePlaceComponentAt = (col: number, row: BreadboardRow) => {
    if (interactionMode === 'place_ic') {
      const model = IC_LIBRARY[pendingIcPart];
      if (!model) return;
      const newId = `ic-${Date.now().toString().slice(-4)}`;
      setCircuit({
        ...circuit,
        ic_placements: [
          ...circuit.ic_placements,
          {
            id: newId,
            part_number: pendingIcPart,
            variant: model.variant,
            label: `U${circuit.ic_placements.length + 1} (${pendingIcPart})`,
            start_col: Math.min(col, 40),
            orientation: 'normal',
          },
        ],
      });
      setSelectedIcId(newId);
      setInteractionMode('select');
    } else if (interactionMode === 'place_switch') {
      const idx = circuit.switches.length + 1;
      setCircuit({
        ...circuit,
        switches: [
          ...circuit.switches,
          { id: `sw-${Date.now()}`, label: `IN${idx}`, col, row, state: 0 },
        ],
      });
      setInteractionMode('select');
    } else if (interactionMode === 'place_led') {
      const idx = circuit.leds.length + 1;
      setCircuit({
        ...circuit,
        leds: [
          ...circuit.leds,
          { id: `led-${Date.now()}`, label: `OUT${idx}`, col, row, color: 'green' },
        ],
      });
      setInteractionMode('select');
    }
  };

  const handleFlipIcOrientation = (icId: string) => {
    setCircuit({
      ...circuit,
      ic_placements: circuit.ic_placements.map((ic) =>
        ic.id === icId
          ? { ...ic, orientation: ic.orientation === 'normal' ? 'flipped_180' : 'normal' }
          : ic
      ),
    });
  };

  const handleRemoveIc = (icId: string) => {
    setCircuit({
      ...circuit,
      ic_placements: circuit.ic_placements.filter((ic) => ic.id !== icId),
    });
    if (selectedIcId === icId) setSelectedIcId(null);
  };

  const handleClearBoard = () => {
    setCircuit({
      name: 'Blank Breadboard Project',
      ic_placements: [],
      switches: [],
      leds: [],
      wires: [],
    });
  };

  const handleSave = () => {
    saveCurrentCircuit('manual');
    setSaveFeedback(true);
    setTimeout(() => setSaveFeedback(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#292d30]">
        <div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[12px] text-[#9281f7]">virtual_lab.workspace</span>
            <StatusDot
              color={simulation.valid && simulation.power_ok ? 'green' : 'amber'}
              label={simulation.valid && simulation.power_ok ? 'power_&_logic: valid' : 'check_wiring'}
            />
          </div>
          <input
            value={circuit.name}
            onChange={(e) => setCircuit({ ...circuit, name: e.target.value }, false)}
            className="mt-1 bg-transparent text-[22px] font-medium text-white focus:outline-none border-b border-transparent focus:border-[#292d30]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={undoCircuit} disabled={!canUndo}>
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </Button>
          <Button variant="secondary" size="sm" onClick={redoCircuit} disabled={!canRedo}>
            <Redo2 className="w-3.5 h-3.5" /> Redo
          </Button>
          <Button
            variant={simEnabled ? 'signal' : 'secondary'}
            size="sm"
            onClick={() => setSimEnabled(!simEnabled)}
          >
            <Play className="w-3.5 h-3.5" /> {simEnabled ? 'Sim Live' : 'Run Sim'}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleSave}>
            <Save className="w-3.5 h-3.5" /> {saveFeedback ? 'Saved' : 'Save'}
          </Button>
          <Button size="sm" onClick={() => setScreen('physical-livelab')}>
            Compare in LiveLab
          </Button>
        </div>
      </div>

      {/* 3-Column Lab Grid */}
      <div className="grid xl:grid-cols-12 gap-4 items-start">
        {/* LEFT: Component Library */}
        <Card className="xl:col-span-3 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#a1a4a5]">Components</h2>
            <button onClick={handleClearBoard} className="font-mono text-[11px] text-[#6e727a] hover:text-[#ff9592]">
              clear
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setInteractionMode('select')}
              className={`p-2 rounded-[6px] text-[12px] font-medium border transition-colors ${
                interactionMode === 'select' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
              }`}
            >
              Inspect
            </button>
            <button
              onClick={() => setInteractionMode('wire')}
              className={`p-2 rounded-[6px] text-[12px] font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                interactionMode === 'wire' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
              }`}
            >
              <Cable className="w-3.5 h-3.5" /> Wire
            </button>
            <button
              onClick={() => setInteractionMode('place_switch')}
              className={`p-2 rounded-[6px] text-[12px] font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                interactionMode === 'place_switch' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
              }`}
            >
              <ToggleLeft className="w-3.5 h-3.5" /> + Switch
            </button>
            <button
              onClick={() => setInteractionMode('place_led')}
              className={`p-2 rounded-[6px] text-[12px] font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                interactionMode === 'place_led' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" /> + LED
            </button>
          </div>

          {interactionMode !== 'select' && (
            <div className="p-2.5 rounded-[6px] border border-[#292d30] font-mono text-[11px] text-[#9281f7]">
              {interactionMode === 'wire' && 'Click two holes or rail pins to connect.'}
              {interactionMode === 'place_ic' && `Click breadboard hole to seat IC ${pendingIcPart}.`}
              {interactionMode === 'place_switch' && 'Click breadboard hole to insert switch.'}
              {interactionMode === 'place_led' && 'Click breadboard hole to insert LED.'}
            </div>
          )}

          <div>
            <div className="font-mono text-[11px] text-[#6e727a] mb-1.5">Wire Color</div>
            <div className="flex items-center gap-2">
              {WIRE_COLORS.map((wc) => (
                <button
                  key={wc.hex}
                  onClick={() => {
                    setWireColor(wc.hex);
                    setInteractionMode('wire');
                  }}
                  title={wc.name}
                  className={`w-5 h-5 rounded-full border transition-transform ${
                    wireColor === wc.hex ? 'border-white scale-110' : 'border-transparent opacity-70'
                  }`}
                  style={{ backgroundColor: wc.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#6e727a] mb-2">74xx ICs</div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {Object.values(IC_LIBRARY).map((ic) => (
                <button
                  key={ic.part_number}
                  onClick={() => {
                    setPendingIcPart(ic.part_number);
                    setInteractionMode('place_ic');
                  }}
                  className={`w-full text-left p-2.5 rounded-[6px] border transition-colors ${
                    interactionMode === 'place_ic' && pendingIcPart === ic.part_number
                      ? 'border-white'
                      : 'border-[#292d30] hover:border-[#6e727a]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[12px]">
                    <span className="text-[#9281f7]">{ic.variant}</span>
                    <span className="text-[#6e727a]">{ic.package}</span>
                  </div>
                  <div className="text-[11px] text-[#a1a4a5] mt-0.5 truncate">{ic.name}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#6e727a] mb-1.5">Starters</div>
            <div className="space-y-1">
              {EXPERIMENTS.slice(0, 4).map((exp) => (
                <button
                  key={exp.id}
                  onClick={() => setCircuit(JSON.parse(JSON.stringify(exp.starter_circuit)), true)}
                  className="w-full text-left px-2.5 py-1.5 rounded-[6px] border border-[#292d30] hover:border-[#6e727a] font-mono text-[11px] text-[#a1a4a5] hover:text-white truncate"
                >
                  {exp.ic_part_number}: {exp.title}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* CENTER: Breadboard */}
        <div className="xl:col-span-6">
          <BreadboardCanvas
            circuit={circuit}
            simulation={simulation}
            wireColor={wireColor}
            interactionMode={interactionMode}
            pendingIcPart={pendingIcPart}
            selectedIcId={selectedIc?.id}
            onSelectIc={setSelectedIcId}
            onToggleSwitch={handleToggleSwitch}
            onAddWire={handleAddWire}
            onDeleteWire={handleDeleteWire}
            onPlaceComponentAt={handlePlaceComponentAt}
          />
        </div>

        {/* RIGHT: Inspector */}
        <Card className="xl:col-span-3 p-4 space-y-4">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#a1a4a5]">Pin Inspector</h2>

          {selectedIc && selectedIcSpec ? (
            <div className="space-y-3">
              <div className="p-3 rounded-[16px] bg-[#000000] border border-[#292d30]">
                <div className="flex items-center justify-between font-mono text-[13px]">
                  <span className="text-[#9281f7]">{selectedIcSpec.variant}</span>
                  <Badge tone="neutral">{selectedIcSpec.family}</Badge>
                </div>
                <div className="text-[13px] text-white mt-1">{selectedIcSpec.name}</div>
                <div className="text-[11px] text-[#a1a4a5] mt-1">
                  {learningMode === 'junior'
                    ? selectedIcSpec.description
                    : `${selectedIcSpec.datasheet_reference} · VCC ${selectedIcSpec.electrical_specs.vcc_min_v}–${selectedIcSpec.electrical_specs.vcc_max_v}V`}
                </div>
                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => handleFlipIcOrientation(selectedIc.id)}
                  >
                    <RotateCw className="w-3 h-3" /> Flip 180°
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleRemoveIc(selectedIc.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              <div className="p-2.5 rounded-[6px] border border-[#292d30] text-[11px] text-[#a1a4a5]">
                {selectedIcSpec.variant_note}
              </div>

              <div>
                <div className="font-mono text-[11px] uppercase text-[#6e727a] mb-1.5">Pin States</div>
                <div className="max-h-64 overflow-y-auto divide-y divide-[#292d30] rounded-[6px] border border-[#292d30] bg-[#000000]">
                  {(simulation.pin_states[selectedIc.id] || []).map((p) => (
                    <div key={p.pin} className="px-2.5 py-1.5 flex items-center justify-between text-[12px] font-mono">
                      <div>
                        <span className="text-[#6e727a] mr-2">P{p.pin}</span>
                        <span className="text-[#f0f0f0]">{p.name}</span>
                      </div>
                      <span
                        className={
                          p.level === '1'
                            ? 'text-[#3ad389]'
                            : p.level === '0'
                              ? 'text-[#6e727a]'
                              : p.level === 'ERR'
                                ? 'text-[#ff9592]'
                                : 'text-[#ffca16]'
                        }
                      >
                        {p.level}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-[12px] text-[#a1a4a5] p-4 rounded-[16px] border border-[#292d30]">
              <Cpu className="w-4 h-4 text-[#9281f7] mb-2" />
              Click any IC on the breadboard to inspect its pinout and live net states.
            </div>
          )}
        </Card>
      </div>

      {/* BOTTOM: Diagnostics & Truth Table */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-medium text-white">Simulation Diagnostics</h2>
            <StatusDot
              color={simulation.issues.length === 0 ? 'green' : 'amber'}
              label={simulation.issues.length === 0 ? '0 faults' : `${simulation.issues.length} alert(s)`}
            />
          </div>
          {simulation.issues.length === 0 ? (
            <StatusBanner
              tone="success"
              title="All Rules Passed"
              message="All placed ICs are powered cleanly with zero rail shorts or floating gate inputs."
            />
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {simulation.issues.map((issue, idx) => (
                <StatusBanner
                  key={idx}
                  tone={issue.severity === 'error' ? 'error' : 'warning'}
                  title={issue.code}
                  message={issue.message}
                />
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Table2 className="w-4 h-4 text-[#9281f7]" />
              <h2 className="text-[15px] font-medium text-white">Simulated Truth Table</h2>
            </div>
            <span className="font-mono text-[12px] text-[#a1a4a5]">{truthTable.rows.length} states</span>
          </div>
          {truthTable.supported && truthTable.rows.length > 0 ? (
            <div className="overflow-x-auto max-h-48 rounded-[16px] border border-[#292d30]">
              <table className="w-full text-[12px] font-mono text-left">
                <thead className="bg-[#000000] text-[#a1a4a5] border-b border-[#292d30] sticky top-0">
                  <tr>
                    {truthTable.input_columns.map((c) => (
                      <th key={c} className="px-3 py-2">{c}</th>
                    ))}
                    {truthTable.output_columns.map((c) => (
                      <th key={c} className="px-3 py-2 text-[#9281f7]">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292d30] bg-[#000000]">
                  {truthTable.rows.map((row, idx) => (
                    <tr key={idx}>
                      {truthTable.input_columns.map((c) => (
                        <td key={c} className="px-3 py-1.5 text-[#f0f0f0]">{row[c]}</td>
                      ))}
                      {truthTable.output_columns.map((c) => (
                        <td
                          key={c}
                          className={`px-3 py-1.5 ${
                            row[c] === '1' ? 'text-[#3ad389]' : row[c] === '0' ? 'text-[#a1a4a5]' : 'text-[#ffca16]'
                          }`}
                        >
                          {row[c]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-[13px] text-[#a1a4a5] p-3 rounded-[6px] border border-[#292d30]">
              Place at least 1 input switch and 1 output LED to enumerate truth tables.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

