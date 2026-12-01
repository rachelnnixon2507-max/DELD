import React, { useState } from 'react';
import {
  Activity,
  BookMarked,
  BookOpen,
  Cpu,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareCode,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types/circuit';
import { StatusDot } from './ui/Primitives';

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ai-generator', label: 'AI Circuit Generator', icon: Sparkles },
  { id: 'virtual-lab', label: 'Virtual Electronics Lab', icon: Cpu },
  { id: 'physical-livelab', label: 'Physical LiveLab', icon: Activity },
  { id: 'ai-assistant', label: 'AI Debug Assistant', icon: MessageSquareCode },
  { id: 'experiments', label: 'Experiment Library', icon: BookOpen },
  { id: 'notebook', label: 'Digital Lab Notebook', icon: BookMarked },
  { id: 'reports', label: 'Lab Report Generator', icon: FileText },
];

export const Navigation: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { screen, setScreen, learningMode, setLearningMode, user, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (id: ScreenId) => {
    setScreen(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#f0f0f0] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#000000] border-r border-[#292d30] z-30">
        <div className="px-5 py-4 border-b border-[#292d30] flex items-center justify-between">
          <button onClick={() => go('landing')} className="flex items-center gap-2.5 text-left group">
            <div className="w-8 h-8 rounded-[10px] iris-icon-box flex items-center justify-center">
              <Cpu className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-medium tracking-tight text-white group-hover:text-[#baa7ff] transition-colors duration-150">
                CircuitMind AI
              </div>
              <div className="text-[11px] font-mono text-[#9281f7]">livelab.local</div>
            </div>
          </button>
        </div>

        {/* Learning Mode Switcher */}
        <div className="p-4 border-b border-[#292d30]">
          <div className="text-[11px] font-mono text-[#6e727a] uppercase tracking-wider mb-2">
            Learning Mode
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-[6px] bg-[#000000] border border-[#292d30]">
            <button
              onClick={() => setLearningMode('junior')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[6px] text-[12px] font-medium transition-colors duration-150 ${
                learningMode === 'junior'
                  ? 'bg-[#3b9eff]/15 text-[#70b8ff] border border-[#3b9eff]/40'
                  : 'text-[#a1a4a5] hover:text-white border border-transparent'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Junior
            </button>
            <button
              onClick={() => setLearningMode('engineering')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[6px] text-[12px] font-medium transition-colors duration-150 ${
                learningMode === 'engineering'
                  ? 'bg-[#3b9eff]/15 text-[#70b8ff] border border-[#3b9eff]/40'
                  : 'text-[#a1a4a5] hover:text-white border border-transparent'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Engg
            </button>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-[6px] text-[13px] transition-colors duration-150 ${
                  active
                    ? 'bg-[#0b0e14] text-white border border-[#292d30]'
                    : 'text-[#a1a4a5] hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#3b9eff]' : 'text-[#6e727a]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#292d30] space-y-3">
          <div className="p-3 rounded-[16px] bg-[#000000] border border-[#292d30]">
            <StatusDot color="amber" label="probe: demo_mode" />
            <div className="text-[11px] font-mono text-[#6e727a] mt-1">USB hardware offline</div>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => go('auth')}
                className="flex items-center gap-2.5 text-left min-w-0 hover:opacity-85"
              >
                <div className="w-8 h-8 rounded-full bg-[#000000] border border-[#292d30] flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5 text-[#f0f0f0]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-white truncate">{user.full_name}</div>
                  <div className="text-[11px] font-mono text-[#9281f7] truncate">{user.email}</div>
                </div>
              </button>
              <button
                onClick={logout}
                title="Log out"
                className="p-1.5 rounded-[6px] text-[#a1a4a5] hover:text-white border border-transparent hover:border-[#292d30]"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => go('auth')}
              className="w-full py-2 text-[13px] font-medium rounded-[6px] border border-[#292d30] hover:border-white text-white transition-colors"
            >
              Sign in
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#000000]/95 backdrop-blur-[25px] border-b border-[#292d30] px-4 py-3 flex items-center justify-between">
        <button onClick={() => go('landing')} className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-[6px] iris-icon-box flex items-center justify-center">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <span className="font-medium text-sm text-white">CircuitMind AI</span>
        </button>
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] text-[#9281f7] border border-[#292d30] rounded-[6px] px-2 py-0.5">
            {learningMode}
          </span>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-[6px] border border-[#292d30] text-white"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 top-[57px] z-40 bg-[#000000]/95 backdrop-blur-[25px] p-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button
              onClick={() => setLearningMode('junior')}
              className={`py-2 rounded-[6px] text-xs font-medium border ${
                learningMode === 'junior' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
              }`}
            >
              Junior Mode
            </button>
            <button
              onClick={() => setLearningMode('engineering')}
              className={`py-2 rounded-[6px] text-xs font-medium border ${
                learningMode === 'engineering' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
              }`}
            >
              Engineering Mode
            </button>
          </div>
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => go(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-[6px] text-sm border ${
                    screen === item.id ? 'border-[#292d30] bg-[#0b0e14] text-white' : 'border-transparent text-[#a1a4a5]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 min-w-0 bg-[#000000]">
        <div className="max-w-[1280px] mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
};

