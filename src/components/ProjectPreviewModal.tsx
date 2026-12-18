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
  BarChart3,
  Star,
  Sparkles,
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

const DEFAULT_README_TEXT = `# Hi there, I'm Aman Kumar

- 2nd Year BCA Student at G.J. College, Bihta (Patna)
- Building interactive React, TypeScript & Canvas web apps
- Exploring modern UI engineering & WebRTC multiplayer tech

## Core Stack
React · TypeScript · Tailwind CSS · JavaScript · C/C++ · Firebase`;

/**
 * Safe recursive-descent arithmetic evaluator (supports +, -, *, /, %, ^, parentheses, sqrt, abs)
 */
function evaluateMathExpr(raw: string): number {
  const input = raw.replace(/\s+/g, '');
  if (!input) throw new Error('Empty expression');
  let pos = 0;

  const peek = () => input[pos];
  const consume = () => input[pos++];

  const parseExpression = (): number => {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero');
        left %= right;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Missing closing parenthesis');
      return val;
    }

    if (input.slice(pos, pos + 4).toLowerCase() === 'sqrt') {
      pos += 4;
      if (consume() !== '(') throw new Error('Expected ( after sqrt');
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Missing )');
      if (val < 0) throw new Error('Negative sqrt');
      return Math.sqrt(val);
    }

    if (input.slice(pos, pos + 3).toLowerCase() === 'abs') {
      pos += 3;
      if (consume() !== '(') throw new Error('Expected ( after abs');
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Missing )');
      return Math.abs(val);
    }

    if (input.slice(pos, pos + 2).toLowerCase() === 'pi') {
      pos += 2;
      return Math.PI;
    }

    const start = pos;
    while (pos < input.length && /[0-9.]/.test(input[pos])) {
      pos++;
    }
    if (start === pos) throw new Error('Unexpected character');
    const num = Number(input.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('Invalid number');
    return num;
  };

  const result = parseExpression();
  if (pos < input.length) throw new Error('Unexpected trailing input');
  return Math.round(result * 1_000_000) / 1_000_000;
}

