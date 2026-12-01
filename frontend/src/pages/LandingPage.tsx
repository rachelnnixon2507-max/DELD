import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileText,
  GraduationCap,
  Layers,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IC_LIBRARY } from '../data/icLibrary';
import { EXPERIMENTS } from '../data/experiments';
import { synthesizeCircuitLocal } from '../lib/simulator';
import { Button, Card, StatusDot } from '../components/ui/Primitives';

const BlackVelvetCube: React.FC = () => (
  <div className="hero-cube-scene flex items-center justify-center py-8 lg:py-0">
    <div className="hero-cube" aria-hidden="true">
      <div className="hero-cube-face" style={{ transform: 'translateZ(90px)' }} />
      <div className="hero-cube-face" style={{ transform: 'rotateY(180deg) translateZ(90px)' }} />
      <div className="hero-cube-face" style={{ transform: 'rotateY(90deg) translateZ(90px)' }} />
      <div className="hero-cube-face" style={{ transform: 'rotateY(-90deg) translateZ(90px)' }} />
      <div className="hero-cube-face" style={{ transform: 'rotateX(90deg) translateZ(90px)' }} />
      <div className="hero-cube-face" style={{ transform: 'rotateX(-90deg) translateZ(90px)' }} />
    </div>
  </div>
);

