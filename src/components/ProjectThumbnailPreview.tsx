import React from 'react';
import {
  CloudSun,
  Music2,
  Droplets,
  Wind,
  Terminal,
  BarChart3,
  Code2,
  Play,
  Smartphone,
  ScanFace,
  LayoutTemplate,
  FileCode2,
} from 'lucide-react';
import { Project } from '../types';

interface ProjectThumbnailPreviewProps {
  project: Project;
  onOpenPreview?: () => void;
}

export const ProjectThumbnailPreview: React.FC<ProjectThumbnailPreviewProps> = ({
  project,
  onOpenPreview,
}) => {
  const projectKey = `${project.name} ${project.title} ${(project.topics || []).join(' ')}`.toLowerCase();

  const renderPreviewContent = () => {
    // 1. Face-Recognized (face-api.js real-time facial recognition)
    if (projectKey.includes('face')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-slate-900 to-cyan-950/60 p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden font-mono">
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
              <ScanFace className="w-3.5 h-3.5 text-cyan-400" />
              <span>face-api.js · 68pts</span>
            </span>
            <span className="text-[10px] text-emerald-300">98.6% match</span>
          </div>

          <div className="my-auto flex items-center justify-center gap-4">
            <div className="relative w-16 h-16 rounded-lg border border-cyan-400/60 bg-cyan-950/20 flex items-center justify-center">
              <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400" />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-400" />
              <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-400" />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-400" />
              <svg viewBox="0 0 48 48" className="w-11 h-11 text-cyan-300/90" aria-hidden="true">
                <ellipse cx="24" cy="24" rx="13" ry="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
                <circle cx="19" cy="20" r="1.6" fill="currentColor" />
                <circle cx="29" cy="20" r="1.6" fill="currentColor" />
                <path d="M24 21 L24 27 L21.5 28" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <path d="M18.5 32 Q24 35.5 29.5 32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </div>
            <div className="text-left space-y-1 text-[9px] text-zinc-300">
              <div className="text-white font-bold text-[10px]">ID: Aman Kumar</div>
              <div>Expression: Focused</div>
              <div className="text-cyan-300">TensorFlow.js WebGL</div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-cyan-900/40 text-[9px] text-zinc-400">
            <span>Descriptor 128-D</span>
            <span className="text-cyan-300">Interactive Demo</span>
          </div>
        </div>
      );
    }

    // 2. Personal Profile / Custom Cursor Portfolio
    if (projectKey.includes('profile') && !projectKey.includes('readme')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-black via-zinc-900 to-zinc-950 p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5 text-zinc-200 font-semibold">
              <LayoutTemplate className="w-3.5 h-3.5 text-amber-400" />
              <span>Syne · DM Mono</span>
            </span>
            <span className="text-[10px] text-zinc-400">Dual-Ring UI</span>
          </div>

          <div className="my-auto flex items-center justify-between gap-3 px-1">
            <div className="space-y-1 text-left">
              <div className="text-sm font-extrabold tracking-tight text-white">Aman Kumar</div>
              <div className="text-[10px] text-zinc-400">Front-End Developer · Editorial Layout</div>
            </div>
            <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
              <span className="w-9 h-9 rounded-full border border-amber-400/70 flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-white" />
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800 text-[9px] font-mono text-zinc-400">
            <span>Responsive Grid</span>
            <span className="text-amber-300">Test Cursor &amp; Themes</span>
          </div>
        </div>
      );
    }

    // 3. GitHub Profile README
    if (projectKey.includes('readme') || project.name.toLowerCase() === 'amankrraj') {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-zinc-900 to-emerald-950/30 p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden font-mono">
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
              <FileCode2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>README.md</span>
            </span>
            <span className="text-[10px] text-zinc-400">Markdown</span>
          </div>

          <div className="my-auto space-y-1.5 text-left text-[9.5px] bg-black/50 border border-zinc-800 rounded-lg p-2.5">
            <div className="text-white font-bold"># Hi, I&apos;m Aman Kumar</div>
            <div className="text-zinc-400">BCA Student · React &amp; Tailwind Builder</div>
            <div className="text-emerald-400">Stack: React · TypeScript · C++ · Git</div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800 text-[9px] text-zinc-400">
            <span>@Amankrraj</span>
            <span className="text-emerald-300">Preview Markdown</span>
          </div>
        </div>
      );
    }

    // 4. Nimbus Weather
    if (projectKey.includes('weather') && !projectKey.includes('info')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-slate-900 via-sky-950 to-zinc-950 p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5 text-sky-300 font-semibold">
              <CloudSun className="w-3.5 h-3.5 text-amber-400" />
              <span>Bihta, Patna</span>
            </span>
            <span className="text-[10px] text-sky-300">Weather API</span>
          </div>

          <div className="flex items-center justify-between my-auto py-1">
            <div>
              <div className="text-2xl font-bold tracking-tight text-white flex items-start leading-none tabular-nums">
                28<span className="text-xs text-sky-400 font-normal">°C</span>
              </div>
              <div className="text-[10px] text-sky-200/90 font-medium mt-0.5">Partly Cloudy</div>
            </div>
            <div className="text-right space-y-0.5 text-[9px] font-mono text-zinc-400 tabular-nums">
              <div>Humidity: <span className="text-zinc-200">62%</span></div>
              <div>Wind: <span className="text-zinc-200">12 km/h</span></div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 pt-1.5 border-t border-sky-900/40 text-[9px] font-mono text-center tabular-nums">
            {['Mon', 'Tue', 'Wed', 'Thu'].map((day, i) => (
              <div key={day} className="bg-zinc-900/60 rounded px-1 py-0.5">
                <span className="text-zinc-400 block">{day}</span>
                <span className="text-zinc-200 font-bold">{27 + i}°</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 5. Song Identifier & Audio Spectrum
    if (projectKey.includes('song') || projectKey.includes('audio') || projectKey.includes('sound')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-purple-950/40 to-black p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5 text-purple-300 font-semibold">
              <Music2 className="w-3.5 h-3.5 text-purple-400" />
              <span>Audio Spectrum</span>
            </span>
            <span className="text-[10px] text-purple-300">Web Audio FFT</span>
          </div>

          <div className="flex items-end justify-between gap-1 h-12 my-auto px-1 py-1">
            {[40, 75, 55, 90, 65, 85, 45, 95, 70, 80, 60, 88, 50, 78].map((h, i) => (
              <div
                key={i}
                className="w-full rounded-t bg-gradient-to-t from-purple-600 via-fuchsia-500 to-cyan-400"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-purple-900/40 text-[9px] font-mono">
            <span className="text-zinc-400 truncate">Match: Ambient Beats 98%</span>
            <span className="text-emerald-400 font-semibold">44.1kHz</span>
          </div>
        </div>
      );
    }

    // 6. Diet & Hydration Mobile App
    if (projectKey.includes('diet') || projectKey.includes('qpp') || projectKey.includes('nutrition')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-teal-950/30 to-black p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5 text-teal-300 font-semibold">
              <Smartphone className="w-3.5 h-3.5 text-teal-400" />
              <span>Android · Kotlin</span>
            </span>
            <span className="text-[10px] text-teal-300">Mobile UI</span>
          </div>

          <div className="flex items-center justify-between my-auto py-1 gap-2 tabular-nums">
            <div className="flex items-center gap-2">
              <div className="relative w-10 h-10 rounded-full border-2 border-teal-500/30 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-teal-400 border-t-transparent -rotate-45" />
                <Droplets className="w-4 h-4 text-teal-400" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">1,850 mL</div>
                <div className="text-[9px] text-zinc-400 font-mono">Goal: 2,500 mL</div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-bold text-amber-300">1,420 kcal</div>
              <div className="text-[9px] text-zinc-400 font-mono">480 left</div>
            </div>
          </div>

          <div className="bg-zinc-900/70 border border-zinc-800 rounded px-2 py-0.5 text-[9px] font-mono text-zinc-300 flex items-center justify-between">
            <span className="truncate">Breakfast: Oats &amp; Fruits</span>
            <span className="text-teal-400 font-semibold">+380 kcal</span>
          </div>
        </div>
      );
    }

    // 7. Breath Mirror
    if (projectKey.includes('breath') || projectKey.includes('mirror') || projectKey.includes('relax')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-black via-zinc-900 to-black p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5 text-sky-300 font-semibold">
              <Wind className="w-3.5 h-3.5 text-sky-400" />
              <span>Breath Mirror</span>
            </span>
            <span className="text-[10px] text-zinc-300">Zen Mode</span>
          </div>

          <div className="relative flex items-center justify-center my-auto py-1">
            <div className="w-14 h-14 rounded-full bg-sky-500/10 border border-sky-400/30 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-sky-500/20 border border-sky-400/50 flex items-center justify-center">
                <span className="text-[9px] font-mono text-white font-semibold">Inhale</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800 text-[9px] font-mono text-zinc-400">
            <span>Box Breathing 4-4-4</span>
            <span className="text-sky-300">Interactive Timer</span>
          </div>
        </div>
      );
    }

    // 8. Weather Info / Data Notebook
    if (projectKey.includes('weather-info') || projectKey.includes('jupyter') || projectKey.includes('data')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-zinc-900 to-black p-3 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden font-mono">
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
              <span>weather_eda.ipynb</span>
            </span>
            <span className="text-[10px] text-zinc-400">Python 3.11</span>
          </div>

          <div className="my-auto py-1 space-y-1">
            <div className="text-[9px] text-zinc-400 bg-zinc-900/70 p-1.5 rounded border border-zinc-800 truncate">
              <span className="text-amber-400">In [4]:</span> plot_monsoon_stats(df)
            </div>
            <div className="h-6 w-full flex items-end">
              <svg className="w-full h-6 stroke-amber-400 fill-amber-400/10" viewBox="0 0 100 24">
                <path d="M0 20 Q 25 2, 50 14 T 100 4 L 100 24 L 0 24 Z" strokeWidth="1.5" />
              </svg>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800 text-[9px] text-zinc-400 tabular-nums">
            <span>mean_temp: 28.2°C</span>
            <span className="text-emerald-400 font-semibold">r² = 0.94</span>
          </div>
        </div>
      );
    }

    // 9. CLI Calculator
    if (projectKey.includes('calculator') || projectKey.includes('calc')) {
      return (
        <div className="w-full h-full bg-zinc-950 p-3 flex flex-col justify-between text-emerald-400 select-none relative overflow-hidden font-mono">
          <div className="flex items-center justify-between text-[10px] text-zinc-400">
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              <span>calc.c terminal</span>
            </span>
            <span className="text-[10px] text-zinc-400">C / CLI</span>
          </div>

          <div className="my-auto py-1 space-y-0.5 text-[9.5px] leading-tight tabular-nums">
            <div className="text-zinc-500">aman@arch:~/calc$ ./calc</div>
            <div className="text-zinc-300">&gt;&gt; 1024 * 16 = <span className="text-emerald-300 font-bold">16384</span></div>
            <div className="text-emerald-400">&gt;&gt; 256 / 8 = 32</div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-zinc-900 text-[9px] text-zinc-500">
            <span>Live Evaluator</span>
            <span className="text-emerald-400">Try Expression</span>
          </div>
        </div>
      );
    }

    // Generic / GitHub Repositories
    return (
      <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-zinc-900 to-black p-3 flex flex-col justify-between text-zinc-200 select-none relative overflow-hidden font-mono">
        <div className="flex items-center justify-between text-[10px] text-zinc-400">
          <span className="flex items-center gap-1.5 text-zinc-200 font-semibold truncate">
            <Code2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="truncate">{project.name}</span>
          </span>
          <span className="text-[10px] text-zinc-400 shrink-0">
            {project.language || 'Web'}
          </span>
        </div>

        <div className="my-auto py-1 space-y-1.5 text-[9.5px] text-zinc-400 text-left">
          <div className="text-zinc-500">branch: <span className="text-zinc-300">main</span></div>
          <div className="bg-zinc-900/80 p-2 rounded border border-zinc-800 text-zinc-300 line-clamp-2 text-[9px] leading-relaxed font-sans">
            {project.description}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-zinc-900 text-[9px] text-zinc-500 tabular-nums">
          <span>★ {project.stars} stars</span>
          <span className="text-zinc-300">{project.liveUrl && !project.liveUrl.includes('github.com') ? 'Live Sandbox' : 'Inspect Demo'}</span>
        </div>
      </div>
    );
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenPreview?.();
      }}
      className="w-full text-left rounded-lg bg-zinc-900/90 border border-zinc-800 overflow-hidden mb-3.5 group/preview cursor-pointer transition-colors duration-200 hover:border-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white block"
      title={`Open interactive demo for ${project.title || project.name}`}
    >
      <div className="aspect-[16/9] w-full bg-black relative overflow-hidden">
        {renderPreviewContent()}

        <div className="absolute inset-0 bg-black/55 opacity-0 group-hover/preview:opacity-100 transition-opacity duration-150 flex items-center justify-center backdrop-blur-[1px]">
          <span className="px-3 py-1.5 rounded-lg bg-white text-black font-semibold text-xs flex items-center gap-1.5 shadow-lg">
            <Play className="w-3.5 h-3.5 fill-black" />
            <span>Launch Demo</span>
          </span>
        </div>
      </div>
    </button>
  );
};
