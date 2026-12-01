import React, { useMemo, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { Badge, Button, Card, StatusDot } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { generateTruthTable } from '../lib/simulator';

export const LabReportPage: React.FC = () => {
  const { user, activeExperiment, circuit, learningMode, notebookEntries, addLabReport } = useApp();
  const [conclusion, setConclusion] = useState(
    `Verified ${activeExperiment.title} using deterministic virtual simulation. Physical probe readings below are explicitly labeled with their hardware/demo provenance.`
  );

  const simulatedTT = useMemo(() => generateTruthTable(circuit), [circuit]);
  const latestReadings = notebookEntries[0]?.probe_readings || [];

  const handlePrint = () => {
    addLabReport({
      id: `rep-${Date.now()}`,
      title: `Lab Report: ${activeExperiment.title}`,
      student_name: user?.full_name || 'Student',
      learning_mode: learningMode,
      aim: activeExperiment.aim,
      components: activeExperiment.components,
      pin_connections: circuit.wires,
      simulated_truth_table: simulatedTT,
      measured_observations: latestReadings,
      conclusion,
      created_at: new Date().toISOString(),
    });
    window.print();
  };

  const handleDownloadJson = () => {
    const payload = {
      title: `Lab Report: ${activeExperiment.title}`,
      student: user?.full_name || 'Student',
      learning_mode: learningMode,
      aim: activeExperiment.aim,
      components: activeExperiment.components,
      pin_connections: circuit.wires,
      simulated_truth_table: { provenance: 'SIMULATED', ...simulatedTT },
      physically_measured_observations: { provenance: 'DEMO_MODE_OR_PROBE', rows: latestReadings },
      conclusion,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeExperiment.slug}-lab-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#292d30] print:hidden">
        <div>
          <div className="font-mono text-[12px] text-[#9281f7]">reports.export</div>
          <h1 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
            Lab Report Generator
          </h1>
          <p className="text-[14px] text-[#a1a4a5] mt-1.5">
            Separates deterministic Simulated outputs from Physically Measured / Demo Mode probe telemetry.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleDownloadJson}>
            <Download className="w-3.5 h-3.5" /> Export JSON
          </Button>
          <Button size="sm" onClick={handlePrint}>
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </Button>
        </div>
      </div>

      <Card className="p-8 space-y-6">
        <div className="border-b border-[#292d30] pb-4 flex flex-wrap justify-between gap-4">
          <div>
            <div className="font-mono text-[12px] text-[#9281f7] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> CircuitMind AI — Lab Report
            </div>
            <h2 className="text-[20px] font-medium text-white mt-1.5">{activeExperiment.title}</h2>
          </div>
          <div className="font-mono text-[12px] text-[#a1a4a5] text-right">
            <div>student: <span className="text-white">{user?.full_name || 'Student'}</span></div>
            <div>mode: <span className="text-[#9281f7]">{learningMode}</span></div>
          </div>
        </div>

        <div>
          <h3 className="font-mono text-[11px] uppercase text-[#6e727a] mb-1">1. Aim</h3>
          <p className="text-[14px] text-[#f0f0f0]">{activeExperiment.aim}</p>
        </div>

        <div>
          <h3 className="font-mono text-[11px] uppercase text-[#6e727a] mb-2">2. Components &amp; Apparatus</h3>
          <div className="flex flex-wrap gap-1.5">
            {activeExperiment.components.map((c) => (
              <Badge key={c} tone="neutral">{c}</Badge>
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-mono text-[11px] uppercase text-[#6e727a] mb-2">
            3. Pin Connections ({circuit.wires.length} Wires)
          </h3>
          <div className="grid sm:grid-cols-2 gap-1.5 text-[12px] font-mono">
            {circuit.wires.map((w) => (
              <div key={w.id} className="px-3 py-1.5 rounded-[6px] border border-[#292d30] text-[#9281f7]">
                {w.from} → {w.to} {w.label ? <span className="text-[#a1a4a5]">({w.label})</span> : ''}
              </div>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-mono text-[11px] uppercase text-[#6e727a]">4A. Simulated Truth Table</h3>
              <StatusDot color="violet" label="SIMULATED" />
            </div>
            <div className="overflow-x-auto rounded-[16px] border border-[#292d30]">
              <table className="w-full text-[12px] font-mono text-left">
                <thead className="bg-[#000000] text-[#a1a4a5] border-b border-[#292d30]">
                  <tr>
                    {simulatedTT.input_columns.map((c) => (
                      <th key={c} className="px-3 py-2">{c}</th>
                    ))}
                    {simulatedTT.output_columns.map((c) => (
                      <th key={c} className="px-3 py-2 text-[#9281f7]">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292d30] bg-[#000000]">
                  {simulatedTT.rows.map((r, i) => (
                    <tr key={i}>
                      {simulatedTT.input_columns.map((c) => (
                        <td key={c} className="px-3 py-1.5 text-[#f0f0f0]">{r[c]}</td>
                      ))}
                      {simulatedTT.output_columns.map((c) => (
                        <td key={c} className="px-3 py-1.5 text-[#3ad389]">{r[c]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-mono text-[11px] uppercase text-[#6e727a]">4B. Probe Observations</h3>
              <StatusDot color="amber" label="DEMO_MODE / MEASURED" />
            </div>
            <div className="overflow-x-auto rounded-[16px] border border-[#292d30]">
              <table className="w-full text-[12px] font-mono text-left">
                <thead className="bg-[#000000] text-[#a1a4a5] border-b border-[#292d30]">
                  <tr>
                    <th className="px-3 py-2">Node</th>
                    <th className="px-3 py-2">Voltage</th>
                    <th className="px-3 py-2">Logic</th>
                    <th className="px-3 py-2">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292d30] bg-[#000000]">
                  {latestReadings.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 text-[#9281f7]">{r.target_node}</td>
                      <td className="px-3 py-1.5 text-[#f0f0f0]">{r.voltage_v.toFixed(2)}V</td>
                      <td className="px-3 py-1.5 text-[#f0f0f0]">{r.logic_state}</td>
                      <td className="px-3 py-1.5 text-[#ffca16]">{r.is_demo_measurement ? 'Demo' : 'Probe'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-mono text-[11px] uppercase text-[#6e727a] mb-1.5">5. Conclusion</h3>
          <textarea
            rows={3}
            value={conclusion}
            onChange={(e) => setConclusion(e.target.value)}
            className="w-full p-3 rounded-[6px] bg-[#000000] border border-[#292d30] text-[13px] text-[#f0f0f0] focus:outline-none focus:border-white"
          />
        </div>
      </Card>
    </div>
  );
};

