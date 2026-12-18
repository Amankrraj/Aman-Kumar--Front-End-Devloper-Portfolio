export interface GitHubRepoSummary {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  has_pages?: boolean;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  languages_url?: string;
  topics: string[];
  updated_at: string;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: number;
}

export interface CachedContributions {
  totalLastYear: number;
  recentDays: ContributionDay[];
  cachedAt: number;
}

interface CachedReposPayload {
  repos: GitHubRepoSummary[];
  cachedAt: number;
}

interface CachedLanguagesPayload {
  langBytes: Record<string, number>;
  cachedAt: number;
}

const REPOS_CACHE_KEY = 'aman_gh_repos_cache_v1';
const LANGS_CACHE_KEY = 'aman_gh_langs_cache_v1';
const CONTRIBS_CACHE_KEY = 'aman_gh_contribs_cache_v1';
const RATE_LIMIT_UNTIL_KEY = 'aman_gh_rate_limit_until_v1';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes fresh window
const DEFAULT_RATE_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes fallback cooldown if no header

let inFlightReposPromise: Promise<{
  repos: GitHubRepoSummary[] | null;
  rateLimited: boolean;
  fromCache: boolean;
  cachedAt?: number;
}> | null = null;

function readStorageJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getGitHubRateLimitUntil(): number {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_UNTIL_KEY);
    if (!raw) return 0;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || ts <= Date.now()) {
      localStorage.removeItem(RATE_LIMIT_UNTIL_KEY);
      return 0;
    }
    return ts;
  } catch {
    return 0;
  }
}

function markGitHubRateLimited(res?: Response | null): number {
  let resetUntil = Date.now() + DEFAULT_RATE_COOLDOWN_MS;
  if (res) {
    const resetHeader = res.headers.get('X-RateLimit-Reset');
    if (resetHeader) {
      const epochSec = Number(resetHeader);
      if (Number.isFinite(epochSec) && epochSec > 0) {
        const parsedMs = epochSec * 1000;
        if (parsedMs > Date.now() && parsedMs - Date.now() <= 75 * 60 * 1000) {
          resetUntil = parsedMs + 5000;
        }
      }
    }
  }
  try {
    localStorage.setItem(RATE_LIMIT_UNTIL_KEY, String(resetUntil));
  } catch {
    // ignore
  }
  return resetUntil;
}

function isRateLimitedResponse(res: Response): boolean {
  if (res.status === 429) return true;
  if (res.status === 403) {
    const remaining = res.headers.get('X-RateLimit-Remaining');
    if (remaining === '0' || remaining === null) {
      return true;
    }
  }
  return false;
}

export function getCachedRepos(): CachedReposPayload | null {
  return readStorageJson<CachedReposPayload>(REPOS_CACHE_KEY);
}

export function getCachedLanguages(): CachedLanguagesPayload | null {
  return readStorageJson<CachedLanguagesPayload>(LANGS_CACHE_KEY);
}

export function getCachedContributions(): CachedContributions | null {
  return readStorageJson<CachedContributions>(CONTRIBS_CACHE_KEY);
}

/**
 * Fetches GitHub repositories with deduplication, 30-min localStorage caching,
 * and automatic rate-limit cooldown so repeated page loads never spam api.github.com.
 */
