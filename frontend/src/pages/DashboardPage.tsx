import React from 'react';
import {
  Activity,
  BookOpen,
  ChevronRight,
  Cpu,
  MessageSquareCode,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EXPERIMENTS } from '../data/experiments';
import { Badge, Button, Card, StatusDot } from '../components/ui/Primitives';

export const DashboardPage: React.FC = () => {
  const {
    user,
    learningMode,
    setScreen,
    savedCircuits,
    setCircuit,
    loadExperimentIntoLab,
    notebookEntries,
  } = useApp();

  const recommended = EXPERIMENTS.filter(
    (e) => e.target_mode === 'both' || e.target_mode === learningMode
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#292d30]">
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <StatusDot
              color={learningMode === 'junior' ? 'amber' : 'violet'}
              label={learningMode === 'junior' ? 'mode: junior' : 'mode: engineering'}
            />
            <StatusDot color="amber" label="probe: demo_mode" />
          </div>
          <h1 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
            Welcome back, {user?.full_name || 'Student'}
          </h1>
          <p className="text-[14px] text-[#a1a4a5] mt-1.5">
            {learningMode === 'junior'
              ? 'Guided logic gates, visual wiring instructions, and friendly AI tutor explanations.'
              : 'Verified 74xx IC datasheets, deterministic breadboard simulation, and Physical LiveLab diagnostics.'}
          </p>
        </div>

        <Button onClick={() => loadExperimentIntoLab(EXPERIMENTS[0])}>
          <Plus className="w-4 h-4" /> Create New Circuit
        </Button>
      </div>

      {/* Primary Actions */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'Create New Circuit',
            code: 'ai.synthesize()',
            desc: 'Generate validated breadboard netlists from natural language',
            icon: Sparkles,
            onClick: () => setScreen('ai-generator'),
          },
          {
            title: 'Open Virtual Lab',
            code: 'sim.breadboard()',
            desc: 'Interactive 830-tie breadboard and binary truth tables',
            icon: Cpu,
            onClick: () => setScreen('virtual-lab'),
          },
          {
            title: 'Open Physical LiveLab',
            code: 'livelab.twin()',
            desc: 'Trainer-kit photo inspection and RP2040 probe telemetry',
            icon: Activity,
            onClick: () => setScreen('physical-livelab'),
          },
          {
            title: 'Ask CircuitMind AI',
            code: 'ai.diagnose()',
            desc: 'Evidence-tiered debugging assistant (Confirmed / Likely)',
            icon: MessageSquareCode,
            onClick: () => setScreen('ai-assistant'),
          },
        ].map((action) => (
          <button
            key={action.title}
            onClick={action.onClick}
            className="text-left p-6 rounded-[16px] bg-[#000000] border border-[#292d30] hover:border-white transition-colors duration-150 group"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[12px] text-[#9281f7]">{action.code}</span>
              <action.icon className="w-4 h-4 text-[#a1a4a5] group-hover:text-white transition-colors" />
            </div>
            <div className="text-[16px] font-medium text-white mt-4 flex items-center justify-between">
              {action.title}
              <ChevronRight className="w-4 h-4 text-[#6e727a] group-hover:text-white transition-colors" />
            </div>
            <div className="text-[13px] text-[#a1a4a5] mt-1.5 leading-[1.5]">{action.desc}</div>
          </button>
        ))}
      </div>

      {/* Experiments & Progress */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[16px] font-medium text-white">Recommended Experiments</h2>
            <button
              onClick={() => setScreen('experiments')}
              className="inline-flex items-center gap-1 text-[13px] text-[#abafb4] hover:text-white"
            >
              View library <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {recommended.slice(0, 4).map((exp) => (
              <div
                key={exp.id}
                className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <Badge tone="violet">IC {exp.ic_part_number}</Badge>
                    <span className="font-mono text-[11px] text-[#6e727a]">{exp.category}</span>
                  </div>
                  <div className="text-[15px] font-medium text-white mt-2">{exp.title}</div>
                  <p className="text-[13px] text-[#a1a4a5] mt-1 line-clamp-1">
                    {learningMode === 'junior' ? exp.junior_notes : exp.engineering_notes}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => loadExperimentIntoLab(exp)}>
                    Virtual Lab
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      loadExperimentIntoLab(exp);
                      setScreen('physical-livelab');
                    }}
                  >
                    LiveLab
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-[16px] font-medium text-white">Experiment Progress</h2>
            <div className="mt-5 space-y-4">
              {[
                { label: '7408 AND Gate Verification', pct: 100 },
                { label: 'Half Adder (7486 + 7408)', pct: 65 },
                { label: '74138 3-to-8 Decoder', pct: 20 },
              ].map((p) => (
                <div key={p.label}>
                  <div className="flex justify-between text-[13px] mb-1.5">
                    <span className="text-[#f0f0f0]">{p.label}</span>
                    <span className="font-mono text-[#9281f7]">{p.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#000000] border border-[#292d30] overflow-hidden">
                    <div className="h-full bg-[#9281f7]" style={{ width: `${p.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[16px] font-medium text-white">Recent Notebook Logs</h2>
              <BookOpen className="w-4 h-4 text-[#a1a4a5]" />
            </div>
            <div className="space-y-2.5">
              {notebookEntries.slice(0, 3).map((nb) => (
                <button
                  key={nb.id}
                  onClick={() => setScreen('notebook')}
                  className="w-full text-left p-3.5 rounded-[16px] bg-[#000000] border border-[#292d30] hover:border-[#6e727a] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-white truncate">{nb.circuit_name}</span>
                    <StatusDot color="green" label="logged" />
                  </div>
                  <div className="font-mono text-[11px] text-[#6e727a] mt-1">
                    {nb.created_at} · {nb.mode}
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Saved Circuits */}
      <Card className="p-6">
        <h2 className="text-[16px] font-medium text-white mb-4">Saved Circuits &amp; Recent Projects</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedCircuits.map((sc) => (
            <div
              key={sc.id}
              className="p-5 rounded-[16px] bg-[#000000] border border-[#292d30] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone={sc.source === 'ai_generated' ? 'violet' : 'neutral'}>{sc.source}</Badge>
                  <span className="font-mono text-[11px] text-[#6e727a]">v{sc.version}</span>
                </div>
                <div className="text-[15px] font-medium text-white mt-3">{sc.name}</div>
                <div className="font-mono text-[12px] text-[#a1a4a5] mt-1">
                  {sc.graph.ic_placements.length} IC · {sc.graph.wires.length} wires · {sc.updated_at}
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCircuit(JSON.parse(JSON.stringify(sc.graph)), true);
                  setScreen('virtual-lab');
                }}
              >
                Open in Virtual Lab
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

