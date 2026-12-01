import React, { useMemo, useState } from 'react';
import { Cpu, MessageSquareCode, Send } from 'lucide-react';
import { Button, Card, StatusDot } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { IC_LIBRARY } from '../data/icLibrary';
import { runLocalDebugger } from '../lib/simulator';

export const AIAssistantPage: React.FC = () => {
  const { circuit, activeExperiment, learningMode } = useApp();
  const [question, setQuestion] = useState('Why might my 7408 output LED stay OFF even when both switches are ON?');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);

  const primaryIc = circuit.ic_placements[0]?.part_number || activeExperiment.ic_part_number;
  const icSpec = IC_LIBRARY[primaryIc] || IC_LIBRARY['7408'];

  const report = useMemo(
    () =>
      runLocalDebugger({
        circuit,
        icPart: primaryIc,
        mode: learningMode,
        orientationStatus: circuit.ic_placements[0]?.orientation === 'flipped_180' ? 'reversed' : 'confirmed_normal',
        unconfirmedCount: 0,
        probeReadings: [],
        question,
      }),
    [circuit, primaryIc, learningMode, question]
  );

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const reply = runLocalDebugger({
      circuit,
      icPart: primaryIc,
      mode: learningMode,
      orientationStatus: 'unverified',
      unconfirmedCount: 1,
      question,
    });
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: question },
      {
        role: 'assistant',
        text: `${reply.explanation} (Confirmed: ${reply.confirmed_problems.length}, Likely: ${reply.likely_problems.length}, Unverified: ${reply.unverified_possibilities.length})`,
      },
    ]);
    setQuestion('');
  };

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-[#292d30]">
        <div className="font-mono text-[12px] text-[#9281f7]">
          {learningMode === 'junior' ? 'tutor.junior' : 'debugger.engineering'} · {icSpec.variant}
        </div>
        <h1 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
          CircuitMind AI Debugging Assistant
        </h1>
        <p className="text-[14px] text-[#a1a4a5] mt-1.5">
          Evaluates <span className="font-mono text-[#9281f7]">{circuit.name}</span> with strict evidence separation.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#f0f0f0]" />
                <h2 className="text-[16px] font-medium text-white">Live Circuit Evidence Assessment</h2>
              </div>
              <StatusDot
                color={report.simulation_valid && report.power_ok ? 'green' : 'red'}
                label={report.simulation_valid && report.power_ok ? 'netlist: ok' : 'fault_detected'}
              />
            </div>

            <p className="text-[14px] text-[#a1a4a5] leading-relaxed">{report.explanation}</p>

            <div className="space-y-3">
              <div className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30]">
                <StatusDot color="red" label={`Confirmed Problems (${report.confirmed_problems.length})`} />
                {report.confirmed_problems.length === 0 ? (
                  <div className="text-[13px] text-[#6e727a] mt-2">
                    No confirmed electrical errors in the active virtual circuit.
                  </div>
                ) : (
                  report.confirmed_problems.map((p, i) => (
                    <div key={i} className="text-[13px] mt-3 border-t border-[#292d30] pt-3">
                      <div className="font-medium text-white">{p.title}</div>
                      <div className="text-[#a1a4a5] mt-0.5">{p.evidence}</div>
                      <div className="font-mono text-[12px] text-[#9281f7] mt-1">Fix: {p.action}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30]">
                <StatusDot color="amber" label={`Likely Problems (${report.likely_problems.length})`} />
                {report.likely_problems.length === 0 ? (
                  <div className="text-[13px] text-[#6e727a] mt-2">
                    No floating inputs or likely wiring faults detected.
                  </div>
                ) : (
                  report.likely_problems.map((p, i) => (
                    <div key={i} className="text-[13px] mt-3 border-t border-[#292d30] pt-3">
                      <div className="font-medium text-white">{p.title}</div>
                      <div className="text-[#a1a4a5] mt-0.5">{p.evidence}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30]">
                <StatusDot color="violet" label={`Unverified Possibilities (${report.unverified_possibilities.length})`} />
                {report.unverified_possibilities.map((p, i) => (
                  <div key={i} className="text-[13px] mt-3 border-t border-[#292d30] pt-3">
                    <div className="font-medium text-white">{p.title}</div>
                    <div className="text-[#a1a4a5] mt-0.5">{p.evidence}</div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <Card className="p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquareCode className="w-4 h-4 text-[#f0f0f0]" />
              <h2 className="text-[15px] font-medium text-white">Debugging Console</h2>
            </div>

            <div className="p-3 rounded-[6px] bg-[#000000] border border-[#292d30] font-mono text-[12px] text-[#a1a4a5]">
              ic: <span className="text-[#9281f7]">{icSpec.variant}</span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {messages.length === 0 && (
                <div className="text-[13px] text-[#6e727a] py-4">
                  Ask about pin wiring, floating TTL inputs, or probe measurements.
                </div>
              )}
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-[16px] border text-[13px] leading-relaxed ${
                    m.role === 'user'
                      ? 'border-[#3b9eff]/40 text-white ml-4'
                      : 'border-[#292d30] text-[#a1a4a5] mr-4'
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAsk} className="flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about your circuit..."
              className="flex-1 px-3 py-2 rounded-[6px] bg-[#000000] border border-[#292d30] text-[13px] text-white focus:outline-none focus:border-white"
            />
            <Button type="submit" size="sm">
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

