import React, { useState, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Github,
  CloudSun,
  Music2,
  Droplets,
  Wind,
  Terminal,
  CheckCircle,
  Lock,
  Smartphone,
  Laptop,
  Play,
  Pause,
  RotateCcw,
  Plus,
  ScanFace,
  Copy,
  Check,
  Eye,
  FileCode2,
  Monitor,
} from 'lucide-react';
import { Project } from '../types';
import {
  playJumpSwoosh,
  playUiClick,
  playUiPing,
  playUiPop,
  playVictoryFanfare,
} from '../utils/audioFeedback';

interface ProjectPreviewModalProps {
  project: Project | null;
  onClose: () => void;
}

export const ProjectPreviewModal: React.FC<ProjectPreviewModalProps> = ({
  project,
  onClose,
}) => {
  // Interactive demo states across all project types
  const [modalTab, setModalTab] = useState<'demo' | 'live' | 'specs'>('demo');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');

  // Face-Recognized demo states
  const [faceSubject, setFaceSubject] = useState<'aman' | 'visitor' | 'smile'>('aman');
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showExpression, setShowExpression] = useState(true);
  const [isScanningFace, setIsScanningFace] = useState(false);

  // Portfolio Profile cursor & theme demo states
  const [demoTheme, setDemoTheme] = useState<'noir' | 'slate' | 'paper'>('noir');
  const [cursorRingSize, setCursorRingSize] = useState<'compact' | 'wide'>('wide');
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 160, y: 90 });

  // README Markdown demo states
  const [readmeMode, setReadmeMode] = useState<'preview' | 'raw'>('preview');
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Weather demo states
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [weatherCity, setWeatherCity] = useState<'Bihta' | 'Patna' | 'Delhi'>('Bihta');

  // Audio Spectrum demo states
  const [isAudioPlaying, setIsAudioPlaying] = useState(true);
  const [audioBars, setAudioBars] = useState<number[]>([
    35, 60, 85, 45, 95, 75, 100, 65, 80, 50, 90, 70, 85, 40, 95, 60, 75, 55, 85, 45,
  ]);
  const [selectedTrack, setSelectedTrack] = useState(0);

  // Diet & Hydration demo states
  const [waterDrunk, setWaterDrunk] = useState(1850);

  // Breath Mirror demo states
  const [breathRunning, setBreathRunning] = useState(true);
  const [breathTick, setBreathTick] = useState(0);

  // CLI Calculator demo states
  const [calcInput, setCalcInput] = useState('');
  const [calcHistory, setCalcHistory] = useState<string[]>([
    '>> 1024 * 16 = 16384',
    '>> sqrt(1764) = 42',
    '>> 256 / 8 = 32',
  ]);

  // Reset tab when project changes
  useEffect(() => {
    setModalTab('demo');
    setCopiedCmd(false);
  }, [project?.name]);

  // ESC closes modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Animate FFT bars when playing
  useEffect(() => {
    if (!project || !isAudioPlaying) return;
    const key = `${project.name} ${project.title}`.toLowerCase();
    if (!key.includes('song') && !key.includes('audio') && !key.includes('sound')) return;
    const id = window.setInterval(() => {
      setAudioBars((prev) =>
        prev.map((_, idx) =>
          Math.max(16, Math.min(100, Math.round(28 + Math.random() * 68 + Math.sin(idx + Date.now() / 180) * 14)))
        )
      );
    }, 150);
    return () => window.clearInterval(id);
  }, [project, isAudioPlaying]);

  // Animate 4-4-4 box breathing timer
  useEffect(() => {
    if (!project || !breathRunning) return;
    const key = `${project.name} ${project.title}`.toLowerCase();
    if (!key.includes('breath') && !key.includes('mirror') && !key.includes('relax')) return;
    const id = window.setInterval(() => {
      setBreathTick((t) => {
        const next = (t + 1) % 12;
        if (next === 0) playJumpSwoosh(0.05);
        else if (next === 4) playUiPing(880, 0.035);
        else if (next === 8) playJumpSwoosh(0.04);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [project, breathRunning]);

  if (!project) return null;

  const projectKey = `${project.name} ${project.title} ${(project.topics || []).join(' ')}`.toLowerCase();
  const hasDeployUrl = Boolean(
    project.liveUrl &&
      !project.liveUrl.startsWith('https://github.com/') &&
      !project.liveUrl.startsWith('http://github.com/')
  );

  const handleCopyClone = async () => {
    try {
      await navigator.clipboard.writeText(`git clone ${project.repoUrl}.git`);
      setCopiedCmd(true);
      playUiPing();
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const handleCalcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!calcInput.trim()) return;
    try {
      const normalized = calcInput.replace(/sqrt\(([^)]+)\)/g, 'Math.sqrt($1)');
      const sanitized = normalized.replace(/[^0-9+\-*/().\sMathsqrt]/g, '');
      const result = Function(`'use strict'; return (${sanitized})`)();
      setCalcHistory((prev) => [...prev.slice(-5), `>> ${calcInput} = ${result}`]);
      setCalcInput('');
      playUiPing();
    } catch {
      playUiPop(0.06);
      setCalcHistory((prev) => [...prev.slice(-5), `>> ${calcInput} = Error: Invalid expression`]);
    }
  };

  const triggerFaceRescan = (subjectOverride?: 'aman' | 'visitor' | 'smile') => {
    const targetSubject = subjectOverride ?? faceSubject;
    playJumpSwoosh(0.08);
    setIsScanningFace(true);
    window.setTimeout(() => {
      setIsScanningFace(false);
      if (targetSubject === 'visitor') {
        playUiPop(0.06);
      } else {
        playVictoryFanfare(0.1);
      }
    }, 850);
  };

  const renderInteractiveSimulation = () => {
    // 1. Face-Recognized Live Biometric Demo
    if (projectKey.includes('face')) {
      const profiles = {
        aman: {
          label: 'Aman Kumar (Verified)',
          confidence: '98.6%',
          expression: 'Neutral · 94%',
          distance: '0.18 euclidean',
          color: 'text-emerald-400',
          border: 'border-emerald-400',
          smile: false,
        },
        smile: {
          label: 'Aman Kumar (Verified)',
          confidence: '97.2%',
          expression: 'Happy · 99%',
          distance: '0.21 euclidean',
          color: 'text-cyan-300',
          border: 'border-cyan-400',
          smile: true,
        },
        visitor: {
          label: 'Unregistered Visitor',
          confidence: '24.1%',
          expression: 'Curious · 82%',
          distance: '0.79 threshold miss',
          color: 'text-amber-300',
          border: 'border-amber-400',
          smile: false,
        },
      };
      const active = profiles[faceSubject];

      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-slate-900 to-cyan-950/70 p-5 sm:p-6 flex flex-col justify-between text-white font-mono gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-900/50 pb-3">
            <div className="flex items-center gap-2">
              <ScanFace className="w-5 h-5 text-cyan-400" />
              <span className="font-sans font-bold text-base">FaceID Recognition Sandbox</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {(['aman', 'smile', 'visitor'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    setFaceSubject(sub);
                    triggerFaceRescan(sub);
                  }}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    faceSubject === sub
                      ? 'bg-cyan-500 text-black font-bold'
                      : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                  }`}
                >
                  {sub === 'aman' ? 'Aman (Neutral)' : sub === 'smile' ? 'Aman (Smile)' : 'Unknown Face'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center my-auto">
            {/* Simulated Webcam Viewport with 68-pt Landmark Overlay */}
            <div className="sm:col-span-7 relative rounded-xl bg-black/75 border border-zinc-800 aspect-[4/3] flex items-center justify-center overflow-hidden">
              <div
                className={`relative w-40 h-44 rounded-xl border-2 ${active.border} flex items-center justify-center transition-all duration-300 ${
                  isScanningFace ? 'scale-105 opacity-75' : 'scale-100 opacity-100'
                }`}
              >
                <span className="absolute -top-5 left-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/80 text-white whitespace-nowrap">
                  {isScanningFace ? 'Scanning 128-D vector...' : active.label}
                </span>

                <svg viewBox="0 0 120 130" className="w-32 h-36 text-zinc-300">
                  <ellipse cx="60" cy="64" rx="34" ry="44" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
                  <circle cx="46" cy="54" r="3.5" fill="#e4e4e7" />
                  <circle cx="74" cy="54" r="3.5" fill="#e4e4e7" />
                  <path d="M60 56 L60 72 L53 75" fill="none" stroke="#a1a1aa" strokeWidth="2" strokeLinecap="round" />
                  {active.smile ? (
                    <path d="M44 86 Q60 99 76 86" fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
                  ) : (
                    <path d="M46 88 Q60 90 74 88" fill="none" stroke="#d4d4d8" strokeWidth="2.2" strokeLinecap="round" />
                  )}

                  {showLandmarks && (
                    <g fill="#22d3ee" stroke="#22d3ee" strokeWidth="0.6" opacity="0.9">
                      {[
                        [28, 52], [30, 68], [35, 84], [46, 98], [60, 105], [74, 98], [85, 84], [90, 68], [92, 52],
                        [38, 45], [46, 42], [53, 45], [67, 45], [74, 42], [82, 45],
                        [46, 54], [74, 54], [60, 62], [60, 72], [47, 88], [60, 91], [73, 88],
                      ].map(([cx, cy], i) => (
                        <circle key={i} cx={cx} cy={cy} r="1.7" />
                      ))}
                      <polyline
                        points="28,52 30,68 35,84 46,98 60,105 74,98 85,84 90,68 92,52"
                        fill="none"
                        strokeDasharray="2 2"
                      />
                    </g>
                  )}
                </svg>

                {isScanningFace && (
                  <div className="absolute inset-x-0 top-1/2 h-0.5 bg-cyan-400 shadow-[0_0_12px_#22d3ee]" />
                )}
              </div>
            </div>

            {/* Detection Telemetry & Controls */}
            <div className="sm:col-span-5 space-y-3 text-left text-xs">
              <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Confidence</span>
                  <span className={`font-bold ${active.color}`}>{active.confidence}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Descriptor</span>
                  <span className="text-zinc-200">{active.distance}</span>
                </div>
                {showExpression && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Expression</span>
                    <span className="text-cyan-300 font-semibold">{active.expression}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-zinc-400">Backend</span>
                  <span className="text-zinc-300">face-api.js WebGL</span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setShowLandmarks((v) => !v);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span>68-Point Face Mesh</span>
                  <span className={showLandmarks ? 'text-cyan-300 font-bold' : 'text-zinc-500'}>
                    {showLandmarks ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setShowExpression((v) => !v);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span>Expression Classifier</span>
                  <span className={showExpression ? 'text-cyan-300 font-bold' : 'text-zinc-500'}>
                    {showExpression ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerFaceRescan()}
                  className="w-full px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Run Recognition Scan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 2. Profile (Custom Cursor & Editorial Portfolio Studio)
    if (projectKey.includes('profile') && !projectKey.includes('readme')) {
      const themeStyles =
        demoTheme === 'paper'
          ? 'bg-stone-100 text-stone-900 border-stone-300'
          : demoTheme === 'slate'
          ? 'bg-slate-950 text-slate-100 border-slate-800'
          : 'bg-black text-white border-zinc-800';

      return (
        <div className="w-full h-full bg-zinc-950 p-5 sm:p-6 flex flex-col justify-between text-white gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="text-sm font-bold">Interactive Dual-Ring Cursor &amp; Theme Playground</div>
            <div className="flex items-center gap-1.5 text-xs">
              {(['noir', 'slate', 'paper'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setDemoTheme(t);
                  }}
                  className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                    demoTheme === t
                      ? 'bg-white text-black font-semibold'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  {t}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setCursorRingSize((s) => (s === 'wide' ? 'compact' : 'wide'));
                }}
                className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-amber-300 cursor-pointer"
              >
                Ring: {cursorRingSize === 'wide' ? '40px' : '26px'}
              </button>
            </div>
          </div>

          <div
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            }}
            className={`relative rounded-xl border p-6 min-h-[250px] flex flex-col justify-between overflow-hidden cursor-none select-none transition-colors ${themeStyles}`}
          >
            {/* Interactive Dual-Ring Cursor */}
            <div
              style={{
                transform: `translate3d(${cursorPos.x - (cursorRingSize === 'wide' ? 20 : 13)}px, ${
                  cursorPos.y - (cursorRingSize === 'wide' ? 20 : 13)
                }px, 0)`,
                width: cursorRingSize === 'wide' ? 40 : 26,
                height: cursorRingSize === 'wide' ? 40 : 26,
              }}
              className="pointer-events-none absolute top-0 left-0 rounded-full border border-amber-400/80 transition-transform duration-75 flex items-center justify-center"
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" />
            </div>

            <div className="flex items-center justify-between text-xs font-mono opacity-70">
              <span>Move mouse inside canvas</span>
              <span>Syne · DM Mono</span>
            </div>

            <div className="space-y-2 max-w-md text-left">
              <h4 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Aman Kumar
              </h4>
              <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                Front-end developer focused on fluid typography, custom micro-interactions, and clean layout systems.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono opacity-75">
              <span>HTML5</span>
              <span>·</span>
              <span>CSS Grid</span>
              <span>·</span>
              <span>Vanilla JS</span>
            </div>
          </div>
        </div>
      );
    }

    // 3. GitHub Profile README Live Preview
    if (projectKey.includes('readme') || project.name.toLowerCase() === 'amankrraj') {
      const markdownSource = `# Hi there, I'm Aman Kumar\n\n- 2nd Year BCA Student at G.J. College, Bihta (Patna)\n- Building interactive React, TypeScript & Canvas web apps\n- Always exploring modern UI engineering & multiplayer web tech\n\n## Core Stack\nReact · TypeScript · Tailwind CSS · JavaScript · C/C++ · Firebase`;

      return (
        <div className="w-full h-full bg-zinc-950 p-5 sm:p-6 flex flex-col justify-between text-zinc-100 gap-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2 font-mono text-sm font-bold">
              <FileCode2 className="w-4 h-4 text-emerald-400" />
              <span>Amankrraj / README.md</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setReadmeMode('preview');
                }}
                className={`px-3 py-1 rounded-md cursor-pointer ${
                  readmeMode === 'preview' ? 'bg-white text-black font-semibold' : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                }`}
              >
                Rendered
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setReadmeMode('raw');
                }}
                className={`px-3 py-1 rounded-md cursor-pointer ${
                  readmeMode === 'raw' ? 'bg-white text-black font-semibold' : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                }`}
              >
                Markdown
              </button>
            </div>
          </div>

          {readmeMode === 'preview' ? (
            <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-5 space-y-4 text-left my-auto">
              <div>
                <h4 className="text-xl font-bold text-white">Hi there, I&apos;m Aman Kumar</h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Front-End Web Developer · Patliputra University, Patna
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-zinc-300 list-disc pl-4">
                <li>Building responsive React &amp; Tailwind CSS applications</li>
                <li>Developing Street Clash 2D WebRTC multiplayer fighting engine</li>
                <li>Active GitHub contributor publishing open-source student tools</li>
              </ul>
              <div className="pt-2 border-t border-zinc-800 text-xs font-mono text-emerald-300">
                React · TypeScript · Tailwind CSS · JavaScript · C/C++ · Firebase
              </div>
            </div>
          ) : (
            <pre className="rounded-xl bg-black border border-zinc-800 p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed my-auto text-left">
              {markdownSource}
            </pre>
          )}
        </div>
      );
    }

    // 4. Nimbus Weather
    if (projectKey.includes('weather') && !projectKey.includes('info')) {
      const cityTemps = {
        Bihta: { tempC: 28, tempF: 82, condition: 'Partly Cloudy', humidity: 62, wind: 12 },
        Patna: { tempC: 30, tempF: 86, condition: 'Sunny & Clear', humidity: 58, wind: 15 },
        Delhi: { tempC: 25, tempF: 77, condition: 'Hazy Sun', humidity: 68, wind: 10 },
      };
      const current = cityTemps[weatherCity];
      const displayTemp = tempUnit === 'C' ? current.tempC : current.tempF;

      return (
        <div className="w-full h-full bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 p-6 flex flex-col justify-between text-white font-sans relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-800/40 pb-3">
            <div className="flex items-center gap-2">
              <CloudSun className="w-5 h-5 text-amber-400" />
              <span className="font-bold tracking-tight text-base">Nimbus Weather</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg bg-zinc-900/80 p-0.5 border border-zinc-800 text-xs font-mono">
                {(['Bihta', 'Patna', 'Delhi'] as const).map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      playUiClick();
                      setWeatherCity(city);
                    }}
                    className={`px-2 py-1 rounded cursor-pointer ${
                      weatherCity === city ? 'bg-sky-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>

              <div className="flex rounded-lg bg-zinc-900/80 p-0.5 border border-zinc-800 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => {
                    playUiPop();
                    setTempUnit('C');
                  }}
                  className={`px-2 py-1 rounded cursor-pointer ${tempUnit === 'C' ? 'bg-white text-black font-bold' : 'text-zinc-400'}`}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUiPop();
                    setTempUnit('F');
                  }}
                  className={`px-2 py-1 rounded cursor-pointer ${tempUnit === 'F' ? 'bg-white text-black font-bold' : 'text-zinc-400'}`}
                >
                  °F
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-auto py-4 items-center">
            <div>
              <div className="text-zinc-400 text-xs font-mono">Current Location</div>
              <h4 className="text-2xl font-bold text-white">{weatherCity}, India</h4>
              <div className="flex items-baseline gap-2 mt-2 tabular-nums">
                <span className="text-5xl font-extrabold tracking-tight text-white">{displayTemp}°</span>
                <span className="text-xl text-sky-300 font-medium">{current.condition}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                <div className="text-zinc-400 text-[11px] font-mono">Humidity</div>
                <div className="text-lg font-bold text-white mt-1">{current.humidity}%</div>
                <div className="text-[10px] text-sky-400">Normal comfort</div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                <div className="text-zinc-400 text-[11px] font-mono">Wind Speed</div>
                <div className="text-lg font-bold text-white mt-1">{current.wind} km/h</div>
                <div className="text-[10px] text-emerald-400">East-Northeast</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 pt-3 border-t border-sky-900/40 text-center font-mono text-xs tabular-nums">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, idx) => (
              <div key={day} className="p-2 rounded-lg bg-zinc-900/60 border border-zinc-800/80">
                <div className="text-zinc-400 text-[10px]">{day}</div>
                <CloudSun className="w-4 h-4 mx-auto my-1 text-amber-400" />
                <div className="font-bold text-white">{(tempUnit === 'C' ? 28 : 82) + (idx % 3)}°</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 5. Song Identifier & Audio Spectrum
    if (projectKey.includes('song') || projectKey.includes('audio') || projectKey.includes('sound')) {
      const tracks = [
        { name: 'Midnight Echoes (Synthwave Mix)', meta: 'Match: 98.4% · Key: A Minor · 124 BPM' },
        { name: 'Patna Sunset Lo-Fi', meta: 'Match: 96.1% · Key: C Major · 88 BPM' },
        { name: 'Neon Arcade Pulse', meta: 'Match: 99.0% · Key: D Minor · 138 BPM' },
      ];
      return (
        <div className="w-full h-full bg-gradient-to-br from-black via-zinc-950 to-purple-950 p-6 flex flex-col justify-between text-white font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-800/40 pb-3">
            <div className="flex items-center gap-2">
              <Music2 className="w-5 h-5 text-purple-400" />
              <span className="font-bold text-base font-sans">Song Identifier &amp; FFT Visualizer</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playUiPop();
                  setSelectedTrack((t) => (t + 1) % tracks.length);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
              >
                Next Sample
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setIsAudioPlaying(!isAudioPlaying);
                }}
                className="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-xs text-white flex items-center gap-1.5 cursor-pointer"
              >
                {isAudioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isAudioPlaying ? 'Pause FFT' : 'Resume FFT'}</span>
              </button>
            </div>
          </div>

          <div className="my-auto py-6">
            <div className="text-center text-xs text-zinc-400 mb-4">
              Real-Time Web Audio Fast Fourier Transform (FFT) · 2048 Frequency Bins
            </div>
            <div className="flex items-end justify-center gap-1.5 h-28 max-w-lg mx-auto">
              {audioBars.map((h, idx) => (
                <div
                  key={idx}
                  className="w-3 rounded-t bg-gradient-to-t from-purple-700 via-fuchsia-500 to-cyan-400 transition-all duration-150"
                  style={{
                    height: isAudioPlaying ? `${h}%` : '10%',
                    opacity: isAudioPlaying ? 1 : 0.4,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-zinc-900/90 border border-purple-800/50 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-white font-sans">{tracks[selectedTrack].name}</div>
              <div className="text-[11px] text-zinc-400">{tracks[selectedTrack].meta}</div>
            </div>
            <span className="text-xs text-emerald-300 font-bold shrink-0">MATCH FOUND</span>
          </div>
        </div>
      );
    }

    // 6. Diet & Hydration Mobile App
    if (projectKey.includes('diet') || projectKey.includes('qpp') || projectKey.includes('nutrition')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-teal-950/20 to-black p-6 flex flex-col justify-between text-white font-sans gap-4">
          <div className="flex items-center justify-between border-b border-teal-800/40 pb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-teal-400" />
              <span className="font-bold text-base">Diet &amp; Hydration Tracker</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setWaterDrunk(0);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiPop();
                  setWaterDrunk((prev) => Math.min(3500, prev + 250));
                }}
                className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-black font-semibold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log +250 mL</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 my-auto items-center tabular-nums">
            <div className="p-4 rounded-xl bg-zinc-900/80 border border-teal-900/60 flex items-center gap-4">
              <div className="relative w-20 h-20 rounded-full border-4 border-teal-500/20 flex items-center justify-center shrink-0">
                <div
                  className="absolute inset-0 rounded-full border-4 border-teal-400 border-t-transparent transition-transform duration-500"
                  style={{ transform: `rotate(${(waterDrunk / 2500) * 360}deg)` }}
                />
                <Droplets className="w-8 h-8 text-teal-400" />
              </div>
              <div>
                <div className="text-xs text-zinc-400 font-mono">Hydration Target</div>
                <div className="text-2xl font-bold text-white">{waterDrunk} mL</div>
                <div className="text-xs text-teal-300 font-medium mt-0.5">
                  {Math.round((waterDrunk / 2500) * 100)}% of 2,500 mL goal
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-mono">Daily Calories</span>
                <span className="font-bold text-amber-300">1,420 / 1,900 kcal</span>
              </div>
              <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                <div className="bg-amber-400 h-full rounded-full" style={{ width: '74%' }} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono text-zinc-400 pt-1">
                <div>Protein: <span className="text-white font-bold">85g</span></div>
                <div>Carbs: <span className="text-white font-bold">140g</span></div>
                <div>Fats: <span className="text-white font-bold">42g</span></div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 7. Breath Mirror (Interactive 4-4-4 Timer)
    if (projectKey.includes('breath') || projectKey.includes('mirror') || projectKey.includes('relax')) {
      const phase = breathTick < 4 ? 'Inhale' : breathTick < 8 ? 'Hold' : 'Exhale';
      const secLeft = 4 - (breathTick % 4);
      const scaleClass = phase === 'Inhale' ? 'scale-110' : phase === 'Hold' ? 'scale-110' : 'scale-90';

      return (
        <div className="w-full h-full bg-black p-6 flex flex-col justify-between text-white font-mono text-center gap-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3 text-left">
            <div className="flex items-center gap-2">
              <Wind className="w-5 h-5 text-sky-400" />
              <span className="font-bold text-base font-sans">Breath Mirror Zen Exercise</span>
            </div>
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setBreathRunning((v) => !v);
              }}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-sky-300 cursor-pointer"
            >
              {breathRunning ? 'Pause Cycle' : 'Resume Cycle'}
            </button>
          </div>

          <div className="my-auto py-6">
            <div
              className={`relative w-36 h-36 mx-auto rounded-full bg-sky-500/10 border border-sky-400/40 flex items-center justify-center transition-transform duration-1000 ${scaleClass}`}
            >
              <div className="w-24 h-24 rounded-full bg-sky-500/20 border border-sky-400 flex flex-col items-center justify-center">
                <span className="text-sm font-bold text-white uppercase">{phase}</span>
                <span className="text-xs text-sky-300 tabular-nums mt-0.5">{secLeft}s</span>
              </div>
            </div>
            <p className="text-xs text-zinc-400 mt-6 max-w-sm mx-auto font-sans">
              Follow the 4-4-4 guided cadence: inhale calmly for 4 seconds, hold, and exhale smoothly.
            </p>
          </div>
        </div>
      );
    }

    // 8. CLI Calculator
    if (projectKey.includes('calculator') || projectKey.includes('calc')) {
      return (
        <div className="w-full h-full bg-zinc-950 p-6 flex flex-col justify-between text-emerald-400 font-mono gap-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-base font-sans">CLI Calculator Sandbox</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              {['128 * 8', 'sqrt(256)', '(45 + 15) / 3'].map((expr) => (
                <button
                  key={expr}
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setCalcInput(expr);
                  }}
                  className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
                >
                  {expr}
                </button>
              ))}
            </div>
          </div>

          <div className="my-auto py-4 bg-black/80 rounded-xl p-4 border border-zinc-900 space-y-1.5 text-xs text-left tabular-nums">
            <div className="text-zinc-500">aman@arch:~/calc$ ./calc</div>
            {calcHistory.map((line, i) => (
              <div key={i} className="text-zinc-200">
                {line}
              </div>
            ))}
          </div>

          <form onSubmit={handleCalcSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">&gt;&gt;</span>
              <input
                type="text"
                value={calcInput}
                onChange={(e) => setCalcInput(e.target.value)}
                placeholder="Type math expression (e.g. 512 * 8)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-emerald-300 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs cursor-pointer"
            >
              Compute
            </button>
          </form>
        </div>
      );
    }

    // 9. Interactive Repository Explorer (Fallback for any synced GitHub repo)
    return (
      <div className="w-full h-full bg-zinc-950 p-6 flex flex-col justify-between text-zinc-200 font-sans gap-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Laptop className="w-5 h-5 text-zinc-400" />
            <span className="font-bold text-base">{project.title || project.name}</span>
          </div>
          <span className="text-xs font-mono text-zinc-400">{project.language}</span>
        </div>

        <div className="my-auto space-y-4 text-left">
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
            <div className="text-xs text-zinc-400 font-mono">Overview</div>
            <p className="text-sm text-zinc-200 leading-relaxed">
              {project.detailedDescription || project.description}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-black border border-zinc-800 flex items-center justify-between gap-2 font-mono text-xs">
            <span className="text-zinc-300 truncate">git clone {project.repoUrl}.git</span>
            <button
              type="button"
              onClick={() => void handleCopyClone()}
              className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div
        id="project-preview-modal-container"
        className="relative z-10 w-full max-w-4xl rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Browser Header Chrome */}
        <div className="px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-zinc-400 select-none">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-400 transition-colors cursor-pointer"
              title="Close Preview (Esc)"
              aria-label="Close Preview"
            />
            <span className="w-3 h-3 rounded-full bg-amber-500/80" />
            <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
          </div>

          <div className="flex-1 max-w-sm flex items-center gap-2 px-3 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300">
            <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="truncate">{project.liveUrl || project.repoUrl}</span>
          </div>

          {/* Interactive Mode Switcher */}
          <div className="flex items-center gap-1 bg-zinc-950 p-0.5 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setModalTab('demo');
              }}
              className={`px-2.5 py-1 rounded text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                modalTab === 'demo' ? 'bg-white text-black font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Play className="w-3 h-3" />
              <span>Interactive Demo</span>
            </button>
            {hasDeployUrl && (
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setModalTab('live');
                }}
                className={`px-2.5 py-1 rounded text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  modalTab === 'live' ? 'bg-white text-black font-bold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Live Embed</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setModalTab('specs');
              }}
              className={`px-2.5 py-1 rounded text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                modalTab === 'specs' ? 'bg-white text-black font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <CheckCircle className="w-3 h-3" />
              <span>Highlights</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title="Close (Esc)"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewport Simulation Area */}
        <div className="flex-1 min-h-[380px] sm:min-h-[430px] relative overflow-y-auto bg-black">
          {modalTab === 'demo' ? (
            renderInteractiveSimulation()
          ) : modalTab === 'live' && hasDeployUrl ? (
            <div className="w-full h-full min-h-[420px] flex flex-col bg-zinc-950 p-4 gap-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Live deployment frame (some sites block framing; use Open Live if blank)</span>
                <div className="flex items-center gap-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      playUiPop();
                      setViewportMode('desktop');
                    }}
                    className={`px-2 py-1 rounded inline-flex items-center gap-1 cursor-pointer ${
                      viewportMode === 'desktop' ? 'bg-white text-black font-semibold' : 'text-zinc-400'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playUiPop();
                      setViewportMode('mobile');
                    }}
                    className={`px-2 py-1 rounded inline-flex items-center gap-1 cursor-pointer ${
                      viewportMode === 'mobile' ? 'bg-white text-black font-semibold' : 'text-zinc-400'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>
              <div className="flex-1 flex items-center justify-center bg-zinc-900/50 rounded-xl border border-zinc-800 overflow-hidden p-2">
                <iframe
                  src={project.liveUrl}
                  title={`${project.title} live preview`}
                  sandbox="allow-scripts allow-same-origin allow-forms"
                  className={`h-[360px] rounded-lg bg-white border border-zinc-700 transition-all duration-200 ${
                    viewportMode === 'mobile' ? 'w-[360px]' : 'w-full'
                  }`}
                />
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-5 text-left">
              <div>
                <h4 id="preview-modal-title" className="text-xl font-bold text-white">
                  {project.title || project.name}
                </h4>
                <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">
                  {project.detailedDescription || project.description}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(project.highlights || []).map((hl, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-start gap-2.5 text-xs text-zinc-200">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 font-mono pt-2 border-t border-zinc-900">
                <span>Stack: {project.language}</span>
                <span>·</span>
                <span>Topics: {(project.topics || []).join(' · ')}</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Summary Bar */}
        <div className="px-4 py-3 bg-zinc-950 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 text-left w-full sm:w-auto">
            <div className="font-semibold text-white text-sm">{project.title || project.name}</div>
            <div className="text-zinc-400 line-clamp-1">{project.description}</div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playUiClick()}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border border-zinc-700 font-mono text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Source Code</span>
            </a>

            <a
              href={project.liveUrl || project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playUiPing()}
              className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs flex items-center gap-1.5 transition-colors shadow whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
