import React, { useState, useEffect, useRef } from 'react';
import {
  Github,
  Instagram,
  Linkedin,
  Mail,
  GraduationCap,
  ArrowUp,
  MapPin,
  IdCard,
  Code,
  Terminal,
  FileCode,
  GitBranch,
  Cpu,
  Layers,
  Send,
  Copy,
  Check,
  ExternalLink,
  Clock,
  ShieldCheck,
  Activity,
  Sparkles,
  CornerDownLeft
} from 'lucide-react';
import { studentProfile } from '../data/portfolioData';
import { playUiClick, playUiPing } from '../utils/audioFeedback';

interface FooterProps {
  onScrollToTop: () => void;
  onOpenLanyard: () => void;
}

type ProCoderTab = 'code' | 'terminal' | 'telemetry';

export const Footer: React.FC<FooterProps> = ({ onScrollToTop, onOpenLanyard }) => {
  const [activeTab, setActiveTab] = useState<ProCoderTab>('code');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);
  const [localTime, setLocalTime] = useState<string>('');
  const [cliInput, setCliInput] = useState('');
  const [cliHistory, setCliHistory] = useState<Array<{ cmd: string; output: string }>>([
    { cmd: 'whoami', output: 'Aman Kumar — Front-End Web Developer & BCA 2nd Year Student' },
    { cmd: 'location --current', output: 'Bihta, Patna (Bihar), India [Patliputra University]' }
  ]);
  const terminalBottomRef = useRef<HTMLDivElement>(null);

  // Live IST Clock
  useEffect(() => {
    const updateTime = () => {
      try {
        const timeStr = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(new Date());
        setLocalTime(timeStr);
      } catch {
        setLocalTime('');
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Pro-coder Global Hotkeys: [T] Top, [I] ID Card, [P] Projects, [C] Contact
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea, or playing/rebinding keys in the fighting game
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (window as unknown as { __sfCapturingKeys?: boolean }).__sfCapturingKeys
      ) {
        return;
      }

      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        playUiClick();
        onScrollToTop();
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        playUiClick();
        onOpenLanyard();
      } else if (e.key === 'p' || e.key === 'P') {
        const el = document.getElementById('projects');
        if (el) {
          e.preventDefault();
          playUiPing();
          el.scrollIntoView({ behavior: 'smooth' });
        }
      } else if (e.key === 'c' || e.key === 'C') {
        const el = document.getElementById('contact');
        if (el) {
          e.preventDefault();
          playUiPing();
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onScrollToTop, onOpenLanyard]);

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.stopPropagation();
    playUiClick();
    navigator.clipboard.writeText(studentProfile.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleCopyCli = (e: React.MouseEvent) => {
    e.stopPropagation();
    playUiClick();
    navigator.clipboard.writeText('npx aman-kumar@latest');
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2500);
  };

  const handleRunCli = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cliInput.trim();
    if (!trimmed) return;

    playUiClick();
    const cleanCmd = trimmed.toLowerCase();
    let response = '';

    if (cleanCmd === 'help') {
      response = 'Available commands: whoami, bio, stack, college, contact, projects, top, id, clear';
    } else if (cleanCmd === 'whoami') {
      response = 'Aman Kumar — Front-End Web Developer (React + Tailwind) & BCA 2nd Year student';
    } else if (cleanCmd === 'bio') {
      response = 'BCA 2nd Year student at G.J. College Rambagh Bihta (Patliputra University, Patna). Building responsive web interfaces with React, JavaScript, and Tailwind CSS.';
    } else if (cleanCmd === 'stack') {
      response = 'React 18, TypeScript, JavaScript (ESNext), Tailwind CSS, Vite, Git, Node.js';
    } else if (cleanCmd === 'college') {
      response = 'G.J. College Rambagh Bihta • Affiliated with Patliputra University, Patna • Roll: GJC-BCA-2024/082';
    } else if (cleanCmd === 'contact' || cleanCmd === 'email') {
      response = `Email: ${studentProfile.email} | GitHub: @${studentProfile.githubUsername} | Instagram: @${studentProfile.instagramUsername}`;
    } else if (cleanCmd === 'projects') {
      const el = document.getElementById('projects');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      response = 'Navigating to featured projects repository...';
    } else if (cleanCmd === 'top') {
      onScrollToTop();
      response = 'Buffer reset: Scrolled to top of application.';
    } else if (cleanCmd === 'id') {
      onOpenLanyard();
      response = 'Toggled student credential lanyard badge.';
    } else if (cleanCmd === 'clear') {
      setCliHistory([]);
      setCliInput('');
      return;
    } else {
      response = `command not found: "${trimmed}". Type "help" for available developer commands.`;
    }

    setCliHistory((prev) => [...prev.slice(-6), { cmd: trimmed, output: response }]);
    setCliInput('');
    setTimeout(() => {
      terminalBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  return (
    <footer id="portfolio-footer" className="bg-black border-t border-zinc-900 pt-12 pb-10 text-zinc-400 text-xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        
        {/* Pro Coder IDE Terminal Shell & Code Inspector */}
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800/90 overflow-hidden shadow-2xl shadow-black/60 text-left font-mono">
          {/* Top IDE Window Header Bar */}
          <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-zinc-900/90 border-b border-zinc-800 gap-2">
            {/* Window Dots & Git Branch */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-3 h-3 rounded-full bg-red-500/80 border border-red-600/60 inline-block" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80 border border-amber-600/60 inline-block" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80 border border-emerald-600/60 inline-block" />
              </div>

              <div className="hidden sm:flex items-center gap-2 text-[11px] text-zinc-400 pl-2 border-l border-zinc-800">
                <GitBranch className="w-3.5 h-3.5 text-zinc-400" />
                <span>git:(main)</span>
                <span className="text-emerald-400">● clean</span>
                <span className="text-zinc-600">|</span>
                <span className="text-zinc-400">sha: 76ffc44</span>
              </div>
            </div>

            {/* Pro Coder Tab Selectors */}
            <div className="flex items-center gap-1 bg-zinc-950/80 p-0.5 rounded-lg border border-zinc-800 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setActiveTab('code');
                }}
                id="pro-tab-code-btn"
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  activeTab === 'code'
                    ? 'bg-zinc-800 text-white font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <FileCode className="w-3 h-3 text-cyan-400" />
                <span>developer.ts</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setActiveTab('terminal');
                }}
                id="pro-tab-terminal-btn"
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  activeTab === 'terminal'
                    ? 'bg-zinc-800 text-white font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Terminal className="w-3 h-3 text-emerald-400" />
                <span>shell.zsh</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setActiveTab('telemetry');
                }}
                id="pro-tab-telemetry-btn"
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  activeTab === 'telemetry'
                    ? 'bg-zinc-800 text-white font-semibold shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Activity className="w-3 h-3 text-amber-400" />
                <span>system.log</span>
              </button>
            </div>

            {/* Fast Copy Command Pill */}
            <div className="hidden lg:flex items-center gap-1 text-[11px] text-zinc-400 bg-zinc-950 px-2.5 py-1 rounded-md border border-zinc-800">
              <span className="text-zinc-500">$</span>
              <span className="text-zinc-300">npx aman-kumar@latest</span>
              <button
                type="button"
                onClick={handleCopyCli}
                className="ml-1.5 p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Copy shell command"
              >
                {copiedCli ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {/* Tab 1: TypeScript Developer Spec */}
          {activeTab === 'code' && (
            <div className="p-4 sm:p-6 overflow-x-auto text-xs leading-relaxed font-mono select-text bg-[#070707]">
              <div className="flex items-start gap-4">
                {/* Line numbers */}
                <div className="hidden sm:flex flex-col text-zinc-600 select-none text-right pr-3 border-r border-zinc-850">
                  <span>01</span>
                  <span>02</span>
                  <span>03</span>
                  <span>04</span>
                  <span>05</span>
                  <span>06</span>
                  <span>07</span>
                  <span>08</span>
                  <span>09</span>
                  <span>10</span>
                  <span>11</span>
                  <span>12</span>
                  <span>13</span>
                  <span>14</span>
                </div>

                {/* Code Body */}
                <div className="space-y-1 text-zinc-300 flex-1">
                  <div>
                    <span className="text-purple-400 font-semibold">export const</span>{' '}
                    <span className="text-blue-300">developer</span>:{' '}
                    <span className="text-emerald-400">DeveloperProfile</span> = &#123;
                  </div>
                  <div className="pl-4">
                    <span className="text-cyan-300">name</span>:{' '}
                    <span className="text-amber-300">"{studentProfile.name}"</span>,
                  </div>
                  <div className="pl-4">
                    <span className="text-cyan-300">role</span>:{' '}
                    <span className="text-amber-300">"Front-End Web Developer"</span>,
                  </div>
                  <div className="pl-4">
                    <span className="text-cyan-300">academic</span>: &#123;
                  </div>
                  <div className="pl-8">
                    <span className="text-cyan-300">program</span>:{' '}
                    <span className="text-amber-300">"Bachelor of Computer Applications (BCA 2nd Year)"</span>,
                  </div>
                  <div className="pl-8">
                    <span className="text-cyan-300">college</span>:{' '}
                    <span className="text-amber-300">"G.J. College Rambagh, Bihta"</span>,
                  </div>
                  <div className="pl-8">
                    <span className="text-cyan-300">university</span>:{' '}
                    <span className="text-amber-300">"Patliputra University, Patna"</span>,
                  </div>
                  <div className="pl-8">
                    <span className="text-cyan-300">rollNumber</span>:{' '}
                    <span className="text-emerald-400">"{studentProfile.rollNo}"</span>,
                  </div>
                  <div className="pl-4">&#125;,</div>
                  <div className="pl-4">
                    <span className="text-cyan-300">stack</span>: [
                    <span className="text-amber-300">"React 18"</span>,{' '}
                    <span className="text-amber-300">"TypeScript"</span>,{' '}
                    <span className="text-amber-300">"JavaScript (ESNext)"</span>,{' '}
                    <span className="text-amber-300">"Tailwind CSS"</span>],
                  </div>
                  <div className="pl-4">
                    <span className="text-cyan-300">origin</span>:{' '}
                    <span className="text-amber-300">"Bihta, Patna (Bihar), India"</span>,
                  </div>
                  <div className="pl-4">
                    <span className="text-cyan-300">openTo</span>:{' '}
                    <span className="text-emerald-400">["Internships", "Front-End Roles", "Web Development"]</span>
                  </div>
                  <div>&#125;;</div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Interactive Developer Terminal Shell */}
          {activeTab === 'terminal' && (
            <div className="p-4 sm:p-5 text-xs font-mono bg-[#050505] space-y-3">
              <div className="text-zinc-500 text-[11px] pb-1 border-b border-zinc-900 flex items-center justify-between">
                <span>ZSH v5.9 — Type <code className="text-emerald-400 bg-zinc-900 px-1 py-0.5 rounded">help</code> for list of commands</span>
                <span className="text-zinc-600">Patna, Bihar (Asia/Kolkata)</span>
              </div>

              {/* History output */}
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {cliHistory.map((item, idx) => (
                  <div key={idx} className="space-y-1 text-left">
                    <div className="flex items-center gap-2 text-zinc-400">
                      <span className="text-emerald-400 font-bold">aman@bihta:~$</span>
                      <span className="text-white font-medium">{item.cmd}</span>
                    </div>
                    <div className="text-zinc-400 pl-4 text-[11px] leading-relaxed border-l border-zinc-850">
                      {item.output}
                    </div>
                  </div>
                ))}
                <div ref={terminalBottomRef} />
              </div>

              {/* Interactive prompt form */}
              <form onSubmit={handleRunCli} className="flex items-center gap-2 pt-1">
                <span className="text-emerald-400 font-bold select-none">aman@bihta:~$</span>
                <input
                  type="text"
                  value={cliInput}
                  onChange={(e) => setCliInput(e.target.value)}
                  placeholder="type a command (e.g. help, stack, college, projects, top, clear)..."
                  className="flex-1 bg-transparent text-white focus:outline-none placeholder:text-zinc-600 text-xs font-mono"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  <span>Exec</span>
                  <CornerDownLeft className="w-3 h-3" />
                </button>
              </form>

              {/* Fast command pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] text-zinc-400">
                <span className="text-zinc-600">Quick run:</span>
                {['help', 'stack', 'college', 'projects', 'top', 'clear'].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => {
                      setCliInput(cmd);
                    }}
                    className="px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-850 text-zinc-300 border border-zinc-800/80 cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: System Telemetry & Pro Stats */}
          {activeTab === 'telemetry' && (
            <div className="p-4 sm:p-5 text-xs font-mono bg-[#070707] space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Engine Runtime</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1.5 mt-0.5">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Node.js v20.x</span>
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">UI Framework</span>
                  <span className="text-cyan-400 font-semibold flex items-center gap-1.5 mt-0.5">
                    <Code className="w-3.5 h-3.5" />
                    <span>React 18 + Vite</span>
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Styling Engine</span>
                  <span className="text-blue-400 font-semibold flex items-center gap-1.5 mt-0.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Tailwind CSS</span>
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 uppercase block">Type Safety</span>
                  <span className="text-purple-400 font-semibold flex items-center gap-1.5 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>TypeScript 5.x</span>
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-zinc-400 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-zinc-200 font-medium">Telemetry Status: Active</span>
                  <span className="text-zinc-600">|</span>
                  <span>Uptime: 99.98%</span>
                </div>

                <div className="flex items-center gap-3">
                  <span>Region: <span className="text-zinc-200">asia-south1 (Patna)</span></span>
                  <span>Bundle: <span className="text-emerald-400">42.8 kB gzip</span></span>
                  <span>Latency: <span className="text-cyan-400">&lt; 16ms</span></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Customized Pro-Coder Hub Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-zinc-900">
          
          {/* Brand & Developer Bio Card */}
          <div className="md:col-span-5 lg:col-span-6 space-y-4 text-left">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-750 flex items-center justify-center font-mono font-bold text-white text-sm shadow-md flex-shrink-0 relative group">
                <span className="group-hover:scale-110 transition-transform">AK</span>
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-black" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white tracking-tight">
                    {studentProfile.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-300">
                    BCA 2nd Year
                  </span>
                </div>
                <p className="text-xs text-zinc-400 font-mono mt-0.5">
                  Front-End Developer
                </p>
              </div>
            </div>

            <p className="text-zinc-400 max-w-md text-xs leading-relaxed">
              BCA 2nd Year student at G.J. College Rambagh Bihta (Patliputra University, Patna). Building responsive web interfaces with React, JavaScript, and Tailwind CSS.
            </p>

            {/* Quick Specs Badges with Live IST Clock */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300 font-mono pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800">
                <MapPin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                <span>Bihta, Patna (Bihar)</span>
              </span>
              
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800">
                <GraduationCap className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                <span>G.J. College Rambagh</span>
              </span>

              {localTime && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400">
                  <Clock className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>{localTime} IST</span>
                </span>
              )}
            </div>

            {/* Student ID Verified Pill */}
            <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-zinc-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Patliputra University Verified Roll: {studentProfile.rollNo}</span>
            </div>
          </div>

          {/* Quick Navigation Links ("Sections") Styled like Dev File Paths */}
          <div className="md:col-span-4 lg:col-span-3 space-y-3 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-zinc-400" />
                <span className="text-[11px] uppercase text-zinc-300 font-semibold tracking-wider font-mono">
                  Sections
                </span>
              </div>
              <span className="text-[10px] font-mono text-zinc-600">src/routes</span>
            </div>

            <ul className="space-y-1.5 text-xs font-mono">
              <li>
                <a
                  href="#academic-id"
                  onClick={() => playUiPing()}
                  id="footer-link-academic-id"
                  className="flex items-center justify-between p-1.5 -mx-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all group"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1.5">
                    <span className="text-zinc-600">~/</span>
                    <span>Student ID Card</span>
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">[I]</span>
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    playUiClick();
                    onOpenLanyard();
                  }}
                  id="footer-btn-pull-id"
                  className="w-full flex items-center justify-between p-1.5 -mx-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all text-left cursor-pointer group"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1.5">
                    <IdCard className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300" />
                    <span>Pull ID Badge</span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 group-hover:bg-zinc-700 font-mono">EXEC</span>
                </button>
              </li>
              <li>
                <a
                  href="#projects"
                  onClick={() => playUiPing()}
                  id="footer-link-projects"
                  className="flex items-center justify-between p-1.5 -mx-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all group"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1.5">
                    <span className="text-zinc-600">~/</span>
                    <span>GitHub Repositories</span>
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">[P]</span>
                </a>
              </li>
              <li>
                <a
                  href="#skills"
                  onClick={() => playUiPing()}
                  id="footer-link-skills"
                  className="flex items-center justify-between p-1.5 -mx-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all group"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1.5">
                    <span className="text-zinc-600">~/</span>
                    <span>Tech Stack</span>
                  </span>
                  <span className="text-[10px] text-zinc-600 group-hover:text-zinc-400 font-mono">stack</span>
                </a>
              </li>
              <li>
                <a
                  href="#arcade"
                  onClick={() => playUiPing()}
                  id="footer-link-arcade"
                  className="flex items-center justify-between p-1.5 -mx-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all group"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1.5">
                    <Terminal className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300" />
                    <span>Terminal Arcade</span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 group-hover:bg-zinc-700 font-mono">BIN</span>
                </a>
              </li>
              <li>
                <a
                  href="#education"
                  onClick={() => playUiPing()}
                  id="footer-link-education"
                  className="flex items-center justify-between p-1.5 -mx-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all group"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1.5">
                    <span className="text-zinc-600">~/</span>
                    <span>Education</span>
                  </span>
                  <span className="text-[10px] text-zinc-600 group-hover:text-zinc-400 font-mono">BCA</span>
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={() => playUiPing()}
                  id="footer-link-contact"
                  className="flex items-center justify-between p-1.5 -mx-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all group"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1.5">
                    <span className="text-zinc-600">~/</span>
                    <span>Contact</span>
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">[C]</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Connect & GitHub Channels ("Connect") */}
          <div className="md:col-span-3 space-y-3 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
                <span className="text-[11px] uppercase text-zinc-300 font-semibold tracking-wider font-mono">
                  Connect
                </span>
              </div>
              <span className="text-[10px] font-mono text-zinc-600">protocols</span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <a
                href={studentProfile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="footer-connect-github"
                className="flex items-center justify-between p-2 rounded-xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 text-zinc-300 hover:text-white transition-all group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Github className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white flex-shrink-0" />
                  <span className="truncate">@{studentProfile.githubUsername}</span>
                </div>
                <ExternalLink className="w-3 h-3 text-zinc-600 group-hover:text-zinc-400 flex-shrink-0" />
              </a>

              <a
                href={studentProfile.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="footer-connect-instagram"
                className="flex items-center justify-between p-2 rounded-xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 text-zinc-300 hover:text-white transition-all group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Instagram className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white flex-shrink-0" />
                  <span className="truncate">@{studentProfile.instagramUsername}</span>
                </div>
                <ExternalLink className="w-3 h-3 text-zinc-600 group-hover:text-zinc-400 flex-shrink-0" />
              </a>

              <a
                href={studentProfile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="footer-connect-linkedin"
                className="flex items-center justify-between p-2 rounded-xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 text-zinc-300 hover:text-white transition-all group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Linkedin className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white flex-shrink-0" />
                  <span className="truncate">LinkedIn Profile</span>
                </div>
                <ExternalLink className="w-3 h-3 text-zinc-600 group-hover:text-zinc-400 flex-shrink-0" />
              </a>

              <div
                id="footer-connect-email"
                className="flex items-center justify-between p-2 rounded-xl bg-zinc-950 border border-zinc-850 text-zinc-300 transition-all"
              >
                <a
                  href={`mailto:${studentProfile.email}`}
                  className="flex items-center gap-2 min-w-0 hover:text-white transition-colors"
                  title="Send direct email"
                >
                  <Mail className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                  <span className="truncate text-[11px]">{studentProfile.email}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="p-1 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer flex-shrink-0 ml-1.5"
                  title="Copy email address"
                >
                  {copiedEmail ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>

            {/* Customized Pro-Coder "Top" Section Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  onScrollToTop();
                }}
                id="footer-back-to-top-btn"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white text-xs font-mono transition-all duration-200 hover:-translate-y-0.5 cursor-pointer shadow-sm group"
                title="Scroll back to top buffer (Shortcut: Press T)"
              >
                <span className="flex items-center gap-2">
                  <ArrowUp className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-colors" />
                  <span>TOP_OF_BUFFER</span>
                </span>
                <span className="text-[10px] text-zinc-400 font-mono bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800">
                  key: [T]
                </span>
              </button>
            </div>
          </div>

        </div>

        {/* Pro-Coder Keyboard Hotkey Ribbon & Copyright Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-zinc-500 text-[11px] font-mono pt-1">
          <div className="flex flex-wrap items-center gap-2 text-zinc-400">
            <span className="text-zinc-600">Hotkeys:</span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">[T] Top</span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">[I] ID Card</span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">[P] Projects</span>
            <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">[C] Contact</span>
          </div>

          <div className="text-center sm:text-right text-zinc-400">
            <span>© {new Date().getFullYear()} Aman Kumar • G.J. College Rambagh Bihta (PPU)</span>
          </div>
        </div>

      </div>
    </footer>
  );
};


