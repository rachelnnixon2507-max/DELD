import React, { useMemo, useState } from 'react';
import { Activity, BookMarked, Camera, CheckCircle2, Cpu, Upload } from 'lucide-react';
import { Badge, Button, Card, StatusBanner, StatusDot } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { EXPERIMENTS, TRAINER_KITS } from '../data/experiments';
import { generateTruthTable, runLocalDebugger, simulateCircuit } from '../lib/simulator';
import { CameraInspectionResult, ProbeChannelReading } from '../types/circuit';

const DEFAULT_DEMO_CHANNELS: ProbeChannelReading[] = [
  { channel: 0, target_node: 'Input A', voltage_v: 4.91, logic_state: 'HIGH', is_valid: true, is_demo_measurement: true },
  { channel: 1, target_node: 'Input B', voltage_v: 4.89, logic_state: 'HIGH', is_valid: true, is_demo_measurement: true },
  { channel: 2, target_node: 'Output Y', voltage_v: 3.65, logic_state: 'HIGH', is_valid: true, is_demo_measurement: true },
];

export const PhysicalLiveLabPage: React.FC = () => {
  const { activeExperiment, setActiveExperiment, learningMode, addNotebookEntry, setScreen } = useApp();
  const [selectedKitSlug, setSelectedKitSlug] = useState(TRAINER_KITS[0].slug);
  const [inspection, setInspection] = useState<CameraInspectionResult | null>(null);
  const [orientationChoice, setOrientationChoice] = useState<'unverified' | 'confirmed_normal' | 'reversed'>('unverified');
  const [probeReadings, setProbeReadings] = useState<ProbeChannelReading[]>([]);
  const [simInputA, setSimInputA] = useState<0 | 1>(1);
  const [simInputB, setSimInputB] = useState<0 | 1>(1);
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedKit = TRAINER_KITS.find((k) => k.slug === selectedKitSlug) || TRAINER_KITS[0];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setInspection({
      status: 'awaiting_confirmation',
      image_filename: file.name,
      image_preview_url: previewUrl,
      image_size_bytes: file.size,
      expected_ic_part: activeExperiment.ic_part_number,
      detected_ic_part: null,
      orientation_status: 'unverified',
      confidence: 0,
      notice:
        'Photo uploaded. Automated CV requires a server vision model key; CircuitMind never fabricates IC detections or hidden spring connectivity.',
      required_manual_checks: [
        { id: 'chk_notch', label: `IC ${activeExperiment.ic_part_number} notch faces LEFT (Pin 1 bottom-left)`, confirmed: false },
        { id: 'chk_vcc', label: 'VCC pin wired to +5V supply rail', confirmed: false },
        { id: 'chk_gnd', label: 'GND pin wired to 0V GND rail', confirmed: false },
        { id: 'chk_inputs', label: 'Trainer-kit input switches wired to gate inputs', confirmed: false },
        { id: 'chk_output', label: 'Gate output wired to LED / Smart Probe Channel 2', confirmed: false },
      ],
    });
    setOrientationChoice('unverified');
  };

  const toggleManualCheck = (id: string) => {
    if (!inspection) return;
    const nextChecks = inspection.required_manual_checks.map((c) =>
      c.id === id ? { ...c, confirmed: !c.confirmed } : c
    );
    setInspection({
      ...inspection,
      status: nextChecks.every((c) => c.confirmed) ? 'confirmed' : 'awaiting_confirmation',
      required_manual_checks: nextChecks,
    });
  };

  const loadDemoProbePacket = () => {
    const expCircuit = JSON.parse(JSON.stringify(activeExperiment.starter_circuit));
    if (expCircuit.switches[0]) expCircuit.switches[0].state = simInputA;
    if (expCircuit.switches[1]) expCircuit.switches[1].state = simInputB;
    const sim = simulateCircuit(expCircuit);
    const firstLed = Object.values(sim.led_states)[0];
    const outVoltage = firstLed?.level === '1' ? 3.65 : 0.14;

    setProbeReadings([
      {
        channel: 0,
        target_node: expCircuit.switches[0]?.label || 'Input A',
        voltage_v: simInputA === 1 ? 4.91 : 0.08,
        logic_state: simInputA === 1 ? 'HIGH' : 'LOW',
        is_valid: true,
        is_demo_measurement: true,
      },
      {
        channel: 1,
        target_node: expCircuit.switches[1]?.label || 'Input B',
        voltage_v: simInputB === 1 ? 4.89 : 0.1,
        logic_state: simInputB === 1 ? 'HIGH' : 'LOW',
        is_valid: true,
        is_demo_measurement: true,
      },
      {
        channel: 2,
        target_node: firstLed?.label || 'Output Y',
        voltage_v: outVoltage,
        logic_state: firstLed?.level === '1' ? 'HIGH' : 'LOW',
        is_valid: true,
        is_demo_measurement: true,
      },
    ]);
  };

  const injectDemoFloatingFault = () => {
    setProbeReadings([
      { channel: 0, target_node: 'Input A', voltage_v: 4.9, logic_state: 'HIGH', is_valid: true, is_demo_measurement: true },
      { channel: 1, target_node: 'Input B', voltage_v: 1.42, logic_state: 'FLOAT', is_valid: true, is_demo_measurement: true },
      { channel: 2, target_node: 'Output Y', voltage_v: 0.15, logic_state: 'LOW', is_valid: true, is_demo_measurement: true },
    ]);
  };

  const unconfirmedCount = inspection
    ? inspection.required_manual_checks.filter((c) => !c.confirmed).length
    : 5;

  const twinComparison = useMemo(() => {
    const expCircuit = JSON.parse(JSON.stringify(activeExperiment.starter_circuit));
    if (expCircuit.switches[0]) expCircuit.switches[0].state = simInputA;
    if (expCircuit.switches[1]) expCircuit.switches[1].state = simInputB;
    const sim = simulateCircuit(expCircuit);
    const activeProbe = probeReadings.length > 0 ? probeReadings : [];

    return activeProbe.map((r) => {
      const matchingLed = Object.values(sim.led_states).find((l) => l.label === r.target_node);
      const matchingSw = expCircuit.switches.find((s: { label: string; state: number }) => s.label === r.target_node);
      const expected = matchingLed
        ? matchingLed.level === '1'
          ? 'HIGH'
          : matchingLed.level === '0'
            ? 'LOW'
            : 'FLOAT'
        : matchingSw
          ? matchingSw.state === 1
            ? 'HIGH'
            : 'LOW'
          : 'UNKNOWN';
      return {
        ...r,
        expected,
        matches: expected === 'UNKNOWN' ? null : expected === r.logic_state,
      };
    });
  }, [activeExperiment, probeReadings, simInputA, simInputB]);

  const debugReport = useMemo(
    () =>
      runLocalDebugger({
        circuit: activeExperiment.starter_circuit,
        icPart: activeExperiment.ic_part_number,
        mode: learningMode,
        orientationStatus: orientationChoice,
        unconfirmedCount,
        probeReadings,
      }),
    [activeExperiment, learningMode, orientationChoice, unconfirmedCount, probeReadings]
  );

  const handleSaveToNotebook = () => {
    addNotebookEntry({
      id: `nb-${Date.now()}`,
      experiment_title: activeExperiment.title,
      ic_part: activeExperiment.ic_part_number,
      created_at: new Date().toLocaleString(),
      circuit_name: activeExperiment.starter_circuit.name,
      photo_filename: inspection?.image_filename,
      mode: 'demo_mode',
      probe_readings: probeReadings.length ? probeReadings : DEFAULT_DEMO_CHANNELS,
      debug_summary: debugReport.explanation,
      truth_table: generateTruthTable(activeExperiment.starter_circuit),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#292d30]">
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-[12px] text-[#9281f7]">livelab.physical_twin</span>
            <StatusDot color="amber" label="hardware: not_connected (demo_mode)" />
          </div>
          <h1 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
            Physical IC Trainer-Kit Workspace
          </h1>
          <p className="text-[14px] text-[#a1a4a5] mt-1.5">
            Inspect physical board photos, confirm hidden connections, and compare protected RP2040 probe readings.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={handleSaveToNotebook}>
            <BookMarked className="w-3.5 h-3.5" /> {savedNotice ? 'Saved' : 'Save to Notebook'}
          </Button>
          <Button size="sm" onClick={() => setScreen('reports')}>
            Generate Lab Report
          </Button>
        </div>
      </div>

      <StatusBanner
        tone="warning"
        title="Smart Probe & Live Camera Currently in Demo Mode"
        message="No physical RP2040 USB probe or live camera feed is attached. Sample probe packets are explicitly labeled Demo Mode."
      />

      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-5">
          <label className="font-mono text-[11px] uppercase text-[#a1a4a5] block mb-2">Trainer-Kit Profile</label>
          <select
            value={selectedKitSlug}
            onChange={(e) => setSelectedKitSlug(e.target.value)}
            className="w-full px-3 py-2 rounded-[6px] bg-[#000000] border border-[#292d30] text-[13px] text-white focus:outline-none focus:border-white"
          >
            {TRAINER_KITS.map((kit) => (
              <option key={kit.slug} value={kit.slug}>
                {kit.name}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {selectedKit.regions.map((r) => (
              <Badge key={r} tone="neutral">{r}</Badge>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <label className="font-mono text-[11px] uppercase text-[#a1a4a5] block mb-2">Target Experiment</label>
          <select
            value={activeExperiment.slug}
            onChange={(e) => {
              const found = EXPERIMENTS.find((ex) => ex.slug === e.target.value);
              if (found) setActiveExperiment(found);
            }}
            className="w-full px-3 py-2 rounded-[6px] bg-[#000000] border border-[#292d30] text-[13px] text-white focus:outline-none focus:border-white"
          >
            {EXPERIMENTS.map((exp) => (
              <option key={exp.slug} value={exp.slug}>
                IC {exp.ic_part_number} — {exp.title}
              </option>
            ))}
          </select>
          <div className="text-[13px] text-[#a1a4a5] mt-3">{activeExperiment.aim}</div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#f0f0f0]" />
              <h2 className="text-[16px] font-medium text-white">Physical Circuit Photo Inspection</h2>
            </div>
            <StatusDot
              color={inspection ? (inspection.status === 'confirmed' ? 'green' : 'amber') : 'violet'}
              label={inspection ? inspection.status : 'no_photo'}
            />
          </div>

          <label className="flex flex-col items-center justify-center p-6 rounded-[16px] border border-[#292d30] hover:border-white bg-[#000000] cursor-pointer transition-colors">
            <Upload className="w-5 h-5 text-[#9281f7] mb-2" />
            <span className="text-[14px] font-medium text-white">Upload Trainer-Kit Photograph</span>
            <span className="text-[12px] text-[#a1a4a5] mt-1">JPG or PNG · Inspect IC markings &amp; wire routes</span>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>

          {inspection && (
            <div className="space-y-3">
              {inspection.image_preview_url && (
                <div className="rounded-[16px] overflow-hidden border border-[#292d30] bg-[#000000] max-h-56 flex items-center justify-center">
                  <img src={inspection.image_preview_url} alt="Uploaded physical circuit" className="max-h-56 object-contain" />
                </div>
              )}
              <div className="p-3 rounded-[6px] border border-[#292d30] text-[12px] text-[#a1a4a5]">
                <div className="font-mono text-[#9281f7] mb-1">{inspection.image_filename}</div>
                {inspection.notice}
              </div>
            </div>
          )}

          <div>
            <div className="font-mono text-[11px] uppercase text-[#a1a4a5] mb-2">IC Orientation Verification</div>
            <div className="grid grid-cols-3 gap-2 text-[12px]">
              {(
                [
                  ['unverified', 'Unverified'],
                  ['confirmed_normal', 'Notch Left (OK)'],
                  ['reversed', 'Notch Right (Rev)'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => setOrientationChoice(val)}
                  className={`py-2 px-2 rounded-[6px] border font-medium transition-colors ${
                    orientationChoice === val
                      ? val === 'reversed'
                        ? 'border-[#ff9592] text-[#ff9592]'
                        : 'border-[#3b9eff] text-[#70b8ff]'
                      : 'border-[#292d30] text-[#a1a4a5]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-medium text-white">Manual Connection Confirmation</h2>
            <StatusDot
              color={unconfirmedCount === 0 ? 'green' : 'amber'}
              label={unconfirmedCount === 0 ? 'all_confirmed' : `${unconfirmedCount} unconfirmed`}
            />
          </div>
          <p className="text-[13px] text-[#a1a4a5]">
            A photograph cannot prove internal breadboard spring contact. Confirm each connection manually:
          </p>

          <div className="space-y-2">
            {(
              inspection?.required_manual_checks || [
                { id: 'chk_notch', label: `IC ${activeExperiment.ic_part_number} notch faces LEFT (Pin 1 bottom-left)`, confirmed: false },
                { id: 'chk_vcc', label: 'VCC pin wired to +5V supply rail', confirmed: false },
                { id: 'chk_gnd', label: 'GND pin wired to 0V GND rail', confirmed: false },
                { id: 'chk_inputs', label: 'Input switches wired to gate inputs', confirmed: false },
                { id: 'chk_output', label: 'Gate output wired to LED / Smart Probe', confirmed: false },
              ]
            ).map((chk) => (
              <button
                key={chk.id}
                onClick={() => {
                  if (!inspection) {
                    setInspection({
                      status: 'awaiting_confirmation',
                      image_filename: 'manual-checklist-only',
                      image_size_bytes: 0,
                      expected_ic_part: activeExperiment.ic_part_number,
                      detected_ic_part: null,
                      orientation_status: orientationChoice,
                      confidence: 0,
                      notice: 'Manual confirmation started without uploaded image.',
                      required_manual_checks: [
                        { id: 'chk_notch', label: `IC ${activeExperiment.ic_part_number} notch faces LEFT (Pin 1 bottom-left)`, confirmed: chk.id === 'chk_notch' },
                        { id: 'chk_vcc', label: 'VCC pin wired to +5V supply rail', confirmed: chk.id === 'chk_vcc' },
                        { id: 'chk_gnd', label: 'GND pin wired to 0V GND rail', confirmed: chk.id === 'chk_gnd' },
                        { id: 'chk_inputs', label: 'Input switches wired to gate inputs', confirmed: chk.id === 'chk_inputs' },
                        { id: 'chk_output', label: 'Gate output wired to LED / Smart Probe', confirmed: chk.id === 'chk_output' },
                      ],
                    });
                  } else {
                    toggleManualCheck(chk.id);
                  }
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-[6px] border text-left text-[13px] transition-colors ${
                  chk.confirmed
                    ? 'border-[#3ad389]/50 text-white'
                    : 'border-[#292d30] text-[#a1a4a5] hover:border-[#6e727a]'
                }`}
              >
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${chk.confirmed ? 'text-[#3ad389]' : 'text-[#464a4d]'}`} />
                <span>{chk.label}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Smart Probe & Digital Twin */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <Activity className="w-4 h-4 text-[#f0f0f0]" />
              <h2 className="text-[16px] font-medium text-white">RP2040 Smart Digital Probe &amp; Digital Twin</h2>
              <Badge tone="amber">demo_mode</Badge>
            </div>
            <p className="font-mono text-[12px] text-[#6e727a] mt-1">
              Protected 5V-to-3.3V divider + BAT54S clamp input stage · protocol v1.0
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSimInputA((v) => (v === 1 ? 0 : 1))}
              className="px-3 py-1.5 rounded-[6px] border border-[#292d30] font-mono text-[12px] text-[#f0f0f0]"
            >
              SW_A={simInputA}
            </button>
            <button
              onClick={() => setSimInputB((v) => (v === 1 ? 0 : 1))}
              className="px-3 py-1.5 rounded-[6px] border border-[#292d30] font-mono text-[12px] text-[#f0f0f0]"
            >
              SW_B={simInputB}
            </button>
            <Button size="sm" variant="secondary" onClick={loadDemoProbePacket}>
              Sample Demo Packet
            </Button>
            <Button size="sm" variant="danger" onClick={injectDemoFloatingFault}>
              Simulate Float Fault
            </Button>
          </div>
        </div>

        {twinComparison.length === 0 ? (
          <div className="p-8 rounded-[16px] border border-[#292d30] text-center text-[13px] text-[#a1a4a5]">
            <Cpu className="w-5 h-5 text-[#9281f7] mx-auto mb-2" />
            No live Smart Probe telemetry received. Run <span className="font-mono text-[#9281f7]">device_bridge.py</span> or click{' '}
            <strong className="text-white">Sample Demo Packet</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[16px] border border-[#292d30]">
            <table className="w-full text-[12px] font-mono text-left">
              <thead className="bg-[#000000] text-[#a1a4a5] border-b border-[#292d30]">
                <tr>
                  <th className="px-3 py-2">CH</th>
                  <th className="px-3 py-2">Node</th>
                  <th className="px-3 py-2">Simulated</th>
                  <th className="px-3 py-2">Measured (Demo)</th>
                  <th className="px-3 py-2">Voltage</th>
                  <th className="px-3 py-2">Twin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292d30] bg-[#000000]">
                {twinComparison.map((row) => (
                  <tr key={row.channel}>
                    <td className="px-3 py-2 text-[#a1a4a5]">CH{row.channel}</td>
                    <td className="px-3 py-2 text-[#9281f7]">{row.target_node}</td>
                    <td className="px-3 py-2 text-[#f0f0f0]">{row.expected}</td>
                    <td className="px-3 py-2 text-[#f0f0f0]">{row.logic_state}</td>
                    <td className="px-3 py-2 text-[#a1a4a5]">{row.voltage_v.toFixed(2)}V</td>
                    <td className="px-3 py-2">
                      {row.matches === true ? (
                        <StatusDot color="green" label="match" />
                      ) : row.matches === false ? (
                        <StatusDot color="red" label="mismatch" />
                      ) : (
                        <StatusDot color="violet" label="unmapped" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* AI Diagnostic Panel */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-medium text-white">AI LiveLab Diagnostic ({debugReport.ic_variant})</h2>
          <span className="font-mono text-[12px] text-[#9281f7]">11-stage pipeline</span>
        </div>
        <p className="text-[13px] text-[#a1a4a5] leading-relaxed">{debugReport.explanation}</p>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="p-4 rounded-[16px] border border-[#292d30] space-y-2">
            <StatusDot color="red" label={`Confirmed (${debugReport.confirmed_problems.length})`} />
            {debugReport.confirmed_problems.length === 0 ? (
              <div className="text-[12px] text-[#6e727a]">None confirmed.</div>
            ) : (
              debugReport.confirmed_problems.map((f, i) => (
                <div key={i} className="text-[12px] border-t border-[#292d30] pt-2">
                  <div className="font-medium text-white">{f.title}</div>
                  <div className="text-[#a1a4a5] mt-0.5">{f.evidence}</div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 rounded-[16px] border border-[#292d30] space-y-2">
            <StatusDot color="amber" label={`Likely (${debugReport.likely_problems.length})`} />
            {debugReport.likely_problems.length === 0 ? (
              <div className="text-[12px] text-[#6e727a]">None detected.</div>
            ) : (
              debugReport.likely_problems.map((f, i) => (
                <div key={i} className="text-[12px] border-t border-[#292d30] pt-2">
                  <div className="font-medium text-white">{f.title}</div>
                  <div className="text-[#a1a4a5] mt-0.5">{f.evidence}</div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 rounded-[16px] border border-[#292d30] space-y-2">
            <StatusDot color="violet" label={`Unverified (${debugReport.unverified_possibilities.length})`} />
            {debugReport.unverified_possibilities.map((f, i) => (
              <div key={i} className="text-[12px] border-t border-[#292d30] pt-2">
                <div className="font-medium text-white">{f.title}</div>
                <div className="text-[#a1a4a5] mt-0.5">{f.evidence}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

