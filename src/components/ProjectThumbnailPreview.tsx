import React from 'react';
import {
  CloudSun,
  Music2,
  Droplets,
  Wind,
  Terminal,
  BarChart3,
  Code2,
  Eye,
  Sparkles,
  Smartphone,
  ExternalLink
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
  const projectId = String(project.id || project.name).toLowerCase();

  // Render specific UI preview based on project identity
  const renderPreviewContent = () => {
    // 1. Nimbus Weather
    if (projectId.includes('weather') && !projectId.includes('info')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-slate-900 via-sky-950 to-zinc-950 p-2.5 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          {/* Subtle cloud glow */}
          <div className="absolute -top-6 -right-6 w-24 h-24 bg-sky-500/10 rounded-full blur-xl pointer-events-none" />

          {/* Top Bar */}
          <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400">
            <span className="flex items-center gap-1 text-sky-300 font-semibold">
              <CloudSun className="w-3 h-3 text-amber-400" />
              <span>Bihta, Patna</span>
            </span>
            <span className="bg-sky-950/80 border border-sky-800/60 px-1.5 py-0.5 rounded text-[8px] text-sky-200">
              Live API
            </span>
          </div>

          {/* Main Weather Metric */}
          <div className="flex items-center justify-between my-auto py-1">
            <div>
              <div className="text-xl font-bold tracking-tight text-white flex items-start leading-none">
                28<span className="text-xs text-sky-400 font-normal">°C</span>
              </div>
              <div className="text-[10px] text-sky-200/90 font-medium">Partly Cloudy</div>
            </div>
            <div className="text-right space-y-0.5 text-[8px] font-mono text-zinc-400">
              <div>Humidity: <span className="text-zinc-200">62%</span></div>
              <div>Wind: <span className="text-zinc-200">12 km/h</span></div>
            </div>
          </div>

          {/* Mini 4-Day Forecast Bar */}
          <div className="grid grid-cols-4 gap-1 pt-1 border-t border-sky-900/40 text-[8px] font-mono text-center">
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

    // 2. Song Identifier & Audio Spectrum
    if (projectId.includes('song') || projectId.includes('audio') || projectId.includes('sound')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-purple-950/40 to-black p-2.5 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          {/* Top Bar */}
          <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400">
            <span className="flex items-center gap-1 text-purple-300 font-semibold">
              <Music2 className="w-3 h-3 text-purple-400 animate-pulse" />
              <span>Audio Spectrum</span>
            </span>
            <span className="bg-purple-950/80 border border-purple-800/60 px-1.5 py-0.5 rounded text-[8px] text-purple-200">
              Web Audio
            </span>
          </div>

          {/* Equalizer Frequency Bars */}
          <div className="flex items-end justify-between gap-1 h-12 my-auto px-1 py-1">
            {[40, 75, 55, 90, 65, 85, 45, 95, 70, 80, 60, 88, 50, 78].map((h, i) => (
              <div
                key={i}
                className="w-full rounded-t bg-gradient-to-t from-purple-600 via-fuchsia-500 to-cyan-400 transition-all duration-300"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>

          {/* Bottom Track Identification Tag */}
          <div className="flex items-center justify-between pt-1 border-t border-purple-900/40 text-[8px] font-mono">
            <span className="text-zinc-400 truncate">Match: Ambient Beats 98%</span>
            <span className="text-emerald-400 font-semibold">● Live 44.1kHz</span>
          </div>
        </div>
      );
    }

    // 3. Diet & Hydration Mobile App
    if (projectId.includes('diet') || projectId.includes('qpp') || projectId.includes('nutrition')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-teal-950/30 to-black p-2.5 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          {/* Top Bar */}
          <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400">
            <span className="flex items-center gap-1 text-teal-300 font-semibold">
              <Smartphone className="w-3 h-3 text-teal-400" />
              <span>Android • Kotlin</span>
            </span>
            <span className="bg-teal-950/80 border border-teal-800/60 px-1.5 py-0.5 rounded text-[8px] text-teal-200">
              Mobile UI
            </span>
          </div>

          {/* Hydration Circular & Calorie Metric */}
          <div className="flex items-center justify-between my-auto py-1 gap-2">
            <div className="flex items-center gap-2">
              <div className="relative w-10 h-10 rounded-full border-2 border-teal-500/30 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-teal-400 border-t-transparent -rotate-45" />
                <Droplets className="w-4 h-4 text-teal-400" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">1,850 mL</div>
                <div className="text-[8px] text-zinc-400 font-mono">Goal: 2,500 mL</div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-bold text-amber-300">1,420 kcal</div>
              <div className="text-[8px] text-zinc-400 font-mono">480 kcal left</div>
            </div>
          </div>

          {/* Meal log chip */}
          <div className="bg-zinc-900/70 border border-zinc-800 rounded px-1.5 py-0.5 text-[8px] font-mono text-zinc-300 flex items-center justify-between">
            <span className="truncate">Breakfast: Oats & Fruits</span>
            <span className="text-teal-400 font-semibold">+380 kcal</span>
          </div>
        </div>
      );
    }

    // 4. Breath Mirror
    if (projectId.includes('breath') || projectId.includes('mirror') || projectId.includes('relax')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-black via-zinc-900 to-black p-2.5 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden">
          {/* Top Bar */}
          <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400">
            <span className="flex items-center gap-1 text-sky-300 font-semibold">
              <Wind className="w-3 h-3 text-sky-400" />
              <span>Breath Mirror</span>
            </span>
            <span className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-[8px] text-zinc-300">
              Zen Mode
            </span>
          </div>

          {/* Concentric Breathing Circle Graphic */}
          <div className="relative flex items-center justify-center my-auto py-1">
            <div className="w-14 h-14 rounded-full bg-sky-500/10 border border-sky-400/30 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-sky-500/20 border border-sky-400/50 flex items-center justify-center animate-pulse">
                <span className="text-[9px] font-mono text-white font-semibold">Inhale</span>
              </div>
            </div>
          </div>

          {/* Pacing text */}
          <div className="flex items-center justify-between pt-1 border-t border-zinc-800 text-[8px] font-mono text-zinc-400">
            <span>Box Breathing 4-4-4</span>
            <span className="text-sky-300">04:20 calm</span>
          </div>
        </div>
      );
    }

    // 5. Weather Info / Data Notebook
    if (projectId.includes('weather-info') || projectId.includes('jupyter') || projectId.includes('data')) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-950 via-zinc-900 to-black p-2.5 flex flex-col justify-between text-zinc-100 select-none relative overflow-hidden font-mono">
          {/* Top Bar */}
          <div className="flex items-center justify-between text-[9px] text-zinc-400">
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <BarChart3 className="w-3 h-3 text-amber-400" />
              <span>weather_eda.ipynb</span>
            </span>
            <span className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-[8px] text-zinc-300">
              Python 3.11
            </span>
          </div>

          {/* Simulated Code Cell & Chart */}
          <div className="my-auto py-1 space-y-1">
            <div className="text-[8px] text-zinc-400 bg-zinc-900/70 p-1 rounded border border-zinc-850 truncate">
              <span className="text-amber-400">In [4]:</span> plot_monsoon_stats(df)
            </div>
            {/* SVG line graph curve */}
            <div className="h-6 w-full flex items-end">
              <svg className="w-full h-6 stroke-amber-400 fill-amber-400/10" viewBox="0 0 100 24">
                <path
                  d="M0 20 Q 25 2, 50 14 T 100 4 L 100 24 L 0 24 Z"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>

          {/* Output Summary */}
          <div className="flex items-center justify-between pt-1 border-t border-zinc-800 text-[8px] text-zinc-400">
            <span>mean_temp: 28.2°C</span>
            <span className="text-emerald-400 font-semibold">r² = 0.94</span>
          </div>
        </div>
      );
    }

    // 6. CLI Calculator
    if (projectId.includes('calculator') || projectId.includes('calc')) {
      return (
        <div className="w-full h-full bg-zinc-950 p-2.5 flex flex-col justify-between text-emerald-400 select-none relative overflow-hidden font-mono border-t border-emerald-950">
          {/* Top Bar */}
          <div className="flex items-center justify-between text-[9px] text-zinc-400">
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <Terminal className="w-3 h-3 text-emerald-400" />
              <span>calc.c terminal</span>
            </span>
            <span className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-[8px] text-zinc-400">
              GCC v12
            </span>
          </div>

          {/* Terminal calculation output */}
          <div className="my-auto py-1 space-y-0.5 text-[8.5px] leading-tight">
            <div className="text-zinc-500">aman@arch:~/calc$ ./calc</div>
            <div className="text-zinc-300">&gt;&gt; 1024 * 16 = <span className="text-emerald-300 font-bold">16384</span></div>
            <div className="text-zinc-300">&gt;&gt; sqrt(1764) = <span className="text-emerald-300 font-bold">42</span></div>
            <div className="text-emerald-400 flex items-center">
              <span>&gt;&gt; 256 / 8 = 32</span>
              <span className="inline-block w-1.5 h-2.5 bg-emerald-400 ml-1 animate-pulse" />
            </div>
          </div>

          {/* Bottom status */}
          <div className="flex items-center justify-between pt-1 border-t border-zinc-900 text-[8px] text-zinc-500">
            <span>Status: 0 errors</span>
            <span className="text-zinc-400">Memory: 2.1 MB</span>
          </div>
        </div>
      );
    }

    // Generic / GitHub Repositories
    return (
      <div className="w-full h-full bg-zinc-950 p-2.5 flex flex-col justify-between text-zinc-200 select-none relative overflow-hidden font-mono">
        <div className="flex items-center justify-between text-[9px] text-zinc-400">
          <span className="flex items-center gap-1 text-zinc-300 font-semibold truncate">
            <Code2 className="w-3 h-3 text-zinc-400" />
            <span>{project.name}</span>
          </span>
          <span className="bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-[8px] text-zinc-300">
            {project.language || 'Code'}
          </span>
        </div>

        <div className="my-auto py-1 space-y-1 text-[8.5px] text-zinc-400">
          <div className="text-zinc-500">git branch: <span className="text-zinc-300">main</span></div>
          <div className="bg-zinc-900/80 p-1.5 rounded border border-zinc-850 text-zinc-300 line-clamp-2 text-[8px]">
            {project.description}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-zinc-900 text-[8px] text-zinc-500">
          <span>★ {project.stars} stars</span>
          <span className="text-zinc-400">{project.topics?.[0] || 'active repo'}</span>
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={onOpenPreview}
      className="w-full rounded-lg bg-zinc-900/90 border border-zinc-800/90 overflow-hidden mb-3.5 shadow-md group/preview cursor-pointer transition-all duration-200 hover:border-zinc-700 hover:shadow-lg"
      title={`Click to preview how ${project.title || project.name} looks when opened`}
    >
      {/* Miniature Browser / Device Window Header Chrome */}
      <div className="h-6 px-2.5 bg-zinc-950 border-b border-zinc-850/80 flex items-center justify-between text-[10px] font-mono text-zinc-400 select-none">
        {/* Traffic Light Dots */}
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500/80" />
          <span className="w-2 h-2 rounded-full bg-amber-500/80" />
          <span className="w-2 h-2 rounded-full bg-emerald-500/80" />
        </div>

        {/* Small Address / App Label */}
        <div className="px-2 py-0.5 rounded bg-zinc-900/80 border border-zinc-800/60 text-[9px] text-zinc-400 truncate max-w-[150px]">
          {project.name.toLowerCase()}.app
        </div>

        {/* Quick Preview Badge on Hover */}
        <div className="flex items-center gap-1 text-[9px] text-zinc-400 group-hover/preview:text-white transition-colors">
          <Eye className="w-3 h-3 text-zinc-400 group-hover/preview:text-zinc-200" />
          <span className="hidden sm:inline">Preview</span>
        </div>
      </div>

      {/* Picture Stage: Aspect Ratio 16:9 for clean thumbnail display */}
      <div className="relative aspect-[16/9] w-full bg-black overflow-hidden">
        {renderPreviewContent()}

        {/* Hover Highlight Overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center gap-1.5 backdrop-blur-[1px] pointer-events-none">
          <span className="px-2.5 py-1 rounded-full bg-white text-black font-semibold text-[10px] font-mono shadow-xl flex items-center gap-1 transform scale-95 group-hover/preview:scale-100 transition-transform">
            <Eye className="w-3 h-3 text-black" />
            <span>Open UI View</span>
          </span>
        </div>
      </div>
    </div>
  );
};
