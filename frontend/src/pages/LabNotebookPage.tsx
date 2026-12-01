import React from 'react';
import { BookMarked, Camera, Cpu, FileText } from 'lucide-react';
import { Badge, Button, Card, EmptyState, StatusDot } from '../components/ui/Primitives';
import { useApp } from '../context/AppContext';

export const LabNotebookPage: React.FC = () => {
  const { notebookEntries, setScreen } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#292d30]">
        <div>
          <div className="font-mono text-[12px] text-[#9281f7]">notebook.history</div>
          <h1 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
            Digital Lab Notebook
          </h1>
          <p className="text-[14px] text-[#a1a4a5] mt-1.5">
            Versioned circuit designs, uploaded photos, probe logs, debugging notes, and truth tables.
          </p>
        </div>
        <Button size="sm" onClick={() => setScreen('reports')}>
          <FileText className="w-3.5 h-3.5" /> Open Report Generator
        </Button>
      </div>

      {notebookEntries.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="w-5 h-5" />}
          title="No Lab Notebook Entries Yet"
          description="Save a session from Physical LiveLab to preserve your circuit snapshots and probe measurements."
          action={<Button onClick={() => setScreen('physical-livelab')}>Go to Physical LiveLab</Button>}
        />
      ) : (
        <div className="space-y-4">
          {notebookEntries.map((entry) => (
            <Card key={entry.id} className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-3">
                    <Badge tone="violet">IC {entry.ic_part}</Badge>
                    <StatusDot
                      color={entry.mode === 'demo_mode' ? 'amber' : 'green'}
                      label={entry.mode === 'demo_mode' ? 'demo_mode' : 'live_hardware'}
                    />
                  </div>
                  <h2 className="text-[17px] font-medium text-white mt-2.5">{entry.experiment_title}</h2>
                </div>
                <span className="font-mono text-[12px] text-[#6e727a]">{entry.created_at}</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-[13px]">
                <div className="p-3.5 rounded-[16px] border border-[#292d30]">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#9281f7] mb-1">
                    <Cpu className="w-3.5 h-3.5" /> circuit_design
                  </div>
                  <div className="text-[#f0f0f0]">{entry.circuit_name}</div>
                </div>
                <div className="p-3.5 rounded-[16px] border border-[#292d30]">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#a1a4a5] mb-1">
                    <Camera className="w-3.5 h-3.5" /> board_photograph
                  </div>
                  <div className="text-[#f0f0f0]">{entry.photo_filename || 'No photo attached'}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-[16px] border border-[#292d30] text-[13px] text-[#a1a4a5]">
                <span className="text-white font-medium">Debugging Summary:</span> {entry.debug_summary}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

