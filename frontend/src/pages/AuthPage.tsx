import React, { useState } from 'react';
import { ArrowLeft, Cpu, GraduationCap, KeyRound, Mail, User, Wrench } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LearningMode } from '../types/circuit';
import { Button, Card, StatusBanner } from '../components/ui/Primitives';

export const AuthPage: React.FC = () => {
  const { setScreen, loginWithCredentials, loginDemo, user, learningMode, setLearningMode } = useApp();
  const [tab, setTab] = useState<'login' | 'signup' | 'recovery' | 'profile'>(user ? 'profile' : 'login');
  const [email, setEmail] = useState(user?.email || 'student@college.edu');
  const [fullName, setFullName] = useState(user?.full_name || 'Alex Rivera');
  const [password, setPassword] = useState('circuitmind123');
  const [mode, setMode] = useState<LearningMode>(learningMode);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'recovery') {
      setNotice(`If an account exists for ${email}, recovery instructions have been sent.`);
      return;
    }
    loginWithCredentials(email, fullName, mode);
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#f0f0f0] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <button
          onClick={() => setScreen(user ? 'dashboard' : 'landing')}
          className="inline-flex items-center gap-1.5 text-[13px] text-[#a1a4a5] hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>

        <Card className="p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-[10px] iris-icon-box flex items-center justify-center">
              <Cpu className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-[18px] font-medium text-white">CircuitMind AI</h1>
              <p className="text-[12px] font-mono text-[#9281f7]">auth.session</p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 rounded-[6px] bg-[#000000] border border-[#292d30] mb-6 text-[12px]">
            {(
              [
                ['login', 'Login'],
                ['signup', 'Sign Up'],
                ['recovery', 'Recover'],
                ['profile', 'Profile'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setNotice(null);
                }}
                className={`py-1.5 rounded-[6px] font-medium transition-colors ${
                  tab === id
                    ? 'bg-[#3b9eff]/15 text-[#70b8ff] border border-[#3b9eff]/40'
                    : 'text-[#a1a4a5] hover:text-white border border-transparent'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {notice && (
            <div className="mb-4">
              <StatusBanner tone="info" title="Password Recovery" message={notice} />
            </div>
          )}

          {tab === 'profile' && user ? (
            <div className="space-y-5">
              <div className="p-4 rounded-[16px] bg-[#000000] border border-[#292d30] space-y-2.5 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#a1a4a5]">Name</span>
                  <span className="font-medium text-white">{user.full_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a1a4a5]">Email</span>
                  <span className="font-mono text-[#9281f7]">{user.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a1a4a5]">Institution</span>
                  <span className="text-[#f0f0f0]">{user.institution}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a1a4a5]">Track</span>
                  <span className="text-[#f0f0f0]">{user.semester_or_grade}</span>
                </div>
              </div>

              <div>
                <label className="text-[12px] font-mono text-[#a1a4a5] block mb-2">Active Learning Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLearningMode('junior')}
                    className={`p-3 rounded-[16px] border text-left transition-colors ${
                      learningMode === 'junior'
                        ? 'border-[#3b9eff] text-white'
                        : 'border-[#292d30] text-[#a1a4a5]'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 text-[#ffca16] mb-1.5" />
                    <div className="text-[13px] font-medium text-white">CircuitMind Junior</div>
                    <div className="text-[11px] text-[#a1a4a5]">Guided beginner track</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLearningMode('engineering')}
                    className={`p-3 rounded-[16px] border text-left transition-colors ${
                      learningMode === 'engineering'
                        ? 'border-[#3b9eff] text-white'
                        : 'border-[#292d30] text-[#a1a4a5]'
                    }`}
                  >
                    <Wrench className="w-4 h-4 text-[#9281f7] mb-1.5" />
                    <div className="text-[13px] font-medium text-white">Engineering</div>
                    <div className="text-[11px] text-[#a1a4a5]">74xx datasheets &amp; LiveLab</div>
                  </button>
                </div>
              </div>

              <Button className="w-full" onClick={() => setScreen('dashboard')}>
                Return to Dashboard
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === 'signup' && (
                <div>
                  <label className="text-[12px] text-[#a1a4a5] block mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6e727a] absolute left-3 top-2.5" />
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-[6px] bg-[#000000] border border-[#292d30] text-[14px] text-white focus:outline-none focus:border-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-[12px] text-[#a1a4a5] block mb-1.5">Student Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6e727a] absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2 rounded-[6px] bg-[#000000] border border-[#292d30] text-[14px] font-mono text-[#9281f7] focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              {tab !== 'recovery' && (
                <div>
                  <label className="text-[12px] text-[#a1a4a5] block mb-1.5">Password</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#6e727a] absolute left-3 top-2.5" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-[6px] bg-[#000000] border border-[#292d30] text-[14px] text-white focus:outline-none focus:border-white"
                    />
                  </div>
                </div>
              )}

              {tab !== 'recovery' && (
                <div>
                  <label className="text-[12px] text-[#a1a4a5] block mb-1.5">Select Learning Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMode('junior')}
                      className={`py-2 px-3 rounded-[6px] border text-[12px] font-medium ${
                        mode === 'junior' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
                      }`}
                    >
                      CircuitMind Junior
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('engineering')}
                      className={`py-2 px-3 rounded-[6px] border text-[12px] font-medium ${
                        mode === 'engineering' ? 'border-[#3b9eff] text-[#70b8ff]' : 'border-[#292d30] text-[#a1a4a5]'
                      }`}
                    >
                      Engineering
                    </button>
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full">
                {tab === 'login' ? 'Sign in' : tab === 'signup' ? 'Create account' : 'Send recovery email'}
              </Button>

              <Button type="button" variant="secondary" className="w-full" onClick={() => loginDemo(mode)}>
                Continue with Demo Student Workspace
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};

