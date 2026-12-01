import React, { useState } from 'react';
import { Activity, BookOpen, Cpu } from 'lucide-react';
import { Badge, Button, Card } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';
import { EXPERIMENTS } from '../data/experiments';
import { IC_LIBRARY } from '../data/icLibrary';

export const ExperimentLibraryPage: React.FC = () => {
  const { learningMode, loadExperimentIntoLab, setActiveExperiment, setScreen } = useApp();
  const [selectedSlug, setSelectedSlug] = useState(EXPERIMENTS[0].slug);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const categories = ['All', 'Basic logic gates', 'Combinational circuits', 'Digital IC experiments'];
  const filtered = EXPERIMENTS.filter(
    (e) => categoryFilter === 'All' || e.category === categoryFilter
  );
  const selected = EXPERIMENTS.find((e) => e.slug === selectedSlug) || EXPERIMENTS[0];
  const icSpec = IC_LIBRARY[selected.ic_part_number];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#292d30]">
        <div>
          <div className="font-mono text-[12px] text-[#9281f7]">curriculum.experiments</div>
          <h1 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
            Electronics Experiment Library
          </h1>
          <p className="text-[14px] text-[#a1a4a5] mt-1.5">
            Verified pinouts, procedures, expected truth tables, and launchable virtual &amp; physical starters.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-[6px] text-[12px] font-medium border transition-colors ${
                categoryFilter === cat
                  ? 'border-[#3b9eff] text-[#70b8ff]'
                  : 'border-[#292d30] text-[#a1a4a5] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {filtered.map((exp) => (
            <button
              key={exp.id}
              onClick={() => setSelectedSlug(exp.slug)}
              className={`w-full text-left p-5 rounded-[16px] bg-[#000000] border transition-colors ${
                selected.slug === exp.slug
                  ? 'border-white'
                  : 'border-[#292d30] hover:border-[#6e727a]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="violet">IC {exp.ic_part_number}</Badge>
                <span className="font-mono text-[11px] text-[#a1a4a5]">{exp.difficulty}</span>
              </div>
              <div className="text-[15px] font-medium mt-3 text-white">{exp.title}</div>
              <div className="text-[12px] text-[#6e727a] mt-1">{exp.category}</div>
            </button>
          ))}
        </div>

        <Card className="lg:col-span-7 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#292d30]">
            <div>
              <div className="flex items-center gap-2 font-mono text-[12px] text-[#9281f7]">
                <BookOpen className="w-3.5 h-3.5" /> {selected.category}
              </div>
              <h2 className="text-[20px] font-medium text-white mt-1.5">{selected.title}</h2>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => loadExperimentIntoLab(selected)}>
                <Cpu className="w-3.5 h-3.5" /> Virtual Lab
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setActiveExperiment(selected);
                  setScreen('physical-livelab');
                }}
              >
                <Activity className="w-3.5 h-3.5" /> LiveLab
              </Button>
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30]">
            <div className="font-mono text-[11px] text-[#6e727a] uppercase">Aim</div>
            <p className="text-[13px] text-[#f0f0f0] mt-1 leading-relaxed">{selected.aim}</p>
          </div>

          <div className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30]">
            <div className="font-mono text-[11px] text-[#9281f7] uppercase">
              {learningMode === 'junior' ? 'Junior Guide' : 'Engineering Notes'}
            </div>
            <p className="text-[13px] text-[#f0f0f0] mt-1 leading-relaxed">
              {learningMode === 'junior' ? selected.junior_notes : selected.engineering_notes}
            </p>
          </div>

          <div>
            <div className="font-mono text-[11px] text-[#6e727a] uppercase mb-2">Required Components</div>
            <div className="flex flex-wrap gap-1.5">
              {selected.components.map((c) => (
                <Badge key={c} tone="neutral">{c}</Badge>
              ))}
            </div>
          </div>

          {icSpec && (
            <div>
              <div className="font-mono text-[11px] text-[#6e727a] uppercase mb-2">
                Pin Configuration — {icSpec.variant} ({icSpec.package})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] font-mono">
                {icSpec.pins.map((p) => (
                  <div
                    key={p.pin}
                    className="px-2.5 py-1.5 rounded-[6px] bg-[#000000] border border-[#292d30] flex justify-between"
                  >
                    <span className="text-[#6e727a]">P{p.pin}</span>
                    <span
                      className={
                        p.role === 'vcc' ? 'text-[#ff9592]' : p.role === 'gnd' ? 'text-[#a1a4a5]' : 'text-[#9281f7]'
                      }
                    >
                      {p.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="font-mono text-[11px] text-[#6e727a] uppercase mb-2">Procedure</div>
            <ol className="list-decimal list-inside space-y-1.5 text-[13px] text-[#a1a4a5]">
              {selected.procedure.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div>
            <div className="font-mono text-[11px] text-[#6e727a] uppercase mb-2">Expected Truth Table</div>
            <div className="overflow-x-auto rounded-[16px] border border-[#292d30]">
              <table className="w-full text-[12px] font-mono text-left">
                <thead className="bg-[#000000] text-[#a1a4a5] border-b border-[#292d30]">
                  <tr>
                    {Object.keys(selected.expected_truth_table[0] || {}).map((k) => (
                      <th key={k} className="px-3 py-2">{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292d30] bg-[#000000]">
                  {selected.expected_truth_table.map((row, idx) => (
                    <tr key={idx}>
                      {Object.values(row).map((val, j) => (
                        <td key={j} className="px-3 py-1.5 text-[#f0f0f0]">{String(val)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

