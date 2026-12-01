import React, { useState } from 'react';
import { ChevronRight, Cpu, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { simulateCircuit, synthesizeCircuitLocal } from '../lib/simulator';
import { CircuitGraph } from '../types/circuit';
import { Badge, Button, Card, StatusBanner, StatusDot } from '../components/ui/Primitives';

const PROMPT_EXAMPLES = [
  'Build an AND gate using IC 7408',
  'Create a 4:1 multiplexer',
  'Design a full adder using gates',
  'Create a 2-to-4 decoder',
  'Build a NAND gate using IC 7400',
];

export const AIGeneratorPage: React.FC = () => {
  const { learningMode, setCircuit, setScreen } = useApp();
  const [prompt, setPrompt] = useState('Build an AND gate using IC 7408');
  const [result, setResult] = useState(() => synthesizeCircuitLocal('Build an AND gate using IC 7408', learningMode));
  const [editableCircuit, setEditableCircuit] = useState<CircuitGraph>(result.circuit);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    const next = synthesizeCircuitLocal(prompt, learningMode);
    setResult(next);
    setEditableCircuit(JSON.parse(JSON.stringify(next.circuit)));
  };

  const liveSim = simulateCircuit(editableCircuit);

  const handleRemoveWire = (wireId: string) => {
    setEditableCircuit({
      ...editableCircuit,
      wires: editableCircuit.wires.filter((w) => w.id !== wireId),
    });
  };

  const handleOpenInLab = () => {
    setCircuit(JSON.parse(JSON.stringify(editableCircuit)), true);
    setScreen('virtual-lab');
  };

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-[#292d30]">
        <div className="font-mono text-[12px] text-[#9281f7]">ai.synthesize() · code_execution_blocked=true</div>
        <h1 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
          AI Circuit Generator
        </h1>
        <p className="text-[14px] text-[#a1a4a5] mt-1.5">
          Describe a digital circuit in natural language. Output is strictly schema-validated breadboard JSON.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleGenerate} className="space-y-3">
          <label className="font-mono text-[12px] text-[#a1a4a5] block">Natural-Language Circuit Prompt</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Design a full adder using gates"
              className="flex-1 px-3.5 py-2.5 rounded-[6px] bg-[#000000] border border-[#292d30] text-[14px] font-mono text-white focus:outline-none focus:border-white"
            />
            <Button type="submit">
              <Sparkles className="w-4 h-4" /> Generate &amp; Validate
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {PROMPT_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setPrompt(ex);
                  const next = synthesizeCircuitLocal(ex, learningMode);
                  setResult(next);
                  setEditableCircuit(JSON.parse(JSON.stringify(next.circuit)));
                }}
                className="font-mono text-[11px] px-2.5 py-1 rounded-[6px] bg-[#000000] border border-[#292d30] text-[#a1a4a5] hover:text-white hover:border-[#6e727a]"
              >
                {ex}
              </button>
            ))}
          </div>
        </form>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-medium text-white">Proposed Circuit Specification</h2>
            <StatusDot
              color={liveSim.valid ? 'green' : 'red'}
              label={liveSim.valid ? 'netlist: valid' : 'netlist: error'}
            />
          </div>

          <div className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30]">
            <div className="font-mono text-[13px] text-[#9281f7]">{editableCircuit.name}</div>
            <p className="text-[13px] text-[#a1a4a5] mt-1.5 leading-relaxed">{result.summary}</p>
          </div>

          <div>
            <div className="font-mono text-[11px] text-[#6e727a] uppercase mb-2">Identified Components</div>
            <div className="flex flex-wrap gap-1.5">
              {result.components.map((c) => (
                <Badge key={c} tone="neutral">
                  <Cpu className="w-3 h-3 text-[#9281f7]" /> {c}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[12px] text-[#a1a4a5]">
                Jumper Connections ({editableCircuit.wires.length})
              </span>
              <span className="font-mono text-[11px] text-[#6e727a]">Remove wire to test fault checks</span>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {editableCircuit.wires.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between px-3 py-2 rounded-[6px] bg-[#000000] border border-[#292d30] text-[12px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: w.color }} />
                    <span className="font-mono text-[#9281f7] truncate">
                      {w.from} → {w.to}
                    </span>
                    {w.label && <span className="text-[#a1a4a5] truncate">({w.label})</span>}
                  </div>
                  <button
                    onClick={() => handleRemoveWire(w.id)}
                    className="p-1 text-[#6e727a] hover:text-[#ff9592]"
                    title="Delete wire"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <Button className="w-full" onClick={handleOpenInLab}>
            Open in Virtual Electronics Lab <ChevronRight className="w-4 h-4" />
          </Button>
        </Card>

        <Card className="p-6 space-y-5">
          <h2 className="text-[16px] font-medium text-white">Deterministic Validation &amp; Truth Table</h2>

          {liveSim.valid ? (
            <StatusBanner
              tone="success"
              title="Electrical Rules Passed"
              message="VCC/GND supply pins verified, zero rail shorts, and all active gate inputs driven."
            />
          ) : (
            <div className="space-y-2">
              {liveSim.issues.map((issue, idx) => (
                <StatusBanner
                  key={idx}
                  tone={issue.severity === 'error' ? 'error' : 'warning'}
                  title={issue.code}
                  message={issue.message}
                />
              ))}
            </div>
          )}

          {result.truthTable.supported && result.truthTable.rows.length > 0 && (
            <div>
              <div className="font-mono text-[12px] text-[#a1a4a5] mb-2">Simulated Truth Table</div>
              <div className="overflow-x-auto rounded-[16px] border border-[#292d30]">
                <table className="w-full text-[12px] font-mono text-left">
                  <thead className="bg-[#000000] text-[#a1a4a5] border-b border-[#292d30]">
                    <tr>
                      {result.truthTable.input_columns.map((c) => (
                        <th key={c} className="px-3 py-2">{c}</th>
                      ))}
                      {result.truthTable.output_columns.map((c) => (
                        <th key={c} className="px-3 py-2 text-[#9281f7]">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292d30] bg-[#000000]">
                    {result.truthTable.rows.map((row, idx) => (
                      <tr key={idx}>
                        {result.truthTable.input_columns.map((c) => (
                          <td key={c} className="px-3 py-1.5 text-[#f0f0f0]">{row[c]}</td>
                        ))}
                        {result.truthTable.output_columns.map((c) => (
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
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

