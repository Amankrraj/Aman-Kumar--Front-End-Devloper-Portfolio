import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ExternalLink,
  Github,
  CloudSun,
  Music2,
  Droplets,
  Wind,
  Terminal,
  BarChart3,
  CheckCircle,
  RefreshCw,
  Lock,
  Smartphone,
  Laptop,
  Play,
  Pause,
  RotateCcw,
  Plus
} from 'lucide-react';
import { Project } from '../types';
import { playUiClick, playUiPing, playUiPop } from '../utils/audioFeedback';

interface ProjectPreviewModalProps {
  project: Project | null;
  onClose: () => void;
}

export const ProjectPreviewModal: React.FC<ProjectPreviewModalProps> = ({
  project,
  onClose,
}) => {
  // Modal interactive states
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [weatherCity, setWeatherCity] = useState<'Bihta' | 'Patna' | 'Delhi'>('Bihta');
  const [isAudioPlaying, setIsAudioPlaying] = useState(true);
  const [waterDrunk, setWaterDrunk] = useState(1850);
  const [calcInput, setCalcInput] = useState('');
  const [calcHistory, setCalcHistory] = useState<string[]>([
    '>> 1024 * 16 = 16384',
    '>> sqrt(1764) = 42',
    '>> 256 / 8 = 32',
  ]);
  const [activeTab, setActiveTab] = useState<'preview' | 'details'>('preview');

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!project) return null;

  const projectId = String(project.id || project.name).toLowerCase();

  // Handle terminal calculator submit
  const handleCalcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!calcInput.trim()) return;
    try {
      // Safe arithmetic evaluator for basic math expressions
      const sanitized = calcInput.replace(/[^0-9+\-*/().\s]/g, '');
      // eslint-disable-next-line no-eval
      const result = Function(`'use strict'; return (${sanitized})`)();
      setCalcHistory((prev) => [...prev, `>> ${calcInput} = ${result}`]);
      setCalcInput('');
      playUiPing();
    } catch {
      setCalcHistory((prev) => [...prev, `>> ${calcInput} = Error: Invalid syntax`]);
    }
  };

  // Render specific live interactive project simulation
  const renderInteractiveSimulation = () => {
    // 1. Nimbus Weather
    if (projectId.includes('weather') && !projectId.includes('info')) {
      const cityTemps = {
        Bihta: { tempC: 28, tempF: 82, condition: 'Partly Cloudy', humidity: 62, wind: 12 },
        Patna: { tempC: 30, tempF: 86, condition: 'Sunny & Clear', humidity: 58, wind: 15 },
        Delhi: { tempC: 25, tempF: 77, condition: 'Hazy Sun', humidity: 68, wind: 10 },
      };
      const current = cityTemps[weatherCity];
      const displayTemp = tempUnit === 'C' ? current.tempC : current.tempF;

      return (
        <div className="w-full h-full bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 p-6 flex flex-col justify-between text-white font-sans rounded-b-xl relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-sky-800/40 pb-3">
            <div className="flex items-center gap-2">
              <CloudSun className="w-5 h-5 text-amber-400" />
              <span className="font-bold tracking-tight text-base">Nimbus Weather</span>
              <span className="px-2 py-0.5 rounded bg-sky-950 border border-sky-800 text-[10px] text-sky-300 font-mono">
                Live App Preview
              </span>
            </div>

            {/* City & Unit controls */}
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg bg-zinc-900/80 p-0.5 border border-zinc-800 text-xs font-mono">
                {(['Bihta', 'Patna', 'Delhi'] as const).map((city) => (
                  <button
                    key={city}
                    onClick={() => {
                      playUiClick();
                      setWeatherCity(city);
                    }}
                    className={`px-2 py-1 rounded ${
                      weatherCity === city ? 'bg-sky-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>

              <div className="flex rounded-lg bg-zinc-900/80 p-0.5 border border-zinc-800 text-xs font-mono">
                <button
                  onClick={() => setTempUnit('C')}
                  className={`px-2 py-1 rounded ${tempUnit === 'C' ? 'bg-white text-black font-bold' : 'text-zinc-400'}`}
                >
                  °C
                </button>
                <button
                  onClick={() => setTempUnit('F')}
                  className={`px-2 py-1 rounded ${tempUnit === 'F' ? 'bg-white text-black font-bold' : 'text-zinc-400'}`}
                >
                  °F
                </button>
              </div>
            </div>
          </div>

          {/* Main Weather Display */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-auto py-4 items-center">
            <div>
              <div className="text-zinc-400 text-xs font-mono">Current Location</div>
              <h4 className="text-2xl font-bold text-white">{weatherCity}, Bihar, India</h4>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-5xl font-extrabold tracking-tight text-white">{displayTemp}°</span>
                <span className="text-xl text-sky-300 font-medium">{current.condition}</span>
              </div>
              <p className="text-xs text-zinc-400 mt-2 font-mono">
                Feels like {displayTemp + 2}° • Sunrise 05:42 AM • Sunset 06:18 PM
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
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

          {/* 5-day forecast cards */}
          <div className="grid grid-cols-5 gap-2 pt-3 border-t border-sky-900/40 text-center font-mono text-xs">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, idx) => (
              <div key={day} className="p-2 rounded-lg bg-zinc-900/60 border border-zinc-800/80">
                <div className="text-zinc-400 text-[10px]">{day}</div>
                <CloudSun className="w-4 h-4 mx-auto my-1 text-amber-400" />
                <div className="font-bold text-white">{28 + (idx % 3)}°</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 2. Song Identifier & Audio Spectrum
    if (projectId.includes('song') || projectId.includes('audio') || projectId.includes('sound')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-black via-zinc-950 to-purple-950 p-6 flex flex-col justify-between text-white font-mono rounded-b-xl relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-purple-800/40 pb-3">
            <div className="flex items-center gap-2">
              <Music2 className="w-5 h-5 text-purple-400" />
              <span className="font-bold text-base">Song Identifier & FFT Visualizer</span>
            </div>
            <button
              onClick={() => {
                playUiClick();
                setIsAudioPlaying(!isAudioPlaying);
              }}
              className="px-3 py-1 rounded-lg bg-purple-900/60 hover:bg-purple-800 border border-purple-700 text-xs text-white flex items-center gap-1.5 cursor-pointer"
            >
              {isAudioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isAudioPlaying ? 'Mute Visualizer' : 'Start Audio'}</span>
            </button>
          </div>

          {/* Audio Canvas Spectrum Simulator */}
          <div className="my-auto py-6">
            <div className="text-center text-xs text-zinc-400 mb-4">
              Real-Time Web Audio Fast Fourier Transform (FFT) • 2048 Frequency Bins
            </div>
            <div className="flex items-end justify-center gap-1.5 h-28 max-w-lg mx-auto">
              {[35, 60, 85, 45, 95, 75, 100, 65, 80, 50, 90, 70, 85, 40, 95, 60, 75, 55, 85, 45].map((h, idx) => (
                <div
                  key={idx}
                  className="w-3 rounded-t bg-gradient-to-t from-purple-700 via-fuchsia-500 to-cyan-400 transition-all duration-200"
                  style={{
                    height: isAudioPlaying ? `${h}%` : '8%',
                    opacity: isAudioPlaying ? 1 : 0.4,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Identification Results Card */}
          <div className="p-3 rounded-xl bg-zinc-900/90 border border-purple-800/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-600/30 border border-purple-500 flex items-center justify-center font-bold text-purple-300">
                ♫
              </div>
              <div>
                <div className="text-sm font-bold text-white">Midnight Echoes (Synthwave Mix)</div>
                <div className="text-[11px] text-zinc-400">Match Confidence: 98.4% • Key: A Minor • 124 BPM</div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-700 text-[10px] text-emerald-300 font-bold">
              MATCH FOUND
            </span>
          </div>
        </div>
      );
    }

    // 3. Diet & Hydration Mobile App
    if (projectId.includes('diet') || projectId.includes('qpp') || projectId.includes('nutrition')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-teal-950/20 to-black p-6 flex flex-col justify-between text-white rounded-b-xl relative overflow-hidden font-sans">
          <div className="flex items-center justify-between border-b border-teal-800/40 pb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-teal-400" />
              <span className="font-bold text-base">Diet & Hydration App (Android Kotlin)</span>
            </div>
            <button
              onClick={() => {
                playUiPop();
                setWaterDrunk((prev) => Math.min(3000, prev + 250));
              }}
              className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-black font-semibold text-xs flex items-center gap-1 cursor-pointer shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log +250 mL</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-auto py-4 items-center">
            {/* Water circular tracker */}
            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-teal-900/60 flex items-center gap-4">
              <div className="relative w-20 h-20 rounded-full border-4 border-teal-500/20 flex items-center justify-center">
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

            {/* Calorie log */}
            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 font-mono">Daily Calories</span>
                <span className="font-bold text-amber-300">1,420 / 1,900 kcal</span>
              </div>
              <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                <div className="bg-amber-400 h-full rounded-full" style={{ width: '74%' }} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono text-zinc-400 pt-1">
                <div>Protein: <span className="text-white font-bold">85g</span></div>
                <div>Carbs: <span className="text-white font-bold">140g</span></div>
                <div>Fats: <span className="text-white font-bold">42g</span></div>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between text-xs font-mono text-zinc-300">
            <span>Recent: Banana Oatmeal + Whey Protein</span>
            <span className="text-teal-400 font-semibold">+420 kcal logged</span>
          </div>
        </div>
      );
    }

    // 4. Breath Mirror
    if (projectId.includes('breath') || projectId.includes('mirror') || projectId.includes('relax')) {
      return (
        <div className="w-full h-full bg-black p-6 flex flex-col justify-between text-white rounded-b-xl relative overflow-hidden font-mono text-center">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3 text-left">
            <div className="flex items-center gap-2">
              <Wind className="w-5 h-5 text-sky-400" />
              <span className="font-bold text-base">Breath Mirror Zen Exercise</span>
            </div>
            <span className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-sky-300">
              4-4-4 Box Breathing
            </span>
          </div>

          <div className="my-auto py-8">
            <div className="relative w-36 h-36 mx-auto rounded-full bg-sky-500/10 border border-sky-400/40 flex items-center justify-center animate-pulse">
              <div className="w-24 h-24 rounded-full bg-sky-500/20 border border-sky-400 flex items-center justify-center shadow-[0_0_30px_rgba(56,189,248,0.3)]">
                <span className="text-sm font-bold text-white tracking-widest uppercase">Inhale</span>
              </div>
            </div>
            <p className="text-xs text-zinc-400 mt-6 max-w-sm mx-auto">
              Follow the rhythmic expansion. Inhale calmly through the nose for 4 seconds, hold, and release.
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-850 text-xs text-zinc-400">
            Session Time: 04:20 • Stress Index: Low • Restful State
          </div>
        </div>
      );
    }

    // 5. CLI Calculator
    if (projectId.includes('calculator') || projectId.includes('calc')) {
      return (
        <div className="w-full h-full bg-zinc-950 p-6 flex flex-col justify-between text-emerald-400 rounded-b-xl relative overflow-hidden font-mono border-t border-emerald-950">
          <div className="flex items-center justify-between border-b border-zinc-850 pb-3">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-base">CLI Calculator (C Terminal Emulator)</span>
            </div>
            <span className="text-xs text-zinc-500">GCC Compiler Ready</span>
          </div>

          {/* Terminal calculation history */}
          <div className="my-auto py-4 bg-black/80 rounded-xl p-4 border border-zinc-900 space-y-1.5 text-xs">
            <div className="text-zinc-500">aman@arch:~/calc$ ./calc</div>
            {calcHistory.map((line, i) => (
              <div key={i} className="text-zinc-200">
                {line}
              </div>
            ))}
          </div>

          {/* Terminal Input Form */}
          <form onSubmit={handleCalcSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">&gt;&gt;</span>
              <input
                type="text"
                value={calcInput}
                onChange={(e) => setCalcInput(e.target.value)}
                placeholder="Type expression (e.g. 512 * 8 or 45 + 10)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-emerald-300 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-xs cursor-pointer"
            >
              Compute
            </button>
          </form>
        </div>
      );
    }

    // 6. Generic / Other Repositories
    return (
      <div className="w-full h-full bg-zinc-950 p-6 flex flex-col justify-between text-zinc-200 rounded-b-xl relative overflow-hidden font-mono">
        <div className="flex items-center justify-between border-b border-zinc-850 pb-3">
          <div className="flex items-center gap-2">
            <Laptop className="w-5 h-5 text-zinc-400" />
            <span className="font-bold text-base">{project.title || project.name}</span>
          </div>
          <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-400">
            {project.language}
          </span>
        </div>

        <div className="my-auto py-4 space-y-3">
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
            <div className="text-xs text-zinc-400 mb-1 font-sans">Repository Overview</div>
            <p className="text-sm text-zinc-200 font-sans leading-relaxed">
              {project.detailedDescription || project.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
              <span className="text-zinc-500 block">Stars / Forks</span>
              <span className="font-bold text-white">★ {project.stars} • ⑂ {project.forks}</span>
            </div>
            <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
              <span className="text-zinc-500 block">Category</span>
              <span className="font-bold text-white capitalize">{project.category}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-500 border-t border-zinc-900 pt-3">
          <span>Synced from GitHub</span>
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white hover:underline flex items-center gap-1"
          >
            <span>View Source Code</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      {/* Modal Backdrop click listener */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Main Window Container */}
      <div
        id="project-preview-modal-container"
        className="relative z-10 w-full max-w-3xl rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl shadow-black overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Realistic Browser Window Top Header Chrome */}
        <div className="h-11 px-4 bg-zinc-900/95 border-b border-zinc-800 flex items-center justify-between gap-3 text-xs font-mono text-zinc-400 select-none">
          {/* Traffic Light Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-600 transition-colors cursor-pointer"
              title="Close Preview (Esc)"
            />
            <span className="w-3 h-3 rounded-full bg-amber-500/80" />
            <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
          </div>

          {/* Simulated Browser URL Bar */}
          <div className="flex-1 max-w-md mx-auto flex items-center gap-2 px-3 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300">
            <Lock className="w-3 h-3 text-emerald-400 flex-shrink-0" />
            <span className="truncate">
              https://{project.name.toLowerCase()}.app/preview
            </span>
            <span className="ml-auto text-[9px] text-zinc-500 uppercase font-bold">200 OK</span>
          </div>

          {/* Quick Actions (GitHub, External, Close) */}
          <div className="flex items-center gap-2">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playUiClick()}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors"
              title="Open GitHub Repo"
            >
              <Github className="w-3.5 h-3.5" />
            </a>

            <a
              href={project.liveUrl || project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playUiPing()}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors"
              title="Open in new window"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer ml-1"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewport Simulation Area */}
        <div className="flex-1 min-h-[380px] sm:min-h-[440px] relative overflow-y-auto">
          {renderInteractiveSimulation()}
        </div>

        {/* Modal Bottom Project Summary Bar */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-850 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 text-left w-full sm:w-auto">
            <div className="font-semibold text-white text-sm">{project.title || project.name}</div>
            <div className="text-zinc-400 line-clamp-1">{project.description}</div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-750 font-mono text-xs flex items-center gap-1.5 transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Source Code</span>
            </a>

            <a
              href={project.liveUrl || project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs flex items-center gap-1.5 transition-colors shadow"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Project Live</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
