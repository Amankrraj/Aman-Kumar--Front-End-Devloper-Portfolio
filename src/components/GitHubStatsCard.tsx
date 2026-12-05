import React, { useEffect, useState, useMemo } from 'react';
import { Github, Star, GitFork, GitCommitHorizontal, FolderGit2, RefreshCw } from 'lucide-react';
import { Project } from '../types';
import { studentProfile } from '../data/portfolioData';

interface GitHubStatsCardProps {
  projects: Project[];
  loadingRepos: boolean;
}

interface LanguageStat {
  name: string;
  bytes: number;
  percent: number;
  color: string;
}

interface ContributionDay {
  date: string;
  count: number;
  level: number;
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#eab308',
  HTML: '#e34c26',
  CSS: '#38bdf8',
  Python: '#22c55e',
  Kotlin: '#a855f7',
  C: '#94a3b8',
  'C++': '#f43f5e',
  Markdown: '#a1a1aa',
};

const DEFAULT_LANG_BYTES: Record<string, number> = {
  TypeScript: 272530,
  HTML: 208319,
  CSS: 35690,
  JavaScript: 19343,
};

export const GitHubStatsCard: React.FC<GitHubStatsCardProps> = ({
  projects,
  loadingRepos,
}) => {
  const [totalContributions, setTotalContributions] = useState<number>(35);
  const [recentDays, setRecentDays] = useState<ContributionDay[]>([]);
  const [langBytes, setLangBytes] = useState<Record<string, number>>(DEFAULT_LANG_BYTES);
  const [loadingStats, setLoadingStats] = useState<boolean>(true);
  const [liveSynced, setLiveSynced] = useState<boolean>(false);

  const totalStars = useMemo(
    () => projects.reduce((sum, proj) => sum + (proj.stars || 0), 0),
    [projects]
  );

  const totalForks = useMemo(
    () => projects.reduce((sum, proj) => sum + (proj.forks || 0), 0),
    [projects]
  );

  useEffect(() => {
    let cancelled = false;

    const fetchStats = async () => {
      setLoadingStats(true);
      try {
        const [contribRes, reposRes] = await Promise.all([
          fetch(`https://github-contributions-api.jogruber.de/v4/${studentProfile.githubUsername}?y=last`).catch(() => null),
          fetch(`https://api.github.com/users/${studentProfile.githubUsername}/repos?per_page=30`).catch(() => null),
        ]);

        if (!cancelled && contribRes && contribRes.ok) {
          const contribData = await contribRes.json();
          if (contribData?.total && typeof contribData.total.lastYear === 'number') {
            setTotalContributions(contribData.total.lastYear);
            setLiveSynced(true);
          }
          if (Array.isArray(contribData?.contributions)) {
            setRecentDays(contribData.contributions.slice(-56));
          }
        }

        if (!cancelled && reposRes && reposRes.ok) {
          const repos = await reposRes.json();
          if (Array.isArray(repos) && repos.length > 0) {
            const langResponses = await Promise.all(
              repos.slice(0, 12).map((repo: { languages_url?: string }) =>
                repo.languages_url
                  ? fetch(repo.languages_url)
                      .then((r) => (r.ok ? r.json() : {}))
                      .catch(() => ({}))
                  : Promise.resolve({})
              )
            );

            const totals: Record<string, number> = {};
            for (const langMap of langResponses) {
              if (langMap && typeof langMap === 'object') {
                for (const [lang, bytes] of Object.entries(langMap)) {
                  if (typeof bytes === 'number') {
                    totals[lang] = (totals[lang] || 0) + bytes;
                  }
                }
              }
            }

            if (!cancelled && Object.keys(totals).length > 0) {
              setLangBytes(totals);
              setLiveSynced(true);
            }
          }
        }
      } catch {
        // Keep real cached fallback metrics on rate-limit or offline
      } finally {
        if (!cancelled) {
          setLoadingStats(false);
        }
      }
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const topLanguages: LanguageStat[] = useMemo(() => {
    const entries = (Object.entries(langBytes) as Array<[string, number]>)
      .filter(([, bytes]) => typeof bytes === 'number' && bytes > 0)
      .sort((a, b) => b[1] - a[1]);

    const totalBytes = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
    if (totalBytes === 0) return [];

    return entries.slice(0, 5).map(([name, bytes]) => ({
      name,
      bytes,
      percent: Number(((bytes / totalBytes) * 100).toFixed(1)),
      color: LANGUAGE_COLORS[name] || '#a1a1aa',
    }));
  }, [langBytes]);

  return (
    <div
      id="github-stats-summary-card"
      className="mb-8 rounded-xl bg-zinc-950 border border-zinc-850 overflow-hidden shadow-xl shadow-black/50 text-left"
    >
      {/* Header Row */}
      <div className="px-5 py-3.5 border-b border-zinc-900 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Github className="w-4 h-4 text-zinc-300 flex-shrink-0" />
          <h3 className="text-sm font-semibold text-white tracking-tight truncate">
            GitHub Activity Summary
          </h3>
          <span className="text-xs text-zinc-500 font-mono truncate">
            · @{studentProfile.githubUsername}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-zinc-400">
          {loadingStats || loadingRepos ? (
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Syncing stats</span>
            </span>
          ) : (
            <span className="text-zinc-400">
              {liveSynced ? 'Live GitHub Data' : 'Synced Snapshot'} · Past 12 Months
            </span>
          )}
        </div>
      </div>

      {/* Main Summary Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-zinc-900">
        {/* Left: Core Quantitative Metrics */}
        <div className="lg:col-span-5 p-5 grid grid-cols-3 gap-4 items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <GitCommitHorizontal className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
              <span className="truncate">Contributions</span>
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums tracking-tight">
              {totalContributions}
            </div>
            <div className="text-[11px] text-zinc-500 font-mono">Last 365 days</div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Star className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
              <span className="truncate">Total Stars</span>
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums tracking-tight">
              {totalStars}
            </div>
            <div className="text-[11px] text-zinc-500 font-mono">
              {totalForks} {totalForks === 1 ? 'fork' : 'forks'}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <FolderGit2 className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
              <span className="truncate">Repositories</span>
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums tracking-tight">
              {projects.length}
            </div>
            <div className="text-[11px] text-zinc-500 font-mono">Public repos</div>
          </div>
        </div>

        {/* Right: Top Languages Breakdown + Contribution Activity Strip */}
        <div className="lg:col-span-7 p-5 flex flex-col justify-between gap-4">
          {/* Top Languages Distribution */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-200">Top Languages</span>
              <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                {topLanguages.length} languages across codebase
              </span>
            </div>

            {/* Segmented Proportion Bar */}
            <div
              className="w-full h-2.5 rounded-full bg-zinc-900 overflow-hidden flex gap-0.5"
              role="img"
              aria-label={`Top languages: ${topLanguages.map((l) => `${l.name} ${l.percent}%`).join(', ')}`}
            >
              {topLanguages.map((lang) => (
                <div
                  key={lang.name}
                  style={{
                    width: `${Math.max(lang.percent, 2)}%`,
                    backgroundColor: lang.color,
                  }}
                  title={`${lang.name}: ${lang.percent}%`}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-opacity hover:opacity-85"
                />
              ))}
            </div>

            {/* Clean Unboxed Language Legend */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums">
              {topLanguages.map((lang) => (
                <div key={lang.name} className="flex items-center gap-1.5 text-zinc-300">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: lang.color }}
                    aria-hidden="true"
                  />
                  <span>{lang.name}</span>
                  <span className="text-zinc-500">{lang.percent}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Compact Recent Contribution Activity Bar (only rendered when live daily history loads) */}
          {recentDays.length > 0 && (
            <div className="pt-3 border-t border-zinc-900 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-zinc-500 whitespace-nowrap">
                Recent 8-Week Activity
              </span>
              <div className="flex items-center gap-[3px] overflow-hidden" aria-hidden="true">
                {recentDays.map((day) => {
                  const opacityClass =
                    day.level === 0
                      ? 'bg-zinc-900'
                      : day.level === 1
                      ? 'bg-emerald-900/80'
                      : day.level === 2
                      ? 'bg-emerald-700'
                      : day.level === 3
                      ? 'bg-emerald-500'
                      : 'bg-emerald-400';
                  return (
                    <span
                      key={day.date}
                      title={`${day.date}: ${day.count} contributions`}
                      className={`w-2 h-2 rounded-[2px] ${opacityClass}`}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
