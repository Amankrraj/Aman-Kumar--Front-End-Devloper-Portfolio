import React, { useState } from 'react';
import {
  Code2,
  Cpu,
  Smartphone,
  Layers,
  Terminal,
  Palette,
  FileCode2,
  Atom,
  Wind,
  ShieldCheck,
  GitBranch,
  Zap,
  Layout,
  Network,
  Binary,
  Database,
  Globe,
  Sparkles,
} from 'lucide-react';
import { skillsData } from '../data/portfolioData';
import { playUiClick, playUiPop } from '../utils/audioFeedback';

const renderSkillIcon = (iconName: string) => {
  const cls = 'w-4 h-4';
  switch (iconName) {
    case 'palette':
      return <Palette className={cls} />;
    case 'file-code':
      return <FileCode2 className={cls} />;
    case 'atom':
      return <Atom className={cls} />;
    case 'wind':
      return <Wind className={cls} />;
    case 'shield-check':
      return <ShieldCheck className={cls} />;
    case 'git-branch':
      return <GitBranch className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'smartphone':
      return <Smartphone className={cls} />;
    case 'layout':
      return <Layout className={cls} />;
    case 'network':
      return <Network className={cls} />;
    case 'cpu':
      return <Cpu className={cls} />;
    case 'binary':
      return <Binary className={cls} />;
    case 'database':
      return <Database className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'code':
    default:
      return <Code2 className={cls} />;
  }
};

export const SkillsSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [onlyStrongest, setOnlyStrongest] = useState(false);
  const [selectedSkillName, setSelectedSkillName] = useState<string | null>(null);

  const currentCategory = skillsData[activeTab];
  const visibleSkills = onlyStrongest
    ? currentCategory.skills.filter((s) => s.percent >= 85)
    : currentCategory.skills;

  const avgProficiency = Math.round(
    currentCategory.skills.reduce((sum, s) => sum + s.percent, 0) /
      Math.max(1, currentCategory.skills.length)
  );

  return (
    <section id="skills" className="py-16 sm:py-20 bg-black border-b border-zinc-900 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-6 border-b border-zinc-800">
          <div className="space-y-1.5 text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Cpu className="w-3.5 h-3.5 text-zinc-400" />
              <span>Skills & Stack</span>
              <span className="text-zinc-600">·</span>
              <span className="tabular-nums text-zinc-300">{avgProficiency}% avg</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Technologies & Tools
            </h2>
            <p className="text-sm text-zinc-400 max-w-xl">
              Languages, frameworks, and core computer science subjects studied during BCA at G.J. College Rambagh Bihta.
            </p>
          </div>

          {/* Tab buttons + Strongest filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {skillsData.map((cat, idx) => (
              <button
                key={cat.category}
                type="button"
                onClick={() => {
                  playUiPop();
                  setActiveTab(idx);
                  setSelectedSkillName(null);
                }}
                id={`skills-tab-${idx}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === idx
                    ? 'bg-white text-black font-semibold'
                    : 'bg-zinc-950 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-zinc-800'
                }`}
              >
                {cat.category}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setOnlyStrongest((prev) => !prev);
              }}
              id="skills-filter-strongest-btn"
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                onlyStrongest
                  ? 'bg-zinc-200 text-black font-semibold'
                  : 'bg-zinc-950 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-zinc-800'
              }`}
              title="Toggle 85%+ proficiency filter"
            >
              <Sparkles className="w-3 h-3" />
              <span>85%+</span>
            </button>
          </div>
        </div>

        {/* Active Skills Display Grid */}
        {visibleSkills.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleSkills.map((skill) => {
              const isSelected = selectedSkillName === skill.name;
              return (
                <button
                  key={skill.name}
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setSelectedSkillName(isSelected ? null : skill.name);
                  }}
                  className={`p-4 rounded-xl bg-zinc-950 border transition-colors flex flex-col justify-between text-left cursor-pointer ${
                    isSelected
                      ? 'border-zinc-500 ring-1 ring-zinc-600/50'
                      : 'border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
                        {renderSkillIcon(skill.icon)}
                      </div>
                      <span className="text-[11px] font-medium text-zinc-400">
                        {skill.level}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-white mb-2">
                      {skill.name}
                    </h4>
                  </div>

                  {/* Progress Bar & Percentage */}
                  <div className="space-y-1.5 pt-3 border-t border-zinc-900 w-full">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Proficiency</span>
                      <span className="text-zinc-200 font-semibold tabular-nums">{skill.percent}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                      <div
                        className="h-full bg-zinc-300 rounded-full transition-all duration-300"
                        style={{ width: `${skill.percent}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="p-8 rounded-xl bg-zinc-950 border border-zinc-800 text-center space-y-2">
            <p className="text-xs text-zinc-400">
              All coursework fundamentals in this category are currently between 75%–82%.
            </p>
            <button
              type="button"
              onClick={() => setOnlyStrongest(false)}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white cursor-pointer"
            >
              Show All Skills
            </button>
          </div>
        )}

        {/* Three focus areas */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 mb-3">
              <Smartphone className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-white mb-1">Responsive Front-End</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Mobile-first responsive interfaces tested on diverse mobile and desktop screen sizes without horizontal overflow.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 mb-3">
              <Layers className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-white mb-1">Component Architecture</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Clean modular React code, typed props, Tailwind styling, and reusable hooks without bloat.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 mb-3">
              <Terminal className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-white mb-1">CS Foundations</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              BCA curriculum grounding in C programming, Data Structures, Algorithms, DBMS, and Object-Oriented principles.
            </p>
          </div>
        </div>

      </div>
    </section>
  );
};