export async function fetchGitHubReposCached(
  username: string,
  options: { forceRefresh?: boolean } = {}
): Promise<{
  repos: GitHubRepoSummary[] | null;
  rateLimited: boolean;
  fromCache: boolean;
  cachedAt?: number;
}> {
  const cached = getCachedRepos();
  const isCacheFresh = Boolean(cached && Date.now() - cached.cachedAt < CACHE_TTL_MS);

  if (!options.forceRefresh && isCacheFresh && cached) {
    return {
      repos: cached.repos,
      rateLimited: false,
      fromCache: true,
      cachedAt: cached.cachedAt,
    };
  }

  // Respect active GitHub rate-limit cooldown window
  if (getGitHubRateLimitUntil() > Date.now()) {
    return {
      repos: cached?.repos || null,
      rateLimited: true,
      fromCache: Boolean(cached),
      cachedAt: cached?.cachedAt,
    };
  }

  if (inFlightReposPromise) {
    return inFlightReposPromise;
  }

  inFlightReposPromise = (async () => {
    try {
      const response = await fetch(
        `https://api.github.com/users/${username}/repos?sort=updated&per_page=30`
      );

      if (isRateLimitedResponse(response)) {
        markGitHubRateLimited(response);
        return {
          repos: cached?.repos || null,
          rateLimited: true,
          fromCache: Boolean(cached),
          cachedAt: cached?.cachedAt,
        };
      }

      if (!response.ok) {
        return {
          repos: cached?.repos || null,
          rateLimited: false,
          fromCache: Boolean(cached),
          cachedAt: cached?.cachedAt,
        };
      }

      const data = await response.json();
      if (Array.isArray(data)) {
        const now = Date.now();
        writeStorageJson(REPOS_CACHE_KEY, { repos: data, cachedAt: now });
        return {
          repos: data as GitHubRepoSummary[],
          rateLimited: false,
          fromCache: false,
          cachedAt: now,
        };
      }

      return {
        repos: cached?.repos || null,
        rateLimited: false,
        fromCache: Boolean(cached),
        cachedAt: cached?.cachedAt,
      };
    } catch {
      return {
        repos: cached?.repos || null,
        rateLimited: false,
        fromCache: Boolean(cached),
        cachedAt: cached?.cachedAt,
      };
    } finally {
      inFlightReposPromise = null;
    }
  })();

  return inFlightReposPromise;
}

/**
 * Fetches contribution summary with 30-min localStorage caching.
 */
export async function fetchGitHubContributionsCached(
  username: string
): Promise<CachedContributions | null> {
  const cached = getCachedContributions();
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return cached;
  }

  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${username}?y=last`
    );
    if (!res.ok) return cached;
    const data = await res.json();
    const totalLastYear =
      data?.total && typeof data.total.lastYear === 'number'
        ? data.total.lastYear
        : cached?.totalLastYear ?? 35;
    const recentDays = Array.isArray(data?.contributions)
      ? (data.contributions.slice(-56) as ContributionDay[])
      : cached?.recentDays ?? [];
    const payload: CachedContributions = {
      totalLastYear,
      recentDays,
      cachedAt: Date.now(),
    };
    writeStorageJson(CONTRIBS_CACHE_KEY, payload);
    return payload;
  } catch {
    return cached;
  }
}

/**
 * Computes language byte totals from cached data or up to 5 top repos while strictly
 * respecting GitHub API rate-limit headers (bailing immediately on first 403/429).
 */
export async function fetchGitHubLanguagesCached(
  repos: GitHubRepoSummary[]
): Promise<{ langBytes: Record<string, number> | null; rateLimited: boolean }> {
  const cached = getCachedLanguages();
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return { langBytes: cached.langBytes, rateLimited: false };
  }

  if (getGitHubRateLimitUntil() > Date.now()) {
    return { langBytes: cached?.langBytes || null, rateLimited: true };
  }

  const totals: Record<string, number> = {};
  let hitRateLimit = false;

  // Cap per-repo language lookups to top 5 active repos so page load stays well below quota
  for (const repo of repos.slice(0, 5)) {
    if (!repo.languages_url) continue;
    try {
      const res = await fetch(repo.languages_url);
      if (isRateLimitedResponse(res)) {
        markGitHubRateLimited(res);
        hitRateLimit = true;
        break;
      }
      if (!res.ok) continue;
      const langMap = await res.json();
      if (langMap && typeof langMap === 'object') {
        for (const [lang, bytes] of Object.entries(langMap)) {
          if (typeof bytes === 'number') {
            totals[lang] = (totals[lang] || 0) + bytes;
          }
        }
      }
    } catch {
      // Ignore individual network failures
    }
  }

  if (Object.keys(totals).length > 0) {
    writeStorageJson(LANGS_CACHE_KEY, { langBytes: totals, cachedAt: Date.now() });
    return { langBytes: totals, rateLimited: hitRateLimit };
  }

  return { langBytes: cached?.langBytes || null, rateLimited: hitRateLimit };
}