export const LandingPage: React.FC = () => {
  const { setScreen, setLearningMode, setCircuit, loadExperimentIntoLab } = useApp();
  const [heroPrompt, setHeroPrompt] = useState('Build an AND gate using IC 7408');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleQuickPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroPrompt.trim()) return;
    const res = synthesizeCircuitLocal(heroPrompt, 'engineering');
    setCircuit(res.circuit, true);
    setScreen('ai-generator');
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#f0f0f0]">
      {/* 1. Navigation Bar (Transparent on Void Black, no bottom separator) */}
      <nav className="sticky top-0 z-40 bg-[#000000]/95 backdrop-blur-[25px]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <button onClick={() => setScreen('landing')} className="flex items-center gap-2.5 text-left">
            <span className="text-[16px] font-medium tracking-tight text-white">CircuitMind</span>
            <span className="font-mono text-[12px] text-[#9281f7]">LiveLab</span>
          </button>

          <div className="hidden md:flex items-center gap-7 text-[14px] text-[#f0f0f0]">
            <a href="#how-it-works" className="hover:text-white transition-colors duration-150">Workflow</a>
            <a href="#virtual-lab" className="hover:text-white transition-colors duration-150">Virtual Lab</a>
            <a href="#livelab" className="hover:text-white transition-colors duration-150">LiveLab</a>
            <a href="#components" className="hover:text-white transition-colors duration-150">74xx ICs</a>
            <a href="#faq" className="hover:text-white transition-colors duration-150">FAQ</a>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setScreen('auth')}
              className="text-[14px] text-[#f0f0f0] hover:text-white transition-colors duration-150"
            >
              Log in
            </button>
            <Button size="sm" onClick={() => setScreen('dashboard')}>
              Get started
            </Button>
          </div>
        </div>
      </nav>

      {/* 2. Hero Section + 3D Black Cube */}
      <section className="max-w-[1200px] mx-auto px-6 pt-16 pb-20">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-8">
            {/* Hero Announcement Pill */}
            <button
              onClick={() => setScreen('physical-livelab')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#292d30] hover:border-[#6e727a] px-3 py-1.5 text-[14px] text-[#f0f0f0] transition-colors duration-150 mb-8"
            >
              <span>Build Physically. See Digitally. Debug Intelligently.</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#9281f7]" />
            </button>

            <h1 className="font-domaine text-[52px] sm:text-[77px] lg:text-[96px] leading-[1.0] tracking-[-0.01em] text-white">
              Electronics, without boundaries.
            </h1>

            <p className="text-[16px] sm:text-[18px] text-[#a1a4a5] max-w-xl mt-6 leading-[1.6]">
              Design circuits with AI. Experiment with real ICs. Understand every connection.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Button size="lg" onClick={() => loadExperimentIntoLab(EXPERIMENTS[0])}>
                Start Building
              </Button>
              <button
                onClick={() => setScreen('physical-livelab')}
                className="inline-flex items-center gap-1 text-[16px] text-[#f0f0f0] hover:text-white transition-colors duration-150"
              >
                Explore LiveLab <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center">
            <BlackVelvetCube />
          </div>
        </div>

        {/* 3. AI Circuit Prompt + 4. Terminal Code Window Demonstration */}
        <div className="mt-16 grid lg:grid-cols-12 gap-6 items-stretch">
          <Card className="lg:col-span-5 p-8 flex flex-col justify-between">
            <div>
              <div className="font-mono text-[12px] text-[#9281f7]">ai.synthesize()</div>
              <h2 className="text-[24px] font-medium text-white mt-2 leading-[1.3]">
                Describe a circuit in plain language
              </h2>
              <p className="text-[14px] text-[#a1a4a5] mt-2 leading-[1.5]">
                Synthesizes validated breadboard netlists using verified 74xx datasheets—never arbitrary code.
              </p>
            </div>

            <form onSubmit={handleQuickPrompt} className="mt-6 space-y-3">
              <input
                value={heroPrompt}
                onChange={(e) => setHeroPrompt(e.target.value)}
                placeholder="Build an AND gate using IC 7408"
                className="w-full px-3.5 py-2.5 rounded-[6px] bg-[#000000] border border-[#292d30] text-[14px] font-mono text-white placeholder-[#6e727a] focus:outline-none focus:border-white"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Build an AND gate using IC 7408',
                  'Create a 4:1 multiplexer',
                  'Design a full adder',
                  'Create a 2-to-4 decoder',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setHeroPrompt(sample)}
                    className="px-2.5 py-1 rounded-[6px] border border-[#292d30] hover:border-[#6e727a] font-mono text-[11px] text-[#a1a4a5] hover:text-white transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>
              <Button type="submit" className="w-full">
                Synthesize &amp; Validate
              </Button>
            </form>
          </Card>

          {/* Code Block / Terminal Window */}
          <Card className="lg:col-span-7 p-6 font-mono text-[13px] leading-[1.6] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#292d30]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#292d30]" />
                  <span className="w-2 h-2 rounded-full bg-[#292d30]" />
                  <span className="w-2 h-2 rounded-full bg-[#292d30]" />
                  <span className="ml-2 text-[12px] text-[#3b9eff]">circuit_7408_twin.json</span>
                </div>
                <div className="flex items-center gap-4">
                  <StatusDot color="green" label="netlist: valid" />
                  <StatusDot color="amber" label="probe: demo_mode" />
                </div>
              </div>

              <pre className="overflow-x-auto text-[#f0f0f0]">
                <code>
                  <span className="text-[#6e727a]">{'{\n'}</span>
                  {'  '}
                  <span className="text-[#a1a4a5]">"experiment"</span>: <span className="text-[#9281f7]">"7408-and-gate"</span>,{'\n'}
                  {'  '}
                  <span className="text-[#a1a4a5]">"ic"</span>: <span className="text-[#9281f7]">"SN74LS08N"</span>,{'\n'}
                  {'  '}
                  <span className="text-[#a1a4a5]">"rails"</span>: {'{ '}
                  <span className="text-[#a1a4a5]">"vcc"</span>: <span className="text-[#9281f7]">"pin:14 -&gt; +5V"</span>,{' '}
                  <span className="text-[#a1a4a5]">"gnd"</span>: <span className="text-[#9281f7]">"pin:7 -&gt; GND"</span>
                  {' },\n'}
                  {'  '}
                  <span className="text-[#a1a4a5]">"probe_channel_2"</span>: {'{ '}
                  <span className="text-[#a1a4a5]">"target"</span>: <span className="text-[#9281f7]">"1Y (pin:3)"</span>,{' '}
                  <span className="text-[#a1a4a5]">"simulated"</span>: <span className="text-[#3ad389]">"HIGH"</span>
                  {' }\n'}
                  <span className="text-[#6e727a]">{'}'}</span>
                </code>
              </pre>
            </div>

            <div className="pt-4 mt-4 border-t border-[#292d30] flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <StatusDot color="green" label="Delivered · Truth Table 4/4 Verified" />
              <StatusDot color="violet" label="11-Stage Evidence Pipeline Ready" />
            </div>
          </Card>
        </div>
      </section>

      {/* 5. How CircuitMind Works */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-6 py-24 border-t border-[#292d30]">
        <div className="max-w-2xl mb-12">
          <div className="font-mono text-[12px] text-[#9281f7] mb-3">01 / WORKFLOW</div>
          <h2 className="font-favorit text-[36px] sm:text-[56px] leading-[1.1] tracking-[-0.05em] text-white">
            From natural language to physical silicon.
          </h2>
          <p className="text-[16px] text-[#a1a4a5] mt-4 leading-[1.6]">
            Connect virtual breadboard simulation directly to college IC trainer kits and protected RP2040 probe telemetry.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { step: '01', title: 'Describe or Load', desc: 'Synthesize from prompt or load a verified 74xx curriculum experiment.' },
            { step: '02', title: 'Simulate Virtually', desc: 'Wire the 830-tie breadboard, toggle inputs, and inspect pin-by-pin truth tables.' },
            { step: '03', title: 'Inspect Physically', desc: 'Upload board photos, confirm jumper seats, and stream Smart Probe voltages.' },
            { step: '04', title: 'Debug & Report', desc: 'Separate confirmed faults from unverified possibilities and export Lab Reports.' },
          ].map((item) => (
            <Card key={item.step} className="p-8">
              <div className="font-mono text-[12px] text-[#9281f7]">{item.step}</div>
              <h3 className="text-[18px] font-medium text-white mt-3">{item.title}</h3>
              <p className="text-[14px] text-[#a1a4a5] mt-2 leading-[1.5]">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 6 & 7. Virtual Lab + Physical LiveLab Introductions */}
      <section id="virtual-lab" className="max-w-[1200px] mx-auto px-6 py-24 border-t border-[#292d30]">
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-8 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-[16px] iris-icon-box flex items-center justify-center mb-6">
                <Cpu className="w-5 h-5 text-white" />
              </div>
              <div className="font-mono text-[12px] text-[#9281f7]">virtual_lab.ts</div>
              <h3 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
                Deterministic breadboard netlist
              </h3>
              <p className="text-[15px] text-[#a1a4a5] mt-3 leading-[1.6]">
                Models every 5-hole terminal strip, center DIP ravine, and +5V/GND bus rail—catching missing supply pins, reversed ICs, and floating inputs.
              </p>
              <div className="mt-6 space-y-2.5">
                <StatusDot color="green" label="Pin 14 VCC / Pin 7 GND validation" />
                <div><StatusDot color="blue" label="Automated binary truth-table sweep" /></div>
                <div><StatusDot color="violet" label="8 verified SN74LSxxN IC models" /></div>
              </div>
            </div>
            <div className="mt-8">
              <Button onClick={() => setScreen('virtual-lab')}>Launch Virtual Lab</Button>
            </div>
          </Card>

          <Card id="livelab" className="p-8 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-[16px] iris-icon-box flex items-center justify-center mb-6">
                <Camera className="w-5 h-5 text-white" />
              </div>
              <div className="font-mono text-[12px] text-[#9281f7]">livelab.twin</div>
              <h3 className="font-favorit text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.04em] text-white mt-2">
                Real IC trainer-kit verification
              </h3>
              <p className="text-[15px] text-[#a1a4a5] mt-3 leading-[1.6]">
                Upload physical trainer-kit photos, confirm hidden wire seating manually, and compare simulated expectations against protected RP2040 probe readings.
              </p>
              <div className="mt-6 space-y-2.5">
                <StatusDot color="amber" label="Explicit Demo Mode when probe offline" />
                <div><StatusDot color="green" label="BAT54S + 10kΩ protected 5V input stage" /></div>
                <div><StatusDot color="red" label="Physical-to-Digital Twin mismatch alerts" /></div>
              </div>
            </div>
            <div className="mt-8">
              <Button onClick={() => setScreen('physical-livelab')}>Explore LiveLab</Button>
            </div>
          </Card>
        </div>
      </section>

      {/* 8. AI Debugging Demonstration */}
      <section className="max-w-[1200px] mx-auto px-6 py-24 border-t border-[#292d30]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="font-mono text-[12px] text-[#9281f7] mb-3">02 / DIAGNOSTICS</div>
            <h2 className="font-favorit text-[36px] sm:text-[56px] leading-[1.1] tracking-[-0.05em] text-white">
              Evidence-tiered debugging.
            </h2>
          </div>
          <Button variant="secondary" onClick={() => setScreen('ai-assistant')}>
            Open AI Debugger
          </Button>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Card className="p-8">
            <StatusDot color="red" label="confirmed_problem" />
            <h3 className="text-[18px] font-medium text-white mt-4">Missing +5V on Pin 14</h3>
            <p className="text-[14px] text-[#a1a4a5] mt-2 leading-[1.5]">
              Proven by deterministic netlist analysis: VCC pin is isolated from the +5V supply rail.
            </p>
          </Card>
          <Card className="p-8">
            <StatusDot color="amber" label="likely_problem" />
            <h3 className="text-[18px] font-medium text-white mt-4">Floating Gate Input</h3>
            <p className="text-[14px] text-[#a1a4a5] mt-2 leading-[1.5]">
              Probe channel measured 1.42V inside the indeterminate 0.8V–2.0V TTL threshold band.
            </p>
          </Card>
          <Card className="p-8">
            <StatusDot color="violet" label="unverified_possibility" />
            <h3 className="text-[18px] font-medium text-white mt-4">Hidden Spring Contact</h3>
            <p className="text-[14px] text-[#a1a4a5] mt-2 leading-[1.5]">
              A top-down photograph cannot guarantee internal breadboard clip tension without confirmation.
            </p>
          </Card>
        </div>
      </section>

      {/* 9. Supported Components */}
      <section id="components" className="max-w-[1200px] mx-auto px-6 py-24 border-t border-[#292d30]">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
          <div>
            <div className="font-mono text-[12px] text-[#9281f7] mb-3">03 / SILICON LIBRARY</div>
            <h2 className="font-favorit text-[36px] sm:text-[56px] leading-[1.1] tracking-[-0.05em] text-white">
              Verified 74xx IC models.
            </h2>
          </div>
          <button
            onClick={() => setScreen('experiments')}
            className="inline-flex items-center gap-1 text-[14px] text-[#f0f0f0] hover:text-white"
          >
            Experiment Library <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.values(IC_LIBRARY).map((ic) => (
            <Card key={ic.part_number} className="p-6">
              <div className="flex items-center justify-between font-mono text-[12px]">
                <span className="text-[#9281f7]">{ic.variant}</span>
                <span className="text-[#6e727a]">{ic.package}</span>
              </div>
              <div className="text-[15px] font-medium text-white mt-3">{ic.name}</div>
              <p className="text-[13px] text-[#a1a4a5] mt-1.5 line-clamp-2">{ic.description}</p>
              <div className="font-mono text-[11px] text-[#464a4d] mt-4">{ic.datasheet_reference}</div>
            </Card>
          ))}
        </div>
      </section>

      {/* 10. Learning Modes & 11. Features */}
      <section className="max-w-[1200px] mx-auto px-6 py-24 border-t border-[#292d30]">
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Card className="p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-[#ffca16]" />
                <h3 className="text-[20px] font-medium text-white">CircuitMind Junior</h3>
              </div>
              <p className="text-[14px] text-[#a1a4a5] mt-3 leading-[1.6]">
                Plain-language gate intuition, step-by-step visual instructions, and beginner-friendly AI tutor hints for school students.
              </p>
            </div>
            <div className="mt-6">
              <Button
                variant="secondary"
                onClick={() => {
                  setLearningMode('junior');
                  setScreen('dashboard');
                }}
              >
                Enter Junior Mode
              </Button>
            </div>
          </Card>

          <Card className="p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <Wrench className="w-5 h-5 text-[#9281f7]" />
                <h3 className="text-[20px] font-medium text-white">CircuitMind Engineering</h3>
              </div>
              <p className="text-[14px] text-[#a1a4a5] mt-3 leading-[1.6]">
                Datasheet-grade 74xx ICs, multiplexers, decoders, adders, physical trainer-kit diagnostics, and formal Lab Reports.
              </p>
            </div>
            <div className="mt-6">
              <Button
                onClick={() => {
                  setLearningMode('engineering');
                  setScreen('dashboard');
                }}
              >
                Enter Engineering Mode
              </Button>
            </div>
          </Card>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: Layers, title: 'Digital Lab Notebook', desc: 'Versioned circuits, board photos, probe logs, and debugging history.' },
            { icon: FileText, title: 'Lab Report Generator', desc: 'Clearly separates Simulated truth tables from Physically Measured rows.' },
            { icon: ShieldCheck, title: 'Protected Probe Design', desc: 'RP2040-class USB protocol with mandatory 5V-to-3.3V input protection.' },
          ].map((f) => (
            <Card key={f.title} className="p-6">
              <f.icon className="w-5 h-5 text-[#f0f0f0]" />
              <h4 className="text-[15px] font-medium text-white mt-4">{f.title}</h4>
              <p className="text-[13px] text-[#a1a4a5] mt-1.5 leading-[1.5]">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 12. FAQ */}
      <section id="faq" className="max-w-[1200px] mx-auto px-6 py-24 border-t border-[#292d30]">
        <div className="max-w-2xl mx-auto">
          <h2 className="font-favorit text-[36px] leading-[1.1] tracking-[-0.04em] text-white text-center mb-10">
            Frequently asked questions
          </h2>
          <div className="space-y-3">
            {[
              {
                q: 'Do I need physical probe hardware to run experiments?',
                a: 'No. The Virtual Electronics Lab and AI Circuit Generator run completely in the browser. When no RP2040 probe is attached, LiveLab explicitly operates in Demo Mode.',
              },
              {
                q: 'Can a photograph verify hidden breadboard wire contact?',
                a: 'No. CircuitMind treats camera inspection as partial visual evidence and prompts manual connection confirmation before claiming a fault.',
              },
              {
                q: 'How is the RP2040 Smart Probe protected from 5V TTL benches?',
                a: 'Every channel passes through TVS ESD suppression, a 10 kΩ series resistor, BAT54S Schottky rail clamps, and a 5V-to-3.3V divider/buffer.',
              },
            ].map((item, idx) => (
              <Card key={idx} className="p-5">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between text-left text-[15px] font-medium text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-[#a1a4a5] transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && <p className="text-[14px] text-[#a1a4a5] mt-3 leading-[1.6]">{item.a}</p>}
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Minimal Footer */}
      <footer className="max-w-[1200px] mx-auto px-6 py-10 border-t border-[#292d30] flex items-center justify-between text-[14px] text-[#a1a4a5]">
        <div className="flex items-center gap-6">
          <a href="#how-it-works" className="hover:text-white transition-colors">Privacy</a>
          <a href="#faq" className="hover:text-white transition-colors">Terms</a>
        </div>
        <div className="font-mono text-[12px] text-[#6e727a]">CircuitMind AI — LiveLab</div>
      </footer>
    </div>
  );
};