export const ProjectPreviewModal: React.FC<ProjectPreviewModalProps> = ({
  project,
  onClose,
}) => {
  // Interactive demo states across all project types
  const [modalTab, setModalTab] = useState<'demo' | 'live' | 'specs'>('demo');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');

  // 1. Face-Recognized demo states
  const [faceSubject, setFaceSubject] = useState<'aman' | 'visitor' | 'smile'>('aman');
  const [faceThreshold, setFaceThreshold] = useState<number>(0.6);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showExpression, setShowExpression] = useState(true);
  const [isScanningFace, setIsScanningFace] = useState(false);

  // 2. Portfolio Profile cursor & theme demo states
  const [demoTheme, setDemoTheme] = useState<'noir' | 'slate' | 'paper'>('noir');
  const [demoFont, setDemoFont] = useState<'sans' | 'mono' | 'serif'>('sans');
  const [cursorRingSize, setCursorRingSize] = useState<'compact' | 'wide'>('wide');
  const [cursorHovering, setCursorHovering] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 160, y: 90 });

  // 3. README Markdown demo states
  const [readmeMode, setReadmeMode] = useState<'preview' | 'raw'>('preview');
  const [readmeDraft, setReadmeDraft] = useState<string>(DEFAULT_README_TEXT);
  const [readmeBadgeInternship, setReadmeBadgeInternship] = useState(true);
  const [readmeBadgeOpenSource, setReadmeBadgeOpenSource] = useState(true);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // 4. Weather demo states
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [weatherCity, setWeatherCity] = useState<'Bihta' | 'Patna' | 'Delhi'>('Bihta');
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  // 5. Audio Spectrum demo states
  const [isAudioPlaying, setIsAudioPlaying] = useState(true);
  const [isAudioScanning, setIsAudioScanning] = useState(false);
  const [audioBars, setAudioBars] = useState<number[]>([
    35, 60, 85, 45, 95, 75, 100, 65, 80, 50, 90, 70, 85, 40, 95, 60, 75, 55, 85, 45,
  ]);
  const [selectedTrack, setSelectedTrack] = useState(0);

  // 6. Diet & Hydration demo states
  const [waterDrunk, setWaterDrunk] = useState(1850);
  const [caloriesBurnedOrLogged, setCaloriesLogged] = useState(1420);
  const [macros, setMacros] = useState({ protein: 85, carbs: 140, fats: 42 });

  // 7. Breath Mirror demo states
  const [breathRunning, setBreathRunning] = useState(true);
  const [breathMode, setBreathMode] = useState<'4-4-4' | '4-7-8' | '3-3-3'>('4-4-4');
  const [breathTick, setBreathTick] = useState(0);

  // 8. Data Notebook (weather-info / jupyter) demo states
  const [notebookDataset, setNotebookDataset] = useState<'monsoon' | 'temperature' | 'humidity'>('monsoon');
  const [isRunningCell, setIsRunningCell] = useState(false);
  const [cellRunCount, setCellRunCount] = useState(4);

  // 9. CLI Calculator demo states
  const [calcInput, setCalcInput] = useState('');
  const [calcHistory, setCalcHistory] = useState<string[]>([
    '>> 1024 * 16 = 16384',
    '>> sqrt(1764) = 42',
    '>> 256 / 8 = 32',
  ]);

  // 10. Generic Repo Explorer demo states
  const [repoFileTab, setRepoFileTab] = useState<'readme' | 'code' | 'preview'>('readme');
  const [sandboxStars, setSandboxStars] = useState<number>(0);
  const [hasStarredSandbox, setHasStarredSandbox] = useState(false);
  const [frameStatus, setFrameStatus] = useState<'loading' | 'loaded' | 'blocked'>('loading');

  // Reset modal transient states when project changes
  useEffect(() => {
    setModalTab('demo');
    setCopiedCmd(false);
    setRepoFileTab('readme');
    setSandboxStars(project?.stars ?? 0);
    setHasStarredSandbox(false);
    setFrameStatus('loading');
  }, [project?.name, project?.stars]);

  // Reset breath tick when breath cadence changes
  useEffect(() => {
    setBreathTick(0);
  }, [breathMode]);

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
          Math.max(
            16,
            Math.min(
              100,
              Math.round(
                (isAudioScanning ? 48 : 28) +
                  Math.random() * (isAudioScanning ? 52 : 68) +
                  Math.sin(idx + Date.now() / 180) * 14
              )
            )
          )
        )
      );
    }, 150);
    return () => window.clearInterval(id);
  }, [project, isAudioPlaying, isAudioScanning]);

  // Animate guided breathing timer with cadence lengths
  useEffect(() => {
    if (!project || !breathRunning) return;
    const key = `${project.name} ${project.title}`.toLowerCase();
    if (!key.includes('breath') && !key.includes('mirror') && !key.includes('relax')) return;

    const [inhaleLen, holdLen, exhaleLen] =
      breathMode === '4-7-8' ? [4, 7, 8] : breathMode === '3-3-3' ? [3, 3, 3] : [4, 4, 4];
    const totalCycle = inhaleLen + holdLen + exhaleLen;

    const id = window.setInterval(() => {
      setBreathTick((t) => {
        const next = (t + 1) % totalCycle;
        if (next === 0) playJumpSwoosh(0.05);
        else if (next === inhaleLen) playUiPing(880, 0.035);
        else if (next === inhaleLen + holdLen) playJumpSwoosh(0.04);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [project, breathRunning, breathMode]);

  // Timeout hint when a live iframe stays loading (e.g., X-Frame-Options refusal)
  useEffect(() => {
    if (modalTab !== 'live' || frameStatus !== 'loading') return;
    const id = window.setTimeout(() => {
      setFrameStatus((prev) => (prev === 'loading' ? 'blocked' : prev));
    }, 5500);
    return () => window.clearTimeout(id);
  }, [modalTab, frameStatus, project?.name]);

  if (!project) return null;

  const projectKey = `${project.name} ${project.title} ${(project.topics || []).join(' ')}`.toLowerCase();
  const normalizedLiveUrl = (() => {
    const raw = project.liveUrl?.trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    if (raw.includes('.')) return `https://${raw.replace(/^\/+/, '')}`;
    return '';
  })();
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const hasDeployUrl = Boolean(
    normalizedLiveUrl &&
      !normalizedLiveUrl.includes('github.com/') &&
      !normalizedLiveUrl.includes('.ai.studio') &&
      (!currentOrigin || !normalizedLiveUrl.startsWith(currentOrigin))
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

  const evaluateAndAppendCalc = (exprText: string) => {
    if (!exprText.trim()) return;
    try {
      const result = evaluateMathExpr(exprText);
      setCalcHistory((prev) => [...prev.slice(-5), `>> ${exprText} = ${result}`]);
      setCalcInput('');
      playUiPing();
    } catch {
      playUiPop(0.06);
      setCalcHistory((prev) => [...prev.slice(-5), `>> ${exprText} = Error: Invalid syntax`]);
    }
  };

  const handleCalcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    evaluateAndAppendCalc(calcInput);
  };

  const triggerFaceRescan = (subjectOverride?: 'aman' | 'visitor' | 'smile', thresholdOverride?: number) => {
    const targetSubject = subjectOverride ?? faceSubject;
    const thresh = thresholdOverride ?? faceThreshold;
    const dist = targetSubject === 'aman' ? 0.18 : targetSubject === 'smile' ? 0.21 : 0.79;
    const verified = dist <= thresh;
    playJumpSwoosh(0.08);
    setIsScanningFace(true);
    window.setTimeout(() => {
      setIsScanningFace(false);
      if (verified) {
        playVictoryFanfare(0.1);
      } else {
        playUiPop(0.06);
      }
    }, 850);
  };

  const triggerAudioFingerprintScan = () => {
    playJumpSwoosh(0.08);
    setIsAudioPlaying(true);
    setIsAudioScanning(true);
    window.setTimeout(() => {
      setIsAudioScanning(false);
      setSelectedTrack((t) => (t + 1) % 3);
      playVictoryFanfare(0.1);
    }, 750);
  };

  const triggerNotebookRun = () => {
    playUiClick();
    setIsRunningCell(true);
    window.setTimeout(() => {
      setIsRunningCell(false);
      setCellRunCount((c) => c + 1);
      playUiPing(1580, 0.06);
    }, 520);
  };

  const renderInteractiveSimulation = () => {
    // 1. Face-Recognized Live Biometric Demo
    if (projectKey.includes('face')) {
      const profiles = {
        aman: {
          name: 'Aman Kumar',
          rawDist: 0.18,
          expression: 'Neutral · 94%',
          smile: false,
        },
        smile: {
          name: 'Aman Kumar',
          rawDist: 0.21,
          expression: 'Happy · 99%',
          smile: true,
        },
        visitor: {
          name: 'Unregistered Visitor',
          rawDist: 0.79,
          expression: 'Curious · 82%',
          smile: false,
        },
      };
      const active = profiles[faceSubject];
      const isVerified = active.rawDist <= faceThreshold;
      const computedConfidence = Math.max(8, Math.min(99.5, Math.round((1 - active.rawDist * 0.85) * 1000) / 10));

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
                className={`relative w-40 h-44 rounded-xl border-2 ${
                  isVerified ? 'border-emerald-400' : 'border-amber-400'
                } flex items-center justify-center transition-all duration-300 ${
                  isScanningFace ? 'scale-105 opacity-75' : 'scale-100 opacity-100'
                }`}
              >
                <span className="absolute -top-5 left-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/80 text-white whitespace-nowrap">
                  {isScanningFace
                    ? 'Scanning 128-D vector...'
                    : `${active.name} (${isVerified ? 'Verified' : 'Rejected'})`}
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
            <div className="sm:col-span-5 space-y-2.5 text-left text-xs">
              <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Status</span>
                  <span className={`font-bold ${isVerified ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {isVerified ? 'MATCH PASS' : 'THRESHOLD MISS'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Confidence</span>
                  <span className="text-zinc-100 font-semibold">{computedConfidence}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Distance</span>
                  <span className="text-zinc-200">{active.rawDist.toFixed(2)} euclidean</span>
                </div>
                {showExpression && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Expression</span>
                    <span className="text-cyan-300 font-semibold">{active.expression}</span>
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800 space-y-1">
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className="text-zinc-400">Match Threshold</span>
                  <span className="text-cyan-300 font-bold">&le; {faceThreshold.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.15"
                  max="0.85"
                  step="0.05"
                  value={faceThreshold}
                  onChange={(e) => {
                    playUiPop(0.03);
                    setFaceThreshold(parseFloat(e.target.value));
                  }}
                  aria-label="Face match distance threshold"
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setShowLandmarks((v) => !v);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-between cursor-pointer"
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
                  className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-between cursor-pointer"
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

    // 2. Profile (Custom Cursor, Font & Theme Studio)
    if (projectKey.includes('profile') && !projectKey.includes('readme')) {
      const themeStyles =
        demoTheme === 'paper'
          ? 'bg-stone-100 text-stone-900 border-stone-300'
          : demoTheme === 'slate'
          ? 'bg-slate-950 text-slate-100 border-slate-800'
          : 'bg-black text-white border-zinc-800';
      const fontClass =
        demoFont === 'mono' ? 'font-mono' : demoFont === 'serif' ? 'font-serif' : 'font-sans';
      const baseRingPx = cursorRingSize === 'wide' ? 40 : 26;
      const activeRingPx = cursorHovering ? Math.round(baseRingPx * 1.45) : baseRingPx;

      return (
        <div className="w-full h-full bg-zinc-950 p-5 sm:p-6 flex flex-col justify-between text-white gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="text-sm font-bold">Interactive Dual-Ring Cursor &amp; Theme Studio</div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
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
                  playUiPop();
                  setDemoFont((f) => (f === 'sans' ? 'mono' : f === 'mono' ? 'serif' : 'sans'));
                }}
                className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-zinc-200 cursor-pointer capitalize"
              >
                Font: {demoFont}
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setCursorRingSize((s) => (s === 'wide' ? 'compact' : 'wide'));
                }}
                className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-amber-300 cursor-pointer"
              >
                Ring: {baseRingPx}px
              </button>
            </div>
          </div>

          <div
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            }}
            onMouseLeave={() => setCursorHovering(false)}
            className={`relative rounded-xl border p-6 min-h-[250px] flex flex-col justify-between overflow-hidden cursor-none select-none transition-colors ${themeStyles} ${fontClass}`}
          >
            {/* Interactive Dual-Ring Cursor */}
            <div
              style={{
                transform: `translate3d(${cursorPos.x - activeRingPx / 2}px, ${
                  cursorPos.y - activeRingPx / 2
                }px, 0)`,
                width: activeRingPx,
                height: activeRingPx,
              }}
              className={`pointer-events-none absolute top-0 left-0 rounded-full border transition-all duration-100 flex items-center justify-center ${
                cursorHovering ? 'border-amber-300 bg-amber-400/15' : 'border-amber-400/80'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" />
            </div>

            <div className="flex items-center justify-between text-xs font-mono opacity-70">
              <span>Move mouse &amp; hover targets below</span>
              <span>{demoFont === 'mono' ? 'DM Mono' : demoFont === 'serif' ? 'Editorial Serif' : 'Syne UI'}</span>
            </div>

            <div className="space-y-2.5 max-w-md text-left">
              <h4 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Aman Kumar
              </h4>
              <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                Front-end developer focused on fluid typography, custom micro-interactions, and clean layout systems.
              </p>
              <div className="flex items-center gap-2 pt-1">
                {['Explore Work', 'Contact Me'].map((cta) => (
                  <button
                    key={cta}
                    type="button"
                    onMouseEnter={() => setCursorHovering(true)}
                    onMouseLeave={() => setCursorHovering(false)}
                    onClick={() => playUiPing(1840, 0.05)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-transform active:scale-95 cursor-none ${
                      demoTheme === 'paper'
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-black border-white'
                    }`}
                  >
                    {cta}
                  </button>
                ))}
              </div>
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

    // 3. GitHub Profile README Live Editable Studio
    if (projectKey.includes('readme') || project.name.toLowerCase() === 'amankrraj') {
      const lines = readmeDraft.split('\n');

      return (
        <div className="w-full h-full bg-zinc-950 p-5 sm:p-6 flex flex-col justify-between text-zinc-100 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2 font-mono text-sm font-bold">
              <FileCode2 className="w-4 h-4 text-emerald-400" />
              <span>Amankrraj / README.md</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  playUiPop();
                  setReadmeBadgeInternship((v) => !v);
                }}
                className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                  readmeBadgeInternship
                    ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                }`}
              >
                +Internships Badge
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiPop();
                  setReadmeBadgeOpenSource((v) => !v);
                }}
                className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                  readmeBadgeOpenSource
                    ? 'bg-sky-950/70 border-sky-500/50 text-sky-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                }`}
              >
                +OSS Badge
              </button>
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
                Edit Markdown
              </button>
            </div>
          </div>

          {readmeMode === 'preview' ? (
            <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-5 space-y-3 text-left my-auto">
              <div className="flex flex-wrap items-center gap-2">
                {readmeBadgeInternship && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[11px] font-mono text-emerald-300">
                    Open for Internships
                  </span>
                )}
                {readmeBadgeOpenSource && (
                  <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/40 text-[11px] font-mono text-sky-300">
                    Open Source Builder
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                {lines.map((line, i) => {
                  const trimmed = line.trim();
                  if (!trimmed) return <div key={i} className="h-1" />;
                  if (trimmed.startsWith('# ')) {
                    return (
                      <h4 key={i} className="text-xl font-bold text-white">
                        {trimmed.slice(2)}
                      </h4>
                    );
                  }
                  if (trimmed.startsWith('## ')) {
                    return (
                      <div key={i} className="pt-2 border-t border-zinc-800 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        {trimmed.slice(3)}
                      </div>
                    );
                  }
                  if (trimmed.startsWith('- ')) {
                    return (
                      <div key={i} className="text-xs text-zinc-300 flex items-start gap-2 pl-1">
                        <span className="text-emerald-400">•</span>
                        <span>{trimmed.slice(2)}</span>
                      </div>
                    );
                  }
                  return (
                    <p key={i} className="text-xs font-mono text-emerald-300">
                      {trimmed}
                    </p>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2 my-auto">
              <textarea
                value={readmeDraft}
                onChange={(e) => setReadmeDraft(e.target.value)}
                rows={9}
                aria-label="Edit README markdown"
                className="w-full rounded-xl bg-black border border-zinc-800 focus:border-emerald-500 focus:outline-none p-4 text-xs font-mono text-emerald-300 leading-relaxed resize-none"
              />
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Live edits reflect immediately in Rendered tab</span>
                <button
                  type="button"
                  onClick={() => {
                    playUiPop();
                    setReadmeDraft(DEFAULT_README_TEXT);
                  }}
                  className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                >
                  Reset Default
                </button>
              </div>
            </div>
          )}
        </div>
      );
    }

    // 4. Nimbus Weather (City + Unit + Interactive 5-day forecast)
    if (projectKey.includes('weather') && !projectKey.includes('info')) {
      const cityData = {
        Bihta: {
          days: [
            { day: 'Mon', tempC: 28, condition: 'Partly Cloudy', humidity: 62, wind: 12, rain: '15%' },
            { day: 'Tue', tempC: 30, condition: 'Clear Sun', humidity: 54, wind: 10, rain: '5%' },
            { day: 'Wed', tempC: 27, condition: 'Breezy Clouds', humidity: 68, wind: 18, rain: '25%' },
            { day: 'Thu', tempC: 26, condition: 'Light Shower', humidity: 78, wind: 14, rain: '65%' },
            { day: 'Fri', tempC: 29, condition: 'Bright & Warm', humidity: 58, wind: 11, rain: '10%' },
          ],
        },
        Patna: {
          days: [
            { day: 'Mon', tempC: 30, condition: 'Sunny & Clear', humidity: 58, wind: 15, rain: '5%' },
            { day: 'Tue', tempC: 31, condition: 'Warm Sunshine', humidity: 52, wind: 13, rain: '5%' },
            { day: 'Wed', tempC: 29, condition: 'Scattered Clouds', humidity: 61, wind: 16, rain: '20%' },
            { day: 'Thu', tempC: 28, condition: 'Evening Breeze', humidity: 66, wind: 19, rain: '30%' },
            { day: 'Fri', tempC: 30, condition: 'Golden Clear', humidity: 55, wind: 12, rain: '10%' },
          ],
        },
        Delhi: {
          days: [
            { day: 'Mon', tempC: 25, condition: 'Hazy Sun', humidity: 68, wind: 10, rain: '10%' },
            { day: 'Tue', tempC: 24, condition: 'Cool Morning', humidity: 64, wind: 14, rain: '10%' },
            { day: 'Wed', tempC: 23, condition: 'Light Mist', humidity: 74, wind: 8, rain: '20%' },
            { day: 'Thu', tempC: 26, condition: 'Clear Afternoon', humidity: 55, wind: 12, rain: '5%' },
            { day: 'Fri', tempC: 25, condition: 'Mild Breeze', humidity: 60, wind: 11, rain: '5%' },
          ],
        },
      };
      const days = cityData[weatherCity].days;
      const activeDay = days[selectedDayIdx] || days[0];
      const toDisplay = (c: number) => (tempUnit === 'C' ? c : Math.round((c * 9) / 5 + 32));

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
            <div className="text-left">
              <div className="text-zinc-400 text-xs font-mono">
                {activeDay.day} Forecast · OpenWeather Sync
              </div>
              <h4 className="text-2xl font-bold text-white">{weatherCity}, India</h4>
              <div className="flex items-baseline gap-2.5 mt-2 tabular-nums">
                <span className="text-5xl font-extrabold tracking-tight text-white">
                  {toDisplay(activeDay.tempC)}°
                </span>
                <span className="text-lg text-sky-300 font-medium">{activeDay.condition}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 tabular-nums text-left">
              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px] font-mono">Humidity</div>
                <div className="text-base font-bold text-white mt-1">{activeDay.humidity}%</div>
                <div className="text-[10px] text-sky-400">Dew comfort</div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px] font-mono">Wind</div>
                <div className="text-base font-bold text-white mt-1">{activeDay.wind} km/h</div>
                <div className="text-[10px] text-emerald-400">ENE Breeze</div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px] font-mono">Rain</div>
                <div className="text-base font-bold text-white mt-1">{activeDay.rain}</div>
                <div className="text-[10px] text-amber-300">Precip prob.</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 pt-3 border-t border-sky-900/40 text-center font-mono text-xs tabular-nums">
            {days.map((d, idx) => (
              <button
                key={d.day}
                type="button"
                onClick={() => {
                  playUiPop();
                  setSelectedDayIdx(idx);
                }}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  selectedDayIdx === idx
                    ? 'bg-sky-600/30 border-sky-400 text-white'
                    : 'bg-zinc-900/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="text-zinc-400 text-[10px]">{d.day}</div>
                <CloudSun className="w-4 h-4 mx-auto my-1 text-amber-400" />
                <div className="font-bold text-white">{toDisplay(d.tempC)}°</div>
              </button>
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
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={triggerAudioFingerprintScan}
                disabled={isAudioScanning}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAudioScanning ? 'Listening...' : 'Identify Audio'}</span>
              </button>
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
              {isAudioScanning
                ? 'Analyzing Chroma Fingerprints & Peak Harmonics...'
                : 'Real-Time Web Audio Fast Fourier Transform (FFT) · 2048 Frequency Bins'}
            </div>
            <div className="flex items-end justify-center gap-1.5 h-28 max-w-lg mx-auto">
              {audioBars.map((h, idx) => (
                <div
                  key={idx}
                  className={`w-3 rounded-t transition-all duration-150 ${
                    isAudioScanning
                      ? 'bg-gradient-to-t from-emerald-600 via-cyan-400 to-white'
                      : 'bg-gradient-to-t from-purple-700 via-fuchsia-500 to-cyan-400'
                  }`}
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
            <span className="text-xs text-emerald-300 font-bold shrink-0">
              {isAudioScanning ? 'SCANNING' : 'MATCH FOUND'}
            </span>
          </div>
        </div>
      );
    }

    // 6. Diet & Hydration Mobile App
    if (projectKey.includes('diet') || projectKey.includes('qpp') || projectKey.includes('nutrition')) {
      const caloriePct = Math.min(100, Math.round((caloriesBurnedOrLogged / 1900) * 100));
      const logMeal = (kcal: number, p: number, c: number, f: number) => {
        playUiPop();
        setCaloriesLogged((prev) => Math.min(3500, prev + kcal));
        setMacros((prev) => ({ protein: prev.protein + p, carbs: prev.carbs + c, fats: prev.fats + f }));
      };

      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-teal-950/20 to-black p-6 flex flex-col justify-between text-white font-sans gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-800/40 pb-3">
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
                  setCaloriesLogged(0);
                  setMacros({ protein: 0, carbs: 0, fats: 0 });
                }}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
              >
                Reset Day
              </button>
              <button
                type="button"
                onClick={() => {
                  setWaterDrunk((prev) => {
                    const next = Math.min(3500, prev + 250);
                    if (prev < 2500 && next >= 2500) {
                      playVictoryFanfare(0.11);
                    } else {
                      playUiPop();
                    }
                    return next;
                  });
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
                  style={{ transform: `rotate(${(Math.min(2500, waterDrunk) / 2500) * 360}deg)` }}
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

            <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-mono">Daily Calories</span>
                <span className="font-bold text-amber-300">{caloriesBurnedOrLogged} / 1,900 kcal</span>
              </div>
              <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                <div className="bg-amber-400 h-full rounded-full transition-all duration-300" style={{ width: `${caloriePct}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono text-zinc-400 pt-1">
                <div>Protein: <span className="text-white font-bold">{macros.protein}g</span></div>
                <div>Carbs: <span className="text-white font-bold">{macros.carbs}g</span></div>
                <div>Fats: <span className="text-white font-bold">{macros.fats}g</span></div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-teal-900/40 text-xs">
            <span className="text-zinc-400 font-mono">Quick Meal Log:</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => logMeal(380, 16, 52, 10)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
              >
                + Oats Bowl (380 kcal)
              </button>
              <button
                type="button"
                onClick={() => logMeal(620, 28, 76, 18)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
              >
                + Balanced Thali (620 kcal)
              </button>
              <button
                type="button"
                onClick={() => logMeal(240, 24, 18, 5)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
              >
                + Protein Shake (240 kcal)
              </button>
            </div>
          </div>
        </div>
      );
    }

    // 7. Breath Mirror (Interactive Multi-Cadence Timer)
    if (projectKey.includes('breath') || projectKey.includes('mirror') || projectKey.includes('relax')) {
      const [inhaleLen, holdLen, exhaleLen] =
        breathMode === '4-7-8' ? [4, 7, 8] : breathMode === '3-3-3' ? [3, 3, 3] : [4, 4, 4];
      const phase =
        breathTick < inhaleLen
          ? 'Inhale'
          : breathTick < inhaleLen + holdLen
          ? 'Hold'
          : 'Exhale';
      const secLeft =
        phase === 'Inhale'
          ? inhaleLen - breathTick
          : phase === 'Hold'
          ? inhaleLen + holdLen - breathTick
          : inhaleLen + holdLen + exhaleLen - breathTick;
      const scaleClass = phase === 'Inhale' ? 'scale-110' : phase === 'Hold' ? 'scale-110' : 'scale-90';

      return (
        <div className="w-full h-full bg-black p-6 flex flex-col justify-between text-white font-mono text-center gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3 text-left">
            <div className="flex items-center gap-2">
              <Wind className="w-5 h-5 text-sky-400" />
              <span className="font-bold text-base font-sans">Breath Mirror Zen Exercise</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(['4-4-4', '4-7-8', '3-3-3'] as const).map((cadence) => (
                <button
                  key={cadence}
                  type="button"
                  onClick={() => {
                    playUiPop();
                    setBreathMode(cadence);
                  }}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    breathMode === cadence
                      ? 'bg-sky-500 text-black font-bold'
                      : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white'
                  }`}
                >
                  {cadence}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  setBreathRunning((v) => !v);
                }}
                className="px-3 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-sky-300 cursor-pointer"
              >
                {breathRunning ? 'Pause' : 'Resume'}
              </button>
            </div>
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
              Active cadence: <span className="text-sky-300 font-semibold">{breathMode}</span> — inhale for{' '}
              {inhaleLen}s, hold {holdLen}s, and exhale for {exhaleLen}s.
            </p>
          </div>
        </div>
      );
    }

    // 8. Weather Info / Python Data Notebook Sandbox
    if (projectKey.includes('weather-info') || projectKey.includes('jupyter') || projectKey.includes('data')) {
      const datasets = {
        monsoon: {
          title: 'Bihta Monsoon Rainfall (mm)',
          code: 'plot_monsoon_stats(df, region="Bihta", smooth=True)',
          mean: '148.4 mm',
          peak: '218.0 mm',
          r2: '0.94',
          bars: [38, 55, 84, 96, 72, 46, 30],
          labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          accent: 'from-amber-600 via-amber-400 to-yellow-200',
        },
        temperature: {
          title: 'Mean Surface Temperature (°C)',
          code: 'sns.lineplot(data=df, x="month", y="temp_c")',
          mean: '28.2 °C',
          peak: '36.8 °C',
          r2: '0.91',
          bars: [92, 86, 78, 74, 65, 52, 44],
          labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          accent: 'from-rose-600 via-orange-400 to-amber-300',
        },
        humidity: {
          title: 'Relative Humidity Index (%)',
          code: 'df.groupby("month")["humidity"].mean().plot()',
          mean: '69.5 %',
          peak: '88.0 %',
          r2: '0.89',
          bars: [64, 82, 88, 84, 71, 58, 54],
          labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          accent: 'from-cyan-600 via-sky-400 to-teal-200',
        },
      };
      const activeDs = datasets[notebookDataset];

      return (
        <div className="w-full h-full bg-zinc-950 p-6 flex flex-col justify-between text-zinc-100 font-mono gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-base font-sans">weather_eda.ipynb · Python 3.11</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(['monsoon', 'temperature', 'humidity'] as const).map((ds) => (
                <button
                  key={ds}
                  type="button"
                  onClick={() => {
                    playUiPop();
                    setNotebookDataset(ds);
                  }}
                  className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                    notebookDataset === ds
                      ? 'bg-amber-400 text-black font-bold'
                      : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white'
                  }`}
                >
                  {ds}
                </button>
              ))}
              <button
                type="button"
                onClick={triggerNotebookRun}
                disabled={isRunningCell}
                className="px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <Play className="w-3 h-3 fill-black" />
                <span>{isRunningCell ? 'Running...' : 'Run Cell'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-black border border-zinc-800 p-3.5 text-left text-xs space-y-1.5">
            <div className="flex items-center justify-between text-zinc-500">
              <span>In [{isRunningCell ? '*' : cellRunCount}]:</span>
              <span>Kernel: Python (Pyodide Sim)</span>
            </div>
            <div className="text-amber-300 truncate">{activeDs.code}</div>
          </div>

          <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-4 space-y-3 my-auto">
            <div className="flex items-center justify-between text-xs">
              <span className="font-sans font-semibold text-white">{activeDs.title}</span>
              <span className="text-emerald-400 font-bold tabular-nums">r² = {activeDs.r2}</span>
            </div>
            <div className="flex items-end justify-between gap-2 h-28 pt-2">
              {activeDs.bars.map((val, idx) => (
                <div key={activeDs.labels[idx]} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div
                    className={`w-full max-w-[34px] rounded-t bg-gradient-to-t transition-all duration-300 ${activeDs.accent}`}
                    style={{ height: isRunningCell ? '12%' : `${val}%` }}
                  />
                  <span className="text-[10px] text-zinc-400">{activeDs.labels[idx]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs tabular-nums text-left">
            <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
              <div className="text-[10px] text-zinc-400">Mean</div>
              <div className="font-bold text-white">{activeDs.mean}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
              <div className="text-[10px] text-zinc-400">Peak</div>
              <div className="font-bold text-amber-300">{activeDs.peak}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
              <div className="text-[10px] text-zinc-400">Executions</div>
              <div className="font-bold text-emerald-300">#{cellRunCount}</div>
            </div>
          </div>
        </div>
      );
    }

    // 9. CLI Calculator (Safe Evaluator + Interactive Keypad + Presets)
    if (projectKey.includes('calculator') || projectKey.includes('calc')) {
      const keypad = ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+'];
      return (
        <div className="w-full h-full bg-zinc-950 p-6 flex flex-col justify-between text-emerald-400 font-mono gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-base font-sans">CLI Calculator Sandbox</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {['128 * 8', 'sqrt(256)', '(45 + 15) / 3', '2 ^ 10'].map((expr) => (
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

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 my-auto items-stretch">
            <div className="sm:col-span-7 bg-black/80 rounded-xl p-4 border border-zinc-900 space-y-1.5 text-xs text-left tabular-nums flex flex-col justify-between min-h-[180px]">
              <div className="space-y-1.5">
                <div className="text-zinc-500">aman@arch:~/calc$ ./calc</div>
                {calcHistory.map((line, i) => (
                  <div key={i} className="text-zinc-200">
                    {line}
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-zinc-900 text-emerald-400 truncate">
                &gt;&gt; {calcInput || '_'}
              </div>
            </div>

            <div className="sm:col-span-5 grid grid-cols-4 gap-1.5">
              {keypad.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === 'C') {
                      playUiPop();
                      setCalcInput('');
                    } else {
                      playUiClick();
                      setCalcInput((prev) => `${prev}${key}`);
                    }
                  }}
                  className={`py-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    key === 'C'
                      ? 'bg-rose-950/50 border-rose-800/60 text-rose-300 hover:bg-rose-900/60'
                      : ['/', '*', '-', '+'].includes(key)
                      ? 'bg-zinc-900 border-zinc-700 text-emerald-300 hover:bg-zinc-800'
                      : 'bg-zinc-900/70 border-zinc-800 text-white hover:bg-zinc-800'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCalcSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">&gt;&gt;</span>
              <input
                type="text"
                value={calcInput}
                onChange={(e) => setCalcInput(e.target.value)}
                placeholder="Type math expression (e.g. sqrt(256) + 12)..."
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

    // 10. Interactive Repository & Code Playground (Dynamic fallback for any synced GitHub repo)
    const sampleSnippet = `// ${project.name} (${project.language || 'Web'})
export const projectMeta = {
  repo: "${project.name}",
  owner: "Amankrraj",
  stack: ${JSON.stringify(project.topics?.slice(0, 3) || ['web', 'frontend'])},
  status: "production-ready"
};`;

    return (
      <div className="w-full h-full bg-zinc-950 p-6 flex flex-col justify-between text-zinc-200 font-sans gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Laptop className="w-5 h-5 text-zinc-400" />
            <span className="font-bold text-base">{project.title || project.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!hasStarredSandbox) {
                  playUiPing(1760, 0.06);
                  setSandboxStars((s) => s + 1);
                  setHasStarredSandbox(true);
                } else {
                  playUiPop();
                  setSandboxStars((s) => Math.max(0, s - 1));
                  setHasStarredSandbox(false);
                }
              }}
              className={`px-2.5 py-1 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors ${
                hasStarredSandbox
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${hasStarredSandbox ? 'fill-amber-300 text-amber-300' : ''}`} />
              <span>{hasStarredSandbox ? 'Starred' : 'Star'}</span>
              <span className="tabular-nums text-zinc-400">({sandboxStars})</span>
            </button>
            <span className="text-xs font-mono text-zinc-400">{project.language || 'Web'}</span>
          </div>
        </div>

        {/* File Tree Tabs */}
        <div className="flex items-center gap-1.5 text-xs font-mono">
          {(
            [
              { id: 'readme', label: 'README.md' },
              { id: 'code', label: `main.${project.language === 'Python' ? 'py' : 'ts'}` },
              { id: 'preview', label: 'Live Output' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playUiClick();
                setRepoFileTab(tab.id);
              }}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                repoFileTab === tab.id
                  ? 'bg-white text-black border-white font-bold'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="my-auto text-left">
          {repoFileTab === 'readme' ? (
            <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2.5">
              <div className="text-xs text-zinc-400 font-mono">Overview · {project.name}</div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {project.detailedDescription || project.description}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(project.topics || []).slice(0, 5).map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded bg-black border border-zinc-800 text-[11px] font-mono text-zinc-300">
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          ) : repoFileTab === 'code' ? (
            <pre className="p-4 rounded-xl bg-black border border-zinc-800 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
              {sampleSnippet}
            </pre>
          ) : (
            <div className="p-4 rounded-xl bg-black border border-zinc-800 space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between text-emerald-400">
                <span>✓ Build ready · {project.language || 'Web'}</span>
                <span>{project.updatedAt || 'Latest'}</span>
              </div>
              <div className="text-zinc-300">
                Deployed endpoint:{' '}
                <span className="text-white underline break-all">{project.liveUrl || project.repoUrl}</span>
              </div>
              <div className="text-zinc-400">
                Highlights: {(project.highlights || []).slice(0, 2).join(' · ')}
              </div>
            </div>
          )}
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
            <span className="truncate">{normalizedLiveUrl || project.repoUrl}</span>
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span>
                  {frameStatus === 'blocked'
                    ? 'External host may restrict iframe embedding — open live tab or test the Interactive Demo'
                    : frameStatus === 'loading'
                    ? 'Connecting to live deployment...'
                    : 'Live deployment connected'}
                </span>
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

              {frameStatus === 'blocked' && (
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-300">
                    If this host blocks framing inside a preview window, switch to the local interactive sandbox or open directly.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playUiClick();
                        setModalTab('demo');
                      }}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-600 cursor-pointer whitespace-nowrap"
                    >
                      Interactive Demo
                    </button>
                    <a
                      href={normalizedLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playUiPing()}
                      className="px-2.5 py-1 rounded bg-white text-black font-semibold hover:bg-zinc-200 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Live</span>
                    </a>
                  </div>
                </div>
              )}

              <div className="flex-1 flex items-center justify-center bg-zinc-900/50 rounded-xl border border-zinc-800 overflow-hidden p-2 relative">
                <iframe
                  src={normalizedLiveUrl}
                  title={`${project.title} live preview`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onLoad={() => setFrameStatus('loaded')}
                  onError={() => setFrameStatus('blocked')}
                  className={`h-[360px] rounded-lg bg-white border border-zinc-700 transition-all duration-200 ${
                    viewportMode === 'mobile' ? 'w-[360px]' : 'w-full'
                  }`}
                />
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-5 text-left">
              <div>
                <h5 className="text-xl font-bold text-white">
                  {project.title || project.name}
                </h5>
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
            <h4 id="preview-modal-title" className="font-semibold text-white text-sm">
              {project.title || project.name}
            </h4>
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
              href={normalizedLiveUrl || project.repoUrl}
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
