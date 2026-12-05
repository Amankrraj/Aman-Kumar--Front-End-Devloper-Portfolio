import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  RotateCcw,
  Pause,
  Volume2,
  VolumeX,
  Swords,
  Shield,
  Zap,
  Flame,
  Users,
  Cpu,
  Trophy,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Maximize2,
  Minimize2,
  Smartphone,
  RotateCw,
  Gamepad2,
  Keyboard,
  X,
  SlidersHorizontal,
  Medal,
  Trash2,
  Check,
  Globe,
  MapPin,
  LogIn,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';

interface StreetFighterGameProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
}

type MatchState = 'TITLE_MENU' | 'ROUND_INTRO' | 'FIGHTING' | 'ROUND_OVER' | 'MATCH_OVER' | 'PAUSED';
type GameMode = 'cpu' | '2p';
type CpuDifficulty = 'rookie' | 'fighter' | 'master';
type FighterAction =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'punch'
  | 'kick'
  | 'special'
  | 'super'
  | 'hurt'
  | 'ko'
  | 'victory';

type FighterArchetype = 'karate' | 'thunder' | 'warrior' | 'shinobi';
type ProjectileStyle = 'orb' | 'hammer' | 'chakra' | 'shuriken';
type ArenaId = 'cny_festival' | 'mahabharata' | 'neon_dojo';

interface ArenaPreset {
  id: ArenaId;
  name: 'Chinese New Year' | 'Mahabharata Kurukshetra' | 'Neon Rooftop Dojo';
  shortName: string;
  subtitle: string;
  swatch: string;
}

interface FighterPreset {
  id: string;
  name: 'RYO' | 'THOR' | 'KAI' | 'SORA';
  archetype: FighterArchetype;
  style: string;
  tagline: string;
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  hair: string;
  specialName: string;
  projectileStyle: ProjectileStyle;
  projectileSpeed: number;
  speed: number;
  power: number;
  jumpPower: number;
  reachBonus: number;
  scaleX: number;
  scaleY: number;
}

interface FighterRuntime {
  preset: FighterPreset;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  displayHp: number;
  energy: number;
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  hasHitCurrentAttack: boolean;
  isBlocking: boolean;
  comboCount: number;
  comboTimer: number;
  invulnTimer: number;
  animTick: number;
  specialCooldown: number;
}

interface Projectile {
  owner: 1 | 2;
  x: number;
  y: number;
  vx: number;
  radius: number;
  damage: number;
  color: string;
  glow: string;
  style: ProjectileStyle;
  isSuper: boolean;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

const STAGE_W = 760;
const STAGE_H = 380;
const GROUND_Y = 326;
const GRAVITY = 0.88;
const FIGHTER_W = 46;
const FIGHTER_H = 112;
const MAX_HP = 100;
const MAX_ENERGY = 100;

const ARENAS: ArenaPreset[] = [
  {
    id: 'cny_festival',
    name: 'Chinese New Year',
    shortName: 'Chinese New Year',
    subtitle: 'Flying Dragons, Lanterns & Fireworks',
    swatch: 'from-red-600 via-amber-500 to-rose-900',
  },
  {
    id: 'mahabharata',
    name: 'Mahabharata Kurukshetra',
    shortName: 'Mahabharata',
    subtitle: 'Dueling Soldiers, Chariots & Embers',
    swatch: 'from-orange-500 via-amber-600 to-red-950',
  },
  {
    id: 'neon_dojo',
    name: 'Neon Rooftop Dojo',
    shortName: 'Neon Dojo',
    subtitle: 'Midnight Skyline & Cyber Lanterns',
    swatch: 'from-indigo-500 via-slate-700 to-slate-950',
  },
];

const FIGHTERS: FighterPreset[] = [
  {
    id: 'ryo',
    name: 'RYO',
    archetype: 'karate',
    style: 'Shotokan Karate',
    tagline: 'Balanced · Flowing Headband',
    primary: '#f8fafc',
    secondary: '#dc2626',
    accent: '#38bdf8',
    skin: '#f3c6a5',
    hair: '#18181b',
    specialName: 'HADOU WAVE',
    projectileStyle: 'orb',
    projectileSpeed: 8.6,
    speed: 4.5,
    power: 1.0,
    jumpPower: 15.2,
    reachBonus: 0,
    scaleX: 1.0,
    scaleY: 1.0,
  },
  {
    id: 'thor',
    name: 'THOR',
    archetype: 'thunder',
    style: 'Lightning King',
    tagline: 'Storm God · Mjölnir Thunder',
    primary: '#1e293b',
    secondary: '#dc2626',
    accent: '#38bdf8',
    skin: '#f2c7a5',
    hair: '#facc15',
    specialName: 'MJOLNIR STORM',
    projectileStyle: 'hammer',
    projectileSpeed: 9.6,
    speed: 4.9,
    power: 1.14,
    jumpPower: 15.6,
    reachBonus: 6,
    scaleX: 1.1,
    scaleY: 1.07,
  },
  {
    id: 'kai',
    name: 'KAI',
    archetype: 'warrior',
    style: 'Golden Maha-Warrior',
    tagline: 'Royal Sword · Surya Chakra',
    primary: '#7c2d12',
    secondary: '#f59e0b',
    accent: '#fde047',
    skin: '#c98a5f',
    hair: '#09090b',
    specialName: 'SURYA CHAKRA',
    projectileStyle: 'chakra',
    projectileSpeed: 7.9,
    speed: 4.0,
    power: 1.2,
    jumpPower: 14.2,
    reachBonus: 10,
    scaleX: 1.18,
    scaleY: 1.08,
  },
  {
    id: 'sora',
    name: 'SORA',
    archetype: 'shinobi',
    style: 'Shadow Ninjutsu',
    tagline: 'Shadow Katana · Wind Shuriken',
    primary: '#0f172a',
    secondary: '#10b981',
    accent: '#34d399',
    skin: '#f5cfb6',
    hair: '#1e293b',
    specialName: 'TEMPEST SHURIKEN',
    projectileStyle: 'shuriken',
    projectileSpeed: 10.6,
    speed: 5.6,
    power: 0.92,
    jumpPower: 16.8,
    reachBonus: 5,
    scaleX: 0.92,
    scaleY: 0.96,
  },
];

type CharacterSoundbiteEvent = 'special' | 'super' | 'victory';

interface CharacterVoiceProfile {
  pitch: number;
  rate: number;
  special: string[];
  super: string[];
  victory: string[];
}

const CHARACTER_SOUNDBITES: Record<FighterArchetype, CharacterVoiceProfile> = {
  karate: {
    pitch: 0.95,
    rate: 1.22,
    special: ['Hadou Wave!', 'Feel my focus!', 'Strike true!'],
    super: ['Ultimate Hadou Wave!', 'Full spirit!'],
    victory: ['The path of the warrior prevails!', 'Victory through discipline!', 'Ryo wins!'],
  },
  thunder: {
    pitch: 0.72,
    rate: 1.08,
    special: ['Mjolnir Storm!', 'Feel the thunder!', 'Lightning strikes!'],
    super: ['Wrath of the Storm God!', 'Unleash the storm!'],
    victory: ['By the power of thunder, I triumph!', 'None can withstand the storm!', 'Thor claims victory!'],
  },
  warrior: {
    pitch: 0.82,
    rate: 1.12,
    special: ['Surya Chakra!', 'Blaze of the sun!', 'Golden strike!'],
    super: ['Supreme Surya Chakra!', 'Solar fury!'],
    victory: ['Honor and steel prevail!', 'The golden warrior stands victorious!', 'Kai wins the battle!'],
  },
  shinobi: {
    pitch: 1.24,
    rate: 1.28,
    special: ['Tempest Shuriken!', 'Like the wind!', 'Shadow strike!'],
    super: ['Phantom Tempest!', 'Too fast to see!'],
    victory: ['Swift as a shadow!', 'Victory in silence!', 'Sora wins!'],
  },
};

type ControlAction =
  | 'left'
  | 'right'
  | 'jump'
  | 'crouch'
  | 'guard'
  | 'punch'
  | 'kick'
  | 'special'
  | 'super';

type PlayerKeyMap = Record<ControlAction, string>;

interface KeyBindings {
  p1: PlayerKeyMap;
  p2: PlayerKeyMap;
}

interface TouchPrefs {
  showCursor: boolean;
  swapSides: boolean;
  scale: 'compact' | 'normal' | 'large';
}

interface LeaderboardEntry {
  id: string;
  authorId?: string;
  playerName: string;
  score: number;
  fighter: string;
  opponent: string;
  arena?: string;
  mode: string;
  roundsRecord: string;
  maxCombo: number;
  perfectRounds: number;
  createdAt: number;
  source?: 'global' | 'local';
}

interface MatchRecord {
  wins: number;
  losses: number;
  draws: number;
  bestScore: number;
  bestCombo: number;
}

const KEY_BINDINGS_STORAGE_KEY = 'street_clash_keybindings_v1';
const TOUCH_PREFS_STORAGE_KEY = 'street_clash_touch_prefs_v1';
const LEADERBOARD_STORAGE_KEY = 'street_clash_leaderboard_v1';
const MATCH_RECORD_STORAGE_KEY = 'street_clash_match_record_v1';
const LAST_PLAYER_NAME_STORAGE_KEY = 'street_clash_last_player_v1';
const MAX_LEADERBOARD_ENTRIES = 100;

const DEFAULT_MATCH_RECORD: MatchRecord = {
  wins: 0,
  losses: 0,
  draws: 0,
  bestScore: 0,
  bestCombo: 0,
};

function dedupeBestPerPlayer(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const bestByPlayer = new Map<string, LeaderboardEntry>();
  for (const entry of entries) {
    const playerKey = entry.authorId
      ? `uid:${entry.authorId}`
      : `name:${entry.playerName.trim().toLowerCase()}`;
    const existing = bestByPlayer.get(playerKey);
    if (
      !existing ||
      entry.score > existing.score ||
      (entry.score === existing.score && entry.maxCombo > existing.maxCombo) ||
      (entry.score === existing.score &&
        entry.maxCombo === existing.maxCombo &&
        entry.createdAt > existing.createdAt)
    ) {
      bestByPlayer.set(playerKey, entry);
    }
  }
  return Array.from(bestByPlayer.values());
}

function sortLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return dedupeBestPerPlayer(entries)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.maxCombo !== a.maxCombo) return b.maxCombo - a.maxCombo;
      return b.createdAt - a.createdAt;
    })
    .slice(0, MAX_LEADERBOARD_ENTRIES);
}

function loadStoredLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const sanitized: LeaderboardEntry[] = parsed
      .filter(
        (item): item is LeaderboardEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.playerName === 'string' &&
          typeof item.score === 'number' &&
          Number.isFinite(item.score)
      )
      .map((item) => ({
        id: item.id,
        authorId: typeof item.authorId === 'string' ? item.authorId : undefined,
        playerName: item.playerName.slice(0, 18) || 'Fighter',
        score: Math.max(0, Math.round(item.score)),
        fighter: typeof item.fighter === 'string' ? item.fighter : 'RYO',
        opponent: typeof item.opponent === 'string' ? item.opponent : 'CPU',
        arena: typeof item.arena === 'string' ? item.arena : 'Chinese New Year',
        mode: typeof item.mode === 'string' ? item.mode : 'vs CPU',
        roundsRecord: typeof item.roundsRecord === 'string' ? item.roundsRecord : '2-0',
        maxCombo: typeof item.maxCombo === 'number' ? Math.max(0, Math.round(item.maxCombo)) : 0,
        perfectRounds: typeof item.perfectRounds === 'number' ? Math.max(0, Math.round(item.perfectRounds)) : 0,
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        source: 'local' as const,
      }));
    return sortLeaderboardEntries(sanitized);
  } catch {
    return [];
  }
}

function loadStoredMatchRecord(): MatchRecord {
  if (typeof window === 'undefined') return DEFAULT_MATCH_RECORD;
  try {
    const raw = localStorage.getItem(MATCH_RECORD_STORAGE_KEY);
    if (!raw) return DEFAULT_MATCH_RECORD;
    const parsed = JSON.parse(raw) as Partial<MatchRecord>;
    return {
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? Math.floor(parsed.wins) : 0,
      losses: typeof parsed.losses === 'number' && parsed.losses >= 0 ? Math.floor(parsed.losses) : 0,
      draws: typeof parsed.draws === 'number' && parsed.draws >= 0 ? Math.floor(parsed.draws) : 0,
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
      bestCombo: typeof parsed.bestCombo === 'number' && parsed.bestCombo >= 0 ? Math.floor(parsed.bestCombo) : 0,
    };
  } catch {
    return DEFAULT_MATCH_RECORD;
  }
}

function loadLastPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(LAST_PLAYER_NAME_STORAGE_KEY) || '').slice(0, 18);
  } catch {
    return '';
  }
}

const DEFAULT_KEY_BINDINGS: KeyBindings = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    crouch: 'KeyS',
    guard: 'ShiftLeft',
    punch: 'KeyF',
    kick: 'KeyG',
    special: 'KeyH',
    super: 'KeyR',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    crouch: 'ArrowDown',
    guard: 'KeyO',
    punch: 'KeyJ',
    kick: 'KeyK',
    special: 'KeyL',
    super: 'KeyU',
  },
};

const DEFAULT_TOUCH_PREFS: TouchPrefs = {
  showCursor: true,
  swapSides: false,
  scale: 'normal',
};

const MOVEMENT_ACTIONS: Array<{ id: ControlAction; label: string }> = [
  { id: 'left', label: 'Move Left' },
  { id: 'right', label: 'Move Right' },
  { id: 'jump', label: 'Jump' },
  { id: 'crouch', label: 'Crouch' },
  { id: 'guard', label: 'Guard / Block' },
];

const FIGHTING_ACTIONS: Array<{ id: ControlAction; label: string }> = [
  { id: 'punch', label: 'Light Punch' },
  { id: 'kick', label: 'Heavy Kick' },
  { id: 'special', label: 'Energy Wave (25% SP)' },
  { id: 'super', label: 'Super Finisher (100% SP)' },
];

const formatKeyCode = (code: string): string => {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  const map: Record<string, string> = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'Space',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl',
    ControlRight: 'R-Ctrl',
    AltLeft: 'L-Alt',
    AltRight: 'R-Alt',
    Enter: 'Enter',
    Tab: 'Tab',
    Backspace: 'Bksp',
    Slash: '/',
    Period: '.',
    Comma: ',',
    Semicolon: ';',
    Quote: "'",
    BracketLeft: '[',
    BracketRight: ']',
  };
  return map[code] || code;
};

/**
 * Strictly identifies Android phones/tablets, iOS (iPhone/iPad/iPadOS), and coarse-pointer tablets.
 * Returns false for Desktop / Laptop computer users so touch cursor & virtual pad never clutter desktop play.
 */
const detectMobileOrTablet = (): boolean => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isTabletUA = /Tablet|iPad|PlayBook|Silk|Kindle/i.test(ua);
  const isCoarseOnly =
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) &&
    !Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
  return isAndroid || isIOS || isTabletUA || isCoarseOnly;
};

const loadStoredKeyBindings = (): KeyBindings => {
  try {
    const raw = localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_KEY_BINDINGS;
    const parsed = JSON.parse(raw) as Partial<KeyBindings>;
    return {
      p1: { ...DEFAULT_KEY_BINDINGS.p1, ...(parsed.p1 || {}) },
      p2: { ...DEFAULT_KEY_BINDINGS.p2, ...(parsed.p2 || {}) },
    };
  } catch {
    return DEFAULT_KEY_BINDINGS;
  }
};

const loadStoredTouchPrefs = (): TouchPrefs => {
  try {
    const raw = localStorage.getItem(TOUCH_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_TOUCH_PREFS;
    const parsed = JSON.parse(raw) as Partial<TouchPrefs>;
    return { ...DEFAULT_TOUCH_PREFS, ...parsed };
  } catch {
    return DEFAULT_TOUCH_PREFS;
  }
};

interface VirtualJoystickProps {
  size?: number;
  label?: string;
  accentClass?: string;
  onDirectionChange: (dirs: { left: boolean; right: boolean; up: boolean; down: boolean }) => void;
}

const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  size = 112,
  label = 'MOVE',
  accentClass = 'border-zinc-600/80',
  onDirectionChange,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const maxDist = size * 0.34;

  const updateFromPoint = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const clampedDist = Math.min(dist, maxDist);
    const angle = Math.atan2(rawY, rawX);
    const nx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const ny = dist > 0 ? Math.sin(angle) * clampedDist : 0;

    setKnob({ x: nx, y: ny, active: true });

    const deadX = size * 0.12;
    const deadY = size * 0.18;
    onDirectionChange({
      left: nx < -deadX,
      right: nx > deadX,
      up: ny < -deadY,
      down: ny > deadY,
    });
  };

  const resetStick = () => {
    activePointerRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onDirectionChange({ left: false, right: false, up: false, down: false });
  };

  return (
    <div
      ref={padRef}
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        activePointerRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture unsupported
        }
        updateFromPoint(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerRef.current !== e.pointerId) return;
        e.preventDefault();
        updateFromPoint(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerRef.current !== e.pointerId) return;
        e.preventDefault();
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (activePointerRef.current !== e.pointerId) return;
        resetStick();
      }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`${label} virtual arcade joystick`}
      className={`relative rounded-full bg-zinc-950/75 border-2 ${accentClass} backdrop-blur-sm touch-none select-none flex items-center justify-center shadow-lg shadow-black/50`}
    >
      {/* Subtle 4-way directional arrows */}
      <ArrowUp className="w-3.5 h-3.5 text-zinc-500 absolute top-1.5 pointer-events-none" />
      <ArrowDown className="w-3.5 h-3.5 text-zinc-500 absolute bottom-1.5 pointer-events-none" />
      <ArrowLeft className="w-3.5 h-3.5 text-zinc-500 absolute left-1.5 pointer-events-none" />
      <ArrowRight className="w-3.5 h-3.5 text-zinc-500 absolute right-1.5 pointer-events-none" />

      {/* Movable Thumb Stick Nub */}
      <div
        style={{
          width: size * 0.42,
          height: size * 0.42,
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className={`rounded-full border-2 flex items-center justify-center pointer-events-none transition-colors ${
          knob.active
            ? 'bg-white/95 border-amber-400 shadow-md shadow-amber-500/30'
            : 'bg-zinc-800/95 border-zinc-500'
        }`}
      >
        <span
          className={`text-[9px] font-mono font-bold tracking-tight ${
            knob.active ? 'text-black' : 'text-zinc-300'
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  );
};

export const StreetFighterGame: React.FC<StreetFighterGameProps> = ({
  soundEnabled,
  onToggleSound,
}) => {
  const cabinetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // UI React state for HUD, Menus, Fullscreen & Mobile Orientation
  const [matchState, setMatchState] = useState<MatchState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('cpu');
  const [difficulty, setDifficulty] = useState<CpuDifficulty>('fighter');
  const [p1Choice, setP1Choice] = useState<number>(0);
  const [p2Choice, setP2Choice] = useState<number>(2);
  const [arenaChoice, setArenaChoice] = useState<ArenaId>('cny_festival');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [isPhoneViewport, setIsPhoneViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Math.min(window.innerWidth, window.innerHeight) < 768 : false
  );
  const [isMobileOrTablet, setIsMobileOrTablet] = useState<boolean>(() => detectMobileOrTablet());
  const [showTouchOverlay, setShowTouchOverlay] = useState<boolean>(true);
  const [dismissRotatePrompt, setDismissRotatePrompt] = useState<boolean>(false);
  const [rotateHintMsg, setRotateHintMsg] = useState<string>('');
  const [keyBindings, setKeyBindings] = useState<KeyBindings>(() => loadStoredKeyBindings());
  const [touchPrefs, setTouchPrefs] = useState<TouchPrefs>(() => loadStoredTouchPrefs());
  const [showControlsModal, setShowControlsModal] = useState<boolean>(false);
  const [controlsTab, setControlsTab] = useState<'p1' | 'p2' | 'touch'>('p1');
  const [listeningTarget, setListeningTarget] = useState<{
    player: 'p1' | 'p2';
    action: ControlAction;
  } | null>(null);
  const [touchCursors, setTouchCursors] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadStoredLeaderboard());
  const [globalLeaderboard, setGlobalLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [globalLoading, setGlobalLoading] = useState<boolean>(true);
  const [globalError, setGlobalError] = useState<string>('');
  const [leaderboardScope, setLeaderboardScope] = useState<'global' | 'local'>('global');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isPublishingGlobal, setIsPublishingGlobal] = useState<boolean>(false);
  const [globalPublishStatus, setGlobalPublishStatus] = useState<
    'idle' | 'published' | 'local_only' | 'error'
  >('idle');
  const [globalPublishMsg, setGlobalPublishMsg] = useState<string>('');
  const [matchRecord, setMatchRecord] = useState<MatchRecord>(() => loadStoredMatchRecord());
  const [showLeaderboardModal, setShowLeaderboardModal] = useState<boolean>(false);
  const [confirmClearBoard, setConfirmClearBoard] = useState<boolean>(false);
  const [winnerNameInput, setWinnerNameInput] = useState<string>(() => loadLastPlayerName());
  const [scoreSubmitted, setScoreSubmitted] = useState<boolean>(false);
  const [savedRank, setSavedRank] = useState<number | null>(null);
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const nativeFsEnteredRef = useRef<boolean>(false);

  const [hud, setHud] = useState({
    p1Hp: MAX_HP,
    p2Hp: MAX_HP,
    p1Energy: 0,
    p2Energy: 0,
    p1Wins: 0,
    p2Wins: 0,
    p1Score: 0,
    p2Score: 0,
    winnerScore: 0,
    winnerMaxCombo: 0,
    winnerPerfectRounds: 0,
    round: 1,
    timer: 99,
    p1Combo: 0,
    p2Combo: 0,
    bannerText: '',
    bannerSub: '',
    matchWinner: '' as '' | 'P1' | 'P2' | 'DRAW',
  });

  // Combo Counter 'pop' pulse ticks (incremented every time combo increases)
  const [p1ComboPopTick, setP1ComboPopTick] = useState(0);
  const [p2ComboPopTick, setP2ComboPopTick] = useState(0);
  const prevP1ComboRef = useRef(0);
  const prevP2ComboRef = useRef(0);

  // Dynamic character audio soundbite HUD toast & lifecycle refs
  const [activeSoundbite, setActiveSoundbite] = useState<{
    id: number;
    fighterName: string;
    line: string;
    accent: string;
    event: CharacterSoundbiteEvent;
  } | null>(null);
  const soundbiteTimerRef = useRef<number | null>(null);
  const victoryVoiceTimeoutRef = useRef<number | null>(null);
  const lastSpecialVoiceTimeRef = useRef<number>(0);
  const lastSoundbiteIndexRef = useRef<Record<string, number>>({});
  const soundbiteIdRef = useRef<number>(0);

  // Mutable simulation refs (zero React churn inside 60fps loop)
  const matchStateRef = useRef<MatchState>('TITLE_MENU');
  const modeRef = useRef<GameMode>('cpu');
  const difficultyRef = useRef<CpuDifficulty>('fighter');
  const arenaRef = useRef<ArenaId>('cny_festival');
  const keyBindingsRef = useRef<KeyBindings>(keyBindings);
  const p1WinsRef = useRef(0);
  const p2WinsRef = useRef(0);
  const p1ScoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const p1MaxComboRef = useRef(0);
  const p2MaxComboRef = useRef(0);
  const p1PerfectRef = useRef(0);
  const p2PerfectRef = useRef(0);
  const roundRef = useRef(1);
  const timerRef = useRef(99);
  const lastSecondRef = useRef(0);
  const phaseTimerRef = useRef(0);
  const hitStopRef = useRef(0);
  const shakeRef = useRef(0);
  const superFlashRef = useRef(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchKeysRef = useRef<Record<string, boolean>>({});
  const aiThinkRef = useRef({ cooldown: 0, intent: 'idle' as 'approach' | 'retreat' | 'block' | 'attack' | 'idle' });

  const createFighter = (preset: FighterPreset, x: number, facing: 1 | -1): FighterRuntime => ({
    preset,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: MAX_HP,
    displayHp: MAX_HP,
    energy: 25,
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    hasHitCurrentAttack: false,
    isBlocking: false,
    comboCount: 0,
    comboTimer: 0,
    invulnTimer: 0,
    animTick: 0,
    specialCooldown: 0,
  });

  const p1Ref = useRef<FighterRuntime>(createFighter(FIGHTERS[0], 190, 1));
  const p2Ref = useRef<FighterRuntime>(createFighter(FIGHTERS[2], STAGE_W - 190, -1));
  const projectilesRef = useRef<Projectile[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const calloutsRef = useRef<FloatingCallout[]>([]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);

  useEffect(() => {
    arenaRef.current = arenaChoice;
  }, [arenaChoice]);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (user?.displayName) {
        setWinnerNameInput((prev) => {
          if (prev.trim()) return prev;
          return user.displayName!.replace(/[^a-zA-Z0-9 _\-.]/g, '').trim().slice(0, 18);
        });
      }
    });
    return unsubscribe;
  }, []);

  // Global Firestore Leaderboard Live Sync (Visible to ALL users across devices)
  useEffect(() => {
    const path = 'leaderboard';
    const q = query(
      collection(db, path),
      where('score', '>=', 0),
      orderBy('score', 'desc'),
      limit(MAX_LEADERBOARD_ENTRIES)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: LeaderboardEntry[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const createdMillis =
            d.createdAt && typeof d.createdAt.toMillis === 'function'
              ? d.createdAt.toMillis()
              : Date.now();
          return {
            id: docSnap.id,
            authorId: typeof d.authorId === 'string' ? d.authorId : undefined,
            playerName: typeof d.playerName === 'string' ? d.playerName : 'Fighter',
            score: typeof d.score === 'number' ? d.score : 0,
            fighter: typeof d.fighter === 'string' ? d.fighter : 'RYO',
            opponent: typeof d.opponent === 'string' ? d.opponent : 'KAI',
            arena: typeof d.arena === 'string' ? d.arena : 'Chinese New Year',
            mode: typeof d.mode === 'string' ? d.mode : 'vs CPU',
            roundsRecord: typeof d.roundsRecord === 'string' ? d.roundsRecord : '2-0',
            maxCombo: typeof d.maxCombo === 'number' ? d.maxCombo : 0,
            perfectRounds: typeof d.perfectRounds === 'number' ? d.perfectRounds : 0,
            createdAt: createdMillis,
            source: 'global',
          };
        });
        setGlobalLeaderboard(sortLeaderboardEntries(rows));
        setGlobalLoading(false);
        setGlobalError('');
      },
      (error) => {
        setGlobalLoading(false);
        setGlobalError('Global leaderboard offline — showing saved device scores.');
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Structured error logged for diagnostics; keep game playable offline
        }
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    keyBindingsRef.current = keyBindings;
    try {
      localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(keyBindings));
    } catch {
      // ignore storage quota errors
    }
  }, [keyBindings]);

  useEffect(() => {
    try {
      localStorage.setItem(TOUCH_PREFS_STORAGE_KEY, JSON.stringify(touchPrefs));
    } catch {
      // ignore
    }
  }, [touchPrefs]);

  // Persist leaderboard & match record in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(leaderboard));
    } catch {
      // ignore storage quota errors
    }
  }, [leaderboard]);

  useEffect(() => {
    try {
      localStorage.setItem(MATCH_RECORD_STORAGE_KEY, JSON.stringify(matchRecord));
    } catch {
      // ignore storage quota errors
    }
  }, [matchRecord]);

  // Signal global Footer shortcuts not to fire while fighting, fullscreen, entering name, or opening modals
  useEffect(() => {
    const win = window as unknown as { __sfCapturingKeys?: boolean };
    win.__sfCapturingKeys =
      matchState === 'FIGHTING' ||
      matchState === 'ROUND_INTRO' ||
      matchState === 'MATCH_OVER' ||
      isFullscreen ||
      showControlsModal ||
      showLeaderboardModal;
    return () => {
      win.__sfCapturingKeys = false;
    };
  }, [matchState, isFullscreen, showControlsModal, showLeaderboardModal]);

  // Synthesized Arcade Fighting Sound Effects
  const playSfx = useCallback(
    (type: 'punch' | 'kick' | 'hit' | 'heavyHit' | 'block' | 'special' | 'super' | 'ko' | 'bell') => {
      if (!soundEnabledRef.current) return;
      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'punch') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(260, now);
          osc.frequency.exponentialRampToValueAtTime(90, now + 0.07);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.08);
        } else if (type === 'kick') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.exponentialRampToValueAtTime(65, now + 0.11);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now);
          osc.stop(now + 0.12);
        } else if (type === 'hit') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(170, now);
          osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          osc.start(now);
          osc.stop(now + 0.1);
        } else if (type === 'heavyHit') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(135, now);
          osc.frequency.exponentialRampToValueAtTime(32, now + 0.18);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
          osc.start(now);
          osc.stop(now + 0.19);
        } else if (type === 'block') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(620, now);
          osc.frequency.exponentialRampToValueAtTime(320, now + 0.07);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.08);
        } else if (type === 'special') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(780, now + 0.16);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.start(now);
          osc.stop(now + 0.18);
        } else if (type === 'super') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(180, now);
          osc.frequency.exponentialRampToValueAtTime(1040, now + 0.28);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          osc.start(now);
          osc.stop(now + 0.32);
        } else if (type === 'ko') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
          osc.start(now);
          osc.stop(now + 0.58);
        } else if (type === 'bell') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(740, now);
          osc.frequency.setValueAtTime(988, now + 0.09);
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
          osc.start(now);
          osc.stop(now + 0.25);
        }
      } catch {
        // ignore audio errors
      }
    },
    []
  );

  // Trigger combo pop animation whenever either player's combo counter increases
  useEffect(() => {
    if (hud.p1Combo > prevP1ComboRef.current && hud.p1Combo > 0) {
      setP1ComboPopTick((t) => t + 1);
    }
    prevP1ComboRef.current = hud.p1Combo;
  }, [hud.p1Combo]);

  useEffect(() => {
    if (hud.p2Combo > prevP2ComboRef.current && hud.p2Combo > 0) {
      setP2ComboPopTick((t) => t + 1);
    }
    prevP2ComboRef.current = hud.p2Combo;
  }, [hud.p2Combo]);

  // Dynamic per-character audio soundbite trigger (Web Audio signature + Web Speech voice line + HUD cue)
  const playCharacterSoundbite = useCallback(
    (preset: FighterPreset, event: CharacterSoundbiteEvent) => {
      const nowMs = Date.now();
      if (event !== 'victory' && nowMs - lastSpecialVoiceTimeRef.current < 850) {
        return;
      }
      if (event !== 'victory') {
        lastSpecialVoiceTimeRef.current = nowMs;
      }

      const profile = CHARACTER_SOUNDBITES[preset.archetype];
      const pool = profile[event];
      const key = `${preset.archetype}_${event}`;
      const prevIdx = lastSoundbiteIndexRef.current[key] ?? -1;
      let nextIdx = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && nextIdx === prevIdx) {
        nextIdx = (nextIdx + 1) % pool.length;
      }
      lastSoundbiteIndexRef.current[key] = nextIdx;
      const line = pool[nextIdx];

      // Show crisp non-blocking soundbite caption in HUD
      if (soundbiteTimerRef.current !== null) {
        window.clearTimeout(soundbiteTimerRef.current);
      }
      soundbiteIdRef.current += 1;
      setActiveSoundbite({
        id: soundbiteIdRef.current,
        fighterName: preset.name,
        line,
        accent: preset.accent,
        event,
      });
      soundbiteTimerRef.current = window.setTimeout(
        () => {
          setActiveSoundbite(null);
          soundbiteTimerRef.current = null;
        },
        event === 'victory' ? 3200 : 2000
      );

      if (!soundEnabledRef.current) return;

      // Layer 1: Bespoke per-character Web Audio synthesized soundbite sting
      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const now = ctx.currentTime;

        const playTone = (
          type: OscillatorType,
          startFreq: number,
          endFreq: number,
          startOffset: number,
          dur: number,
          vol: number
        ) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(startFreq, now + startOffset);
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + startOffset + dur);
          g.gain.setValueAtTime(0.0001, now + startOffset);
          g.gain.linearRampToValueAtTime(vol, now + startOffset + Math.min(0.02, dur * 0.25));
          g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + dur + 0.02);
        };

        const playNoiseBurst = (
          filterType: BiquadFilterType,
          startFreq: number,
          endFreq: number,
          startOffset: number,
          dur: number,
          vol: number
        ) => {
          const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i += 1) {
            data[i] = Math.random() * 2 - 1;
          }
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          const filter = ctx.createBiquadFilter();
          filter.type = filterType;
          filter.frequency.setValueAtTime(startFreq, now + startOffset);
          filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + startOffset + dur);
          const g = ctx.createGain();
          g.gain.setValueAtTime(vol, now + startOffset);
          g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
          src.connect(filter);
          filter.connect(g);
          g.connect(ctx.destination);
          src.start(now + startOffset);
          src.stop(now + startOffset + dur + 0.02);
        };

        if (event === 'victory') {
          if (preset.archetype === 'karate') {
            // Classic dojo pentatonic triumph chord
            [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
              playTone('triangle', freq, freq * 1.005, idx * 0.085, 0.28, 0.11);
            });
            playTone('sawtooth', 261.63, 261.63, 0.26, 0.45, 0.06);
          } else if (preset.archetype === 'thunder') {
            // Asgardian brass fifths + electric crackle
            playNoiseBurst('bandpass', 2400, 500, 0, 0.18, 0.12);
            [146.83, 220.0, 293.66, 440.0].forEach((freq, idx) => {
              playTone('sawtooth', freq, freq, idx * 0.1, 0.36, 0.085);
            });
          } else if (preset.archetype === 'warrior') {
            // Royal golden fanfare + temple gong resonance
            playTone('sine', 196.0, 190.0, 0, 0.65, 0.14);
            [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
              playTone('triangle', freq, freq * 1.01, 0.05 + idx * 0.09, 0.3, 0.1);
            });
          } else {
            // Swift shinobi koto / flute victory flourish
            playNoiseBurst('highpass', 3200, 1200, 0, 0.14, 0.07);
            [587.33, 698.46, 880.0, 1174.66].forEach((freq, idx) => {
              playTone('sine', freq, freq * 1.008, idx * 0.07, 0.24, 0.1);
            });
          }
        } else {
          const boost = event === 'super' ? 1.3 : 1.0;
          if (preset.archetype === 'karate') {
            // Hadou ki-charge formant surge
            playTone('sawtooth', 320, 980 * boost, 0, 0.18, 0.1);
            playTone('triangle', 640, 1120, 0.04, 0.16, 0.09);
          } else if (preset.archetype === 'thunder') {
            // Mjolnir thunderbolt snap + sub boom
            playNoiseBurst('bandpass', 3400, 420, 0, 0.22, 0.15 * boost);
            playTone('sawtooth', 120, 36, 0, 0.26, 0.14);
            playTone('square', 880, 1320, 0.03, 0.12, 0.07);
          } else if (preset.archetype === 'warrior') {
            // Surya Chakra metallic spin + solar ring
            playTone('triangle', 520, 960 * boost, 0, 0.14, 0.11);
            playTone('sine', 960, 540, 0.1, 0.16, 0.1);
            playTone('sine', 240, 210, 0, 0.3, 0.1);
          } else {
            // Tempest Shuriken wind slice + triple steel ping
            playNoiseBurst('highpass', 4200, 1400, 0, 0.16, 0.11);
            [1280, 1540, 1860].forEach((freq, idx) => {
              playTone('sine', freq, freq * 0.92, idx * 0.045, 0.09, 0.085);
            });
          }
        }
      } catch {
        // ignore audio errors
      }

      // Layer 2: Dynamic Web Speech API character voice callout
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
          const synth = window.speechSynthesis;
          if (event === 'victory' || !synth.speaking) {
            if (event === 'victory') {
              synth.cancel();
            }
            const utterance = new SpeechSynthesisUtterance(line);
            utterance.pitch = event === 'super' ? Math.min(2, profile.pitch + 0.12) : profile.pitch;
            utterance.rate = event === 'victory' ? Math.max(0.85, profile.rate - 0.1) : profile.rate;
            utterance.volume = event === 'victory' ? 0.95 : 0.82;
            synth.speak(utterance);
          }
        }
      } catch {
        // ignore speech synthesis restrictions
      }
    },
    []
  );

  // Stop any active speech/timers when muted or unmounted
  useEffect(() => {
    if (!soundEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (soundbiteTimerRef.current !== null) {
        window.clearTimeout(soundbiteTimerRef.current);
      }
      if (victoryVoiceTimeoutRef.current !== null) {
        window.clearTimeout(victoryVoiceTimeoutRef.current);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const spawnSparks = (x: number, y: number, color: string, count = 10, speed = 5) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const mag = (0.4 + Math.random() * 0.9) * speed;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 1,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 16 + Math.floor(Math.random() * 10),
        maxLife: 26,
      });
    }
  };

  const spawnCallout = (text: string, x: number, y: number, color: string) => {
    calloutsRef.current.push({
      text,
      x,
      y,
      color,
      life: 44,
      maxLife: 44,
    });
  };

  const syncHud = useCallback((overrides?: Partial<typeof hud>) => {
    setHud((prev) => ({
      ...prev,
      p1Hp: Math.max(0, Math.ceil(p1Ref.current.hp)),
      p2Hp: Math.max(0, Math.ceil(p2Ref.current.hp)),
      p1Energy: Math.floor(p1Ref.current.energy),
      p2Energy: Math.floor(p2Ref.current.energy),
      p1Wins: p1WinsRef.current,
      p2Wins: p2WinsRef.current,
      p1Score: p1ScoreRef.current,
      p2Score: p2ScoreRef.current,
      round: roundRef.current,
      timer: timerRef.current,
      p1Combo: p1Ref.current.comboCount,
      p2Combo: p2Ref.current.comboCount,
      ...overrides,
    }));
  }, []);

  const startRound = useCallback(
    (roundNum: number, keepEnergy = false) => {
      const prevP1Energy = keepEnergy ? Math.min(MAX_ENERGY, p1Ref.current.energy + 15) : 30;
      const prevP2Energy = keepEnergy ? Math.min(MAX_ENERGY, p2Ref.current.energy + 15) : 30;

      p1Ref.current = createFighter(FIGHTERS[p1Choice], 185, 1);
      p2Ref.current = createFighter(FIGHTERS[p2Choice], STAGE_W - 185, -1);
      p1Ref.current.energy = prevP1Energy;
      p2Ref.current.energy = prevP2Energy;

      projectilesRef.current = [];
      sparksRef.current = [];
      calloutsRef.current = [];
      timerRef.current = 99;
      roundRef.current = roundNum;
      hitStopRef.current = 0;
      shakeRef.current = 0;
      superFlashRef.current = 0;
      phaseTimerRef.current = 80; // ~1.3s intro
      matchStateRef.current = 'ROUND_INTRO';
      setMatchState('ROUND_INTRO');
      playSfx('bell');
      syncHud({
        bannerText: `ROUND ${roundNum}`,
        bannerSub: 'GET READY',
        matchWinner: '',
      });
    },
    [p1Choice, p2Choice, playSfx, syncHud]
  );

  const clearTouchInputs = useCallback(() => {
    touchKeysRef.current = {};
  }, []);

  const triggerHaptic = useCallback((ms = 12) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore on devices without vibration support
    }
  }, []);

  const attemptLandscapeLock = useCallback(async () => {
    try {
      const orientation = screen.orientation as unknown as {
        lock?: (o: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
        setRotateHintMsg('');
        return true;
      }
    } catch {
      // iOS Safari or OS rotation lock may reject programmatic lock
    }
    setRotateHintMsg('Turn your phone sideways or unlock auto-rotate to play in widescreen.');
    return false;
  }, []);

  const enterFullscreen = useCallback(
    async (autoRotatePhone = true) => {
      setIsFullscreen(true);
      setDismissRotatePrompt(false);
      setRotateHintMsg('');

      const el = cabinetRef.current as
        | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
        | null;

      if (el) {
        try {
          if (typeof el.requestFullscreen === 'function') {
            await el.requestFullscreen();
            nativeFsEnteredRef.current = true;
          } else if (typeof el.webkitRequestFullscreen === 'function') {
            await el.webkitRequestFullscreen();
            nativeFsEnteredRef.current = true;
          }
        } catch {
          // Fallback to full-viewport CSS fullscreen overlay cleanly
          nativeFsEnteredRef.current = false;
        }
      }

      if (autoRotatePhone && (isPhoneViewport || isMobileOrTablet)) {
        await attemptLandscapeLock();
      }
    },
    [attemptLandscapeLock, isPhoneViewport, isMobileOrTablet]
  );

  const exitFullscreen = useCallback(async () => {
    clearTouchInputs();
    setTouchCursors([]);
    setIsFullscreen(false);
    setRotateHintMsg('');
    nativeFsEnteredRef.current = false;

    try {
      const orientation = screen.orientation as unknown as { unlock?: () => void };
      if (orientation && typeof orientation.unlock === 'function') {
        orientation.unlock();
      }
    } catch {
      // ignore
    }

    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // ignore
    }
  }, [clearTouchInputs]);

  // Keep viewport orientation, Android/iOS/tablet detection, body scroll lock, and native fullscreen in sync
  useEffect(() => {
    const handleViewportUpdate = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortrait(h > w);
      setIsPhoneViewport(Math.min(w, h) < 768);
      setIsMobileOrTablet(detectMobileOrTablet());
      if (w > h) {
        setRotateHintMsg('');
      }
    };

    const handleFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const activeEl = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (!activeEl && nativeFsEnteredRef.current) {
        nativeFsEnteredRef.current = false;
        clearTouchInputs();
        setTouchCursors([]);
        setIsFullscreen(false);
      }
    };

    handleViewportUpdate();
    window.addEventListener('resize', handleViewportUpdate);
    window.addEventListener('orientationchange', handleViewportUpdate);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('resize', handleViewportUpdate);
      window.removeEventListener('orientationchange', handleViewportUpdate);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, [clearTouchInputs]);

  useEffect(() => {
    if (isFullscreen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isFullscreen]);

  useEffect(() => {
    return () => {
      try {
        const orientation = screen.orientation as unknown as { unlock?: () => void };
        orientation?.unlock?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const startMatch = useCallback(() => {
    p1WinsRef.current = 0;
    p2WinsRef.current = 0;
    p1ScoreRef.current = 0;
    p2ScoreRef.current = 0;
    p1MaxComboRef.current = 0;
    p2MaxComboRef.current = 0;
    p1PerfectRef.current = 0;
    p2PerfectRef.current = 0;
    setScoreSubmitted(false);
    setSavedRank(null);
    setSavedEntryId(null);
    setGlobalPublishStatus('idle');
    setGlobalPublishMsg('');
    setConfirmClearBoard(false);
    setShowControlsModal(false);
    setShowLeaderboardModal(false);
    setListeningTarget(null);
    setActiveSoundbite(null);
    if (victoryVoiceTimeoutRef.current !== null) {
      window.clearTimeout(victoryVoiceTimeoutRef.current);
      victoryVoiceTimeoutRef.current = null;
    }
    void enterFullscreen(true);
    startRound(1, false);
  }, [enterFullscreen, startRound]);

  const togglePause = useCallback(() => {
    if (matchStateRef.current === 'FIGHTING') {
      matchStateRef.current = 'PAUSED';
      setMatchState('PAUSED');
    } else if (matchStateRef.current === 'PAUSED') {
      matchStateRef.current = 'FIGHTING';
      setMatchState('FIGHTING');
    }
  }, []);

  const openControlsCustomizer = useCallback(() => {
    if (matchStateRef.current === 'FIGHTING') {
      matchStateRef.current = 'PAUSED';
      setMatchState('PAUSED');
    }
    setShowLeaderboardModal(false);
    setListeningTarget(null);
    setControlsTab(isMobileOrTablet ? 'touch' : 'p1');
    setShowControlsModal(true);
  }, [isMobileOrTablet]);

  const openLeaderboard = useCallback(() => {
    if (matchStateRef.current === 'FIGHTING') {
      matchStateRef.current = 'PAUSED';
      setMatchState('PAUSED');
    }
    setShowControlsModal(false);
    setConfirmClearBoard(false);
    setShowLeaderboardModal(true);
  }, []);

  const publishEntryToGlobal = useCallback(
    async (entry: LeaderboardEntry, activeUser: User) => {
      const globalDocId = `player_${activeUser.uid}`;
      const path = `leaderboard/${globalDocId}`;
      // Strictly sanitize payload to match firebase-blueprint.json & firestore.rules verbatim
      const safeName =
        entry.playerName.replace(/[^a-zA-Z0-9 _\-.]/g, '').trim().slice(0, 18) || 'Fighter';
      const safeScore = Math.max(0, Math.min(100000, Math.round(entry.score)));
      const allowedFighters = ['RYO', 'THOR', 'KENJI', 'KAI', 'SORA'];
      const safeFighter = allowedFighters.includes(entry.fighter) ? entry.fighter : 'RYO';
      const safeOpponent = allowedFighters.includes(entry.opponent) ? entry.opponent : 'KAI';
      const allowedArenas = [
        'Chinese New Year',
        'Mahabharata Kurukshetra',
        'Neon Rooftop Dojo',
      ];
      const safeArena =
        entry.arena && allowedArenas.includes(entry.arena) ? entry.arena : 'Chinese New Year';
      const allowedRounds = ['2-0', '2-1', '1-0', '1-2', '0-2', '1-1', '0-0'];
      const safeRounds = allowedRounds.includes(entry.roundsRecord) ? entry.roundsRecord : '2-0';

      try {
        const docRef = doc(db, 'leaderboard', globalDocId);
        let existingBestScore = -1;
        try {
          const existingSnap = await getDoc(docRef);
          if (existingSnap.exists()) {
            const d = existingSnap.data();
            if (typeof d.score === 'number') {
              existingBestScore = d.score;
            }
          }
        } catch {
          // Proceed to write if read check unavailable
        }

        if (existingBestScore > safeScore) {
          setSavedEntryId(globalDocId);
          setGlobalPublishStatus('published');
          setGlobalPublishMsg(
            `Your all-time Best Score (${existingBestScore.toLocaleString()} PTS) stays on the Global Leaderboard!`
          );
          setLeaderboardScope('global');
          return;
        }

        await setDoc(docRef, {
          authorId: activeUser.uid,
          playerName: safeName,
          score: safeScore,
          fighter: safeFighter,
          opponent: safeOpponent,
          arena: safeArena,
          mode: entry.mode.slice(0, 24) || 'vs CPU',
          roundsRecord: safeRounds,
          maxCombo: Math.max(0, Math.min(99, Math.round(entry.maxCombo))),
          perfectRounds: Math.max(0, Math.min(3, Math.round(entry.perfectRounds))),
          createdAt: serverTimestamp(),
        });
        setSavedEntryId(globalDocId);
        setGlobalPublishStatus('published');
        setGlobalPublishMsg(
          existingBestScore >= 0
            ? `New Personal Best (${safeScore.toLocaleString()} PTS) updated on Global Leaderboard!`
            : `Your Best Score (${safeScore.toLocaleString()} PTS) is live for all players!`
        );
        setLeaderboardScope('global');
      } catch (error) {
        setGlobalPublishStatus('error');
        setGlobalPublishMsg('Saved on this device. Could not sync globally right now.');
        try {
          handleFirestoreError(error, OperationType.WRITE, path);
        } catch {
          // Structured error logged
        }
      }
    },
    []
  );

  const handleSaveLeaderboardScore = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (isPublishingGlobal) return;
      if (scoreSubmitted && globalPublishStatus === 'published') return;

      const winner = hud.matchWinner;
      if (!winner) return;

      const isP2Submitting = mode === '2p' && winner === 'P2';
      const sanitizedName = winnerNameInput
        .replace(/[^a-zA-Z0-9 _\-.]/g, '')
        .trim()
        .slice(0, 18);
      const finalName = sanitizedName || (isP2Submitting ? 'Player 2' : 'Fighter');
      try {
        localStorage.setItem(LAST_PLAYER_NAME_STORAGE_KEY, finalName);
      } catch {
        // ignore
      }

      const activeFighter = isP2Submitting ? p2Ref.current.preset.name : p1Ref.current.preset.name;
      const opponentFighter = isP2Submitting ? p1Ref.current.preset.name : p2Ref.current.preset.name;
      const arenaPreset = ARENAS.find((a) => a.id === arenaRef.current) || ARENAS[0];
      const diffLabel =
        difficulty === 'master' ? 'Master' : difficulty === 'rookie' ? 'Rookie' : 'Fighter';
      const modeLabel = mode === 'cpu' ? `vs CPU (${diffLabel})` : `2P (${isP2Submitting ? 'P2' : 'P1'})`;
      const roundsRecord = isP2Submitting
        ? `${hud.p2Wins}-${hud.p1Wins}`
        : `${hud.p1Wins}-${hud.p2Wins}`;

      const entryId = savedEntryId || `sc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const newEntry: LeaderboardEntry = {
        id: entryId,
        authorId: authUser?.uid,
        playerName: finalName,
        score: Math.max(0, Math.min(100000, Math.round(hud.winnerScore))),
        fighter: activeFighter,
        opponent: opponentFighter,
        arena: arenaPreset.name,
        mode: modeLabel,
        roundsRecord,
        maxCombo: hud.winnerMaxCombo,
        perfectRounds: hud.winnerPerfectRounds,
        createdAt: Date.now(),
        source: 'local',
      };

      // 1. Always save locally first (deduplicating per player so each player keeps their Best Score)
      if (!scoreSubmitted) {
        setLeaderboard((prev) => {
          const next = sortLeaderboardEntries([...prev, newEntry]);
          const key = newEntry.authorId
            ? `uid:${newEntry.authorId}`
            : `name:${newEntry.playerName.trim().toLowerCase()}`;
          const idx = next.findIndex(
            (item) =>
              (item.authorId ? `uid:${item.authorId}` : `name:${item.playerName.trim().toLowerCase()}`) ===
              key
          );
          setSavedRank(idx >= 0 ? idx + 1 : null);
          return next;
        });
        setWinnerNameInput(finalName);
        setSavedEntryId(newEntry.id);
        setScoreSubmitted(true);
      }

      // 2. Publish/Update player's Best Score on Firebase Global Leaderboard
      setIsPublishingGlobal(true);
      try {
        let user = auth.currentUser;
        if (!user) {
          const cred = await signInWithGoogle();
          user = cred.user;
        }
        if (user) {
          await publishEntryToGlobal(newEntry, user);
        } else {
          setGlobalPublishStatus('local_only');
          setGlobalPublishMsg('Saved on this device. Sign in with Google to post globally.');
        }
      } catch {
        setGlobalPublishStatus('local_only');
        setGlobalPublishMsg('Saved locally on this device. Tap below to sign in & post globally.');
      } finally {
        setIsPublishingGlobal(false);
      }
    },
    [
      authUser?.uid,
      difficulty,
      globalPublishStatus,
      hud.matchWinner,
      hud.p1Wins,
      hud.p2Wins,
      hud.winnerMaxCombo,
      hud.winnerPerfectRounds,
      hud.winnerScore,
      isPublishingGlobal,
      mode,
      publishEntryToGlobal,
      savedEntryId,
      scoreSubmitted,
      winnerNameInput,
    ]
  );

  const handleDeleteGlobalEntry = useCallback(async (entryId: string) => {
    if (!auth.currentUser) return;
    const path = `leaderboard/${entryId}`;
    try {
      await deleteDoc(doc(db, 'leaderboard', entryId));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch {
        // Structured error logged
      }
    }
  }, []);

  const handleGoogleAuthToggle = useCallback(async () => {
    try {
      if (authUser) {
        await signOutUser();
      } else {
        await signInWithGoogle();
      }
    } catch {
      // User closed popup or auth cancelled
    }
  }, [authUser]);

  const handleClearLeaderboard = useCallback(() => {
    if (!confirmClearBoard) {
      setConfirmClearBoard(true);
      return;
    }
    setLeaderboard([]);
    setMatchRecord(DEFAULT_MATCH_RECORD);
    setSavedEntryId(null);
    setSavedRank(null);
    setConfirmClearBoard(false);
  }, [confirmClearBoard]);

  const resetAllBindings = useCallback(() => {
    setListeningTarget(null);
    setKeyBindings(DEFAULT_KEY_BINDINGS);
    setTouchPrefs(DEFAULT_TOUCH_PREFS);
  }, []);

  // Keyboard Listeners (custom key rebinding + fighting controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const code = e.code;

      // Capture custom keybinding when listening inside the Customize Keys modal
      if (listeningTarget) {
        e.preventDefault();
        e.stopPropagation();
        if (code === 'Escape') {
          setListeningTarget(null);
          return;
        }
        setKeyBindings((prev) => {
          const playerMap = { ...prev[listeningTarget.player] };
          const oldCode = playerMap[listeningTarget.action];
          // If another action on the same player already uses this key, swap them cleanly
          (Object.keys(playerMap) as ControlAction[]).forEach((act) => {
            if (act !== listeningTarget.action && playerMap[act] === code) {
              playerMap[act] = oldCode;
            }
          });
          playerMap[listeningTarget.action] = code;
          return {
            ...prev,
            [listeningTarget.player]: playerMap,
          };
        });
        setListeningTarget(null);
        return;
      }

      // Close controls or leaderboard modal on Escape
      if (showControlsModal && code === 'Escape') {
        e.preventDefault();
        setShowControlsModal(false);
        return;
      }

      if (showLeaderboardModal && code === 'Escape') {
        e.preventDefault();
        setShowLeaderboardModal(false);
        setConfirmClearBoard(false);
        return;
      }

      keysRef.current[code] = true;

      if (matchStateRef.current === 'FIGHTING') {
        const kb = keyBindingsRef.current;
        const boundCodes = new Set([
          ...Object.values(kb.p1),
          ...Object.values(kb.p2),
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
        ]);
        if (boundCodes.has(code)) {
          e.preventDefault();
        }
      }

      if (code === 'Escape' && (matchStateRef.current === 'FIGHTING' || matchStateRef.current === 'PAUSED')) {
        e.preventDefault();
        togglePause();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [listeningTarget, showControlsModal, showLeaderboardModal, togglePause]);

  // Helper to trigger attack on a fighter
  const triggerAttack = useCallback(
    (fighter: FighterRuntime, owner: 1 | 2, kind: 'punch' | 'kick' | 'special' | 'super') => {
      if (
        fighter.action === 'hurt' ||
        fighter.action === 'ko' ||
        fighter.action === 'victory' ||
        fighter.action === 'punch' ||
        fighter.action === 'kick' ||
        fighter.action === 'special' ||
        fighter.action === 'super'
      ) {
        return;
      }

      if (kind === 'special') {
        if (fighter.specialCooldown > 0 || fighter.energy < 25) return;
        fighter.energy = Math.max(0, fighter.energy - 25);
        fighter.specialCooldown = 48;
        fighter.action = 'special';
        fighter.actionTimer = 0;
        fighter.actionDuration = 26;
        fighter.hasHitCurrentAttack = false;
        playSfx('special');
        playCharacterSoundbite(fighter.preset, 'special');
        projectilesRef.current.push({
          owner,
          x: fighter.x + fighter.facing * 42,
          y: fighter.y - 68,
          vx: fighter.facing * fighter.preset.projectileSpeed,
          radius: fighter.preset.projectileStyle === 'chakra' ? 17 : 15,
          damage: Math.round(13 * fighter.preset.power),
          color: fighter.preset.accent,
          glow: fighter.preset.secondary,
          style: fighter.preset.projectileStyle,
          isSuper: false,
          life: 110,
        });
        spawnSparks(fighter.x + fighter.facing * 36, fighter.y - 68, fighter.preset.accent, 8, 4);
        return;
      }

      if (kind === 'super') {
        if (fighter.energy < MAX_ENERGY) return;
        fighter.energy = 0;
        fighter.action = 'super';
        fighter.actionTimer = 0;
        fighter.actionDuration = 34;
        fighter.hasHitCurrentAttack = false;
        superFlashRef.current = 18;
        shakeRef.current = 8;
        playSfx('super');
        playCharacterSoundbite(fighter.preset, 'super');
        spawnCallout(fighter.preset.specialName + '!', fighter.x, fighter.y - 130, fighter.preset.accent);
        projectilesRef.current.push({
          owner,
          x: fighter.x + fighter.facing * 48,
          y: fighter.y - 68,
          vx: fighter.facing * (fighter.preset.projectileSpeed + 2.4),
          radius: 26,
          damage: Math.round(28 * fighter.preset.power),
          color: '#ffffff',
          glow: fighter.preset.accent,
          style: fighter.preset.projectileStyle,
          isSuper: true,
          life: 120,
        });
        spawnSparks(fighter.x + fighter.facing * 42, fighter.y - 68, '#ffffff', 16, 7);
        return;
      }

      fighter.action = kind;
      fighter.actionTimer = 0;
      fighter.actionDuration = kind === 'punch' ? 16 : 24;
      fighter.hasHitCurrentAttack = false;
      playSfx(kind);
    },
    [playSfx, playCharacterSoundbite]
  );

  // Main 60 FPS Fighting Simulation + Canvas Renderer
  useEffect(() => {
    let rafId = 0;
    let frameCount = 0;

    const isPressed = (code: string) => Boolean(keysRef.current[code] || touchKeysRef.current[code]);

    const applyHit = (
      attacker: FighterRuntime,
      defender: FighterRuntime,
      damage: number,
      knockback: number,
      hitX: number,
      hitY: number,
      isHeavy: boolean
    ) => {
      if (defender.invulnTimer > 0 || defender.action === 'ko') return;

      const attackerIsP1 = attacker === p1Ref.current;
      const blocked = defender.isBlocking && defender.y >= GROUND_Y - 4;
      if (blocked) {
        const chip = Math.max(1, Math.round(damage * 0.2));
        defender.hp = Math.max(1, defender.hp - chip);
        defender.vx = attacker.facing * (knockback * 0.65);
        defender.energy = Math.min(MAX_ENERGY, defender.energy + 8);
        attacker.energy = Math.min(MAX_ENERGY, attacker.energy + 5);
        // Reward clean defensive guard
        if (attackerIsP1) {
          p2ScoreRef.current += 40;
        } else {
          p1ScoreRef.current += 40;
        }
        hitStopRef.current = 3;
        playSfx('block');
        spawnSparks(hitX, hitY, '#38bdf8', 8, 4);
        spawnCallout('GUARD', defender.x, defender.y - 122, '#38bdf8');
        return;
      }

      defender.hp = Math.max(0, defender.hp - damage);
      defender.vx = attacker.facing * knockback;
      if (isHeavy) {
        defender.vy = -4.2;
      }
      defender.action = defender.hp <= 0 ? 'ko' : 'hurt';
      defender.actionTimer = 0;
      defender.actionDuration = isHeavy ? 22 : 14;
      defender.comboCount = 0;

      attacker.comboCount += 1;
      attacker.comboTimer = 85;
      attacker.energy = Math.min(MAX_ENERGY, attacker.energy + (isHeavy ? 16 : 11));
      defender.energy = Math.min(MAX_ENERGY, defender.energy + 9);

      const hitPoints =
        damage * 15 + (attacker.comboCount > 1 ? (attacker.comboCount - 1) * 120 : 0) + (isHeavy ? 100 : 0);
      if (attackerIsP1) {
        p1ScoreRef.current += hitPoints;
        if (attacker.comboCount > p1MaxComboRef.current) {
          p1MaxComboRef.current = attacker.comboCount;
        }
      } else {
        p2ScoreRef.current += hitPoints;
        if (attacker.comboCount > p2MaxComboRef.current) {
          p2MaxComboRef.current = attacker.comboCount;
        }
      }

      hitStopRef.current = isHeavy ? 6 : 3;
      shakeRef.current = isHeavy ? 9 : 4;
      playSfx(isHeavy ? 'heavyHit' : 'hit');
      spawnSparks(hitX, hitY, isHeavy ? '#f59e0b' : '#f8fafc', isHeavy ? 16 : 10, isHeavy ? 6.5 : 4.5);

      if (attacker.comboCount >= 2) {
        spawnCallout(`${attacker.comboCount} HIT COMBO!`, attacker.x, attacker.y - 132, '#facc15');
      } else {
        spawnCallout(`-${damage}`, defender.x, defender.y - 118, '#f87171');
      }

      // Immediately flush HUD so Combo Counter 'pop' triggers on every hit with zero lag
      syncHud();
    };

    const finishRound = (winner: 'P1' | 'P2' | 'DRAW', reason: string) => {
      if (winner === 'P1') {
        p1WinsRef.current += 1;
        p1Ref.current.action = 'victory';
        const isPerfect = p1Ref.current.hp >= MAX_HP;
        if (isPerfect) p1PerfectRef.current += 1;
        p1ScoreRef.current +=
          1000 + Math.ceil(p1Ref.current.hp) * 15 + timerRef.current * 10 + (isPerfect ? 1500 : 0);
      } else if (winner === 'P2') {
        p2WinsRef.current += 1;
        p2Ref.current.action = 'victory';
        const isPerfect = p2Ref.current.hp >= MAX_HP;
        if (isPerfect) p2PerfectRef.current += 1;
        p2ScoreRef.current +=
          1000 + Math.ceil(p2Ref.current.hp) * 15 + timerRef.current * 10 + (isPerfect ? 1500 : 0);
      }

      playSfx('ko');
      shakeRef.current = 12;

      const isMatchOver = p1WinsRef.current >= 2 || p2WinsRef.current >= 2 || roundRef.current >= 3;
      if (isMatchOver) {
        const finalWinner: 'P1' | 'P2' | 'DRAW' =
          p1WinsRef.current > p2WinsRef.current
            ? 'P1'
            : p2WinsRef.current > p1WinsRef.current
            ? 'P2'
            : 'DRAW';

        // Apply CPU difficulty multiplier to Player 1 score in CPU mode
        if (modeRef.current === 'cpu') {
          const multiplier =
            difficultyRef.current === 'master'
              ? 1.6
              : difficultyRef.current === 'fighter'
              ? 1.25
              : 1.0;
          p1ScoreRef.current = Math.round(p1ScoreRef.current * multiplier);
        }

        const isP2WinnerIn2P = modeRef.current === '2p' && finalWinner === 'P2';
        const winnerScore = isP2WinnerIn2P ? p2ScoreRef.current : p1ScoreRef.current;
        const winnerMaxCombo = isP2WinnerIn2P ? p2MaxComboRef.current : p1MaxComboRef.current;
        const winnerPerfectRounds = isP2WinnerIn2P ? p2PerfectRef.current : p1PerfectRef.current;

        // Update persistent local match record (always tracks player's highest Best Score)
        setMatchRecord((prev) => {
          if (modeRef.current === 'cpu') {
            return {
              wins: prev.wins + (finalWinner === 'P1' ? 1 : 0),
              losses: prev.losses + (finalWinner === 'P2' ? 1 : 0),
              draws: prev.draws + (finalWinner === 'DRAW' ? 1 : 0),
              bestScore: Math.max(prev.bestScore, p1ScoreRef.current),
              bestCombo: Math.max(prev.bestCombo, p1MaxComboRef.current),
            };
          }
          return {
            wins: prev.wins + (finalWinner === 'P1' || finalWinner === 'P2' ? 1 : 0),
            losses: prev.losses,
            draws: prev.draws + (finalWinner === 'DRAW' ? 1 : 0),
            bestScore: Math.max(prev.bestScore, p1ScoreRef.current, p2ScoreRef.current),
            bestCombo: Math.max(prev.bestCombo, p1MaxComboRef.current, p2MaxComboRef.current),
          };
        });

        setScoreSubmitted(false);
        setSavedRank(null);
        setSavedEntryId(null);

        matchStateRef.current = 'MATCH_OVER';
        setMatchState('MATCH_OVER');
        syncHud({
          bannerText:
            finalWinner === 'P1'
              ? `${p1Ref.current.preset.name} WINS!`
              : finalWinner === 'P2'
              ? `${p2Ref.current.preset.name} WINS!`
              : 'DOUBLE K.O.',
          bannerSub: reason,
          matchWinner: finalWinner,
          winnerScore,
          winnerMaxCombo,
          winnerPerfectRounds,
        });

        // Trigger dynamic winner character audio soundbite cleanly after KO impact
        if (finalWinner === 'P1' || finalWinner === 'P2') {
          const winningPreset = finalWinner === 'P1' ? p1Ref.current.preset : p2Ref.current.preset;
          if (victoryVoiceTimeoutRef.current !== null) {
            window.clearTimeout(victoryVoiceTimeoutRef.current);
          }
          victoryVoiceTimeoutRef.current = window.setTimeout(() => {
            victoryVoiceTimeoutRef.current = null;
            playCharacterSoundbite(winningPreset, 'victory');
          }, 260);
        }
      } else {
        matchStateRef.current = 'ROUND_OVER';
        phaseTimerRef.current = 115;
        setMatchState('ROUND_OVER');
        syncHud({
          bannerText: reason,
          bannerSub:
            winner === 'P1'
              ? `${p1Ref.current.preset.name} TAKES ROUND ${roundRef.current}`
              : winner === 'P2'
              ? `${p2Ref.current.preset.name} TAKES ROUND ${roundRef.current}`
              : 'ROUND DRAW',
        });
      }
    };

    const updateFighterPhysics = (
      fighter: FighterRuntime,
      opponent: FighterRuntime,
      moveLeft: boolean,
      moveRight: boolean,
      jump: boolean,
      crouch: boolean,
      guardBtn: boolean,
      owner: 1 | 2
    ) => {
      fighter.animTick += 1;
      if (fighter.specialCooldown > 0) fighter.specialCooldown -= 1;
      if (fighter.invulnTimer > 0) fighter.invulnTimer -= 1;
      if (fighter.comboTimer > 0) {
        fighter.comboTimer -= 1;
        if (fighter.comboTimer === 0) fighter.comboCount = 0;
      }

      // Smooth HP trail decay
      if (fighter.displayHp > fighter.hp) {
        fighter.displayHp = Math.max(fighter.hp, fighter.displayHp - 0.65);
      }

      // Auto face opponent when grounded and not mid-attack/ko
      const locked =
        fighter.action === 'punch' ||
        fighter.action === 'kick' ||
        fighter.action === 'special' ||
        fighter.action === 'super' ||
        fighter.action === 'hurt' ||
        fighter.action === 'ko' ||
        fighter.action === 'victory';

      if (!locked) {
        fighter.facing = opponent.x >= fighter.x ? 1 : -1;
      }

      // Check holding back to guard (classic Street Fighter mechanic)
      const holdingBack = (fighter.facing === 1 && moveLeft) || (fighter.facing === -1 && moveRight);
      const opponentAttacking =
        opponent.action === 'punch' ||
        opponent.action === 'kick' ||
        opponent.action === 'special' ||
        opponent.action === 'super' ||
        projectilesRef.current.some((p) => p.owner !== owner);

      fighter.isBlocking = !locked && fighter.y >= GROUND_Y - 1 && (guardBtn || (holdingBack && opponentAttacking));

      if (locked) {
        fighter.actionTimer += 1;
        fighter.vx *= 0.84;

        // Melee active hit frames
        if (
          (fighter.action === 'punch' || fighter.action === 'kick') &&
          !fighter.hasHitCurrentAttack &&
          fighter.actionTimer >= (fighter.action === 'punch' ? 4 : 7) &&
          fighter.actionTimer <= (fighter.action === 'punch' ? 10 : 15)
        ) {
          const reach = (fighter.action === 'punch' ? 68 : 84) + fighter.preset.reachBonus;
          const dist = Math.abs(fighter.x - opponent.x);
          const inFront = (opponent.x - fighter.x) * fighter.facing > -14;
          const yOverlap = Math.abs(fighter.y - opponent.y) < 76;

          if (inFront && dist <= reach && yOverlap) {
            fighter.hasHitCurrentAttack = true;
            const dmg =
              fighter.action === 'punch'
                ? Math.round(7 * fighter.preset.power)
                : Math.round(12 * fighter.preset.power);
            const kb = fighter.action === 'punch' ? 5.5 : 10.5;
            applyHit(
              fighter,
              opponent,
              dmg,
              kb,
              (fighter.x + opponent.x) / 2,
              opponent.y - 74,
              fighter.action === 'kick'
            );
          }
        }

        if (fighter.action !== 'ko' && fighter.action !== 'victory' && fighter.actionTimer >= fighter.actionDuration) {
          fighter.action = fighter.y < GROUND_Y ? 'jump' : 'idle';
          fighter.actionTimer = 0;
        }
      } else {
        // Movement
        if (fighter.isBlocking) {
          fighter.vx = 0;
          fighter.action = 'block';
        } else if (crouch && fighter.y >= GROUND_Y) {
          fighter.vx = 0;
          fighter.action = 'crouch';
        } else {
          if (moveLeft && !moveRight) {
            fighter.vx = -fighter.preset.speed;
            if (fighter.y >= GROUND_Y) fighter.action = 'walk';
          } else if (moveRight && !moveLeft) {
            fighter.vx = fighter.preset.speed;
            if (fighter.y >= GROUND_Y) fighter.action = 'walk';
          } else {
            fighter.vx *= 0.72;
            if (Math.abs(fighter.vx) < 0.2) fighter.vx = 0;
            if (fighter.y >= GROUND_Y) fighter.action = 'idle';
          }
        }

        if (jump && fighter.y >= GROUND_Y) {
          fighter.vy = -fighter.preset.jumpPower;
          fighter.action = 'jump';
          spawnSparks(fighter.x, GROUND_Y, fighter.preset.accent, 6, 2.8);
        }
      }

      // Apply gravity & velocity
      fighter.vy += GRAVITY;
      fighter.x += fighter.vx;
      fighter.y += fighter.vy;

      if (fighter.y >= GROUND_Y) {
        fighter.y = GROUND_Y;
        fighter.vy = 0;
        if (fighter.action === 'jump') {
          fighter.action = 'idle';
        }
      }

      // Arena wall bounds
      fighter.x = Math.max(46, Math.min(STAGE_W - 46, fighter.x));
    };

    const runCpuAi = (cpu: FighterRuntime, player: FighterRuntime) => {
      const dist = Math.abs(cpu.x - player.x);
      const diffParams =
        difficultyRef.current === 'rookie'
          ? { thinkRate: 24, blockChance: 0.28, specialChance: 0.14, attackChance: 0.42 }
          : difficultyRef.current === 'master'
          ? { thinkRate: 9, blockChance: 0.72, specialChance: 0.36, attackChance: 0.78 }
          : { thinkRate: 15, blockChance: 0.5, specialChance: 0.25, attackChance: 0.62 };

      const ai = aiThinkRef.current;
      ai.cooldown -= 1;

      const incomingProj = projectilesRef.current.find(
        (p) => p.owner === 1 && Math.abs(p.x - cpu.x) < 160
      );

      let left = false;
      let right = false;
      let jump = false;
      let guard = false;

      if (incomingProj && Math.random() < diffParams.blockChance) {
        if (Math.abs(incomingProj.x - cpu.x) < 95 && cpu.y >= GROUND_Y && Math.random() < 0.45) {
          jump = true;
        } else {
          guard = true;
        }
      }

      if (ai.cooldown <= 0) {
        ai.cooldown = diffParams.thinkRate + Math.floor(Math.random() * 10);
        const r = Math.random();

        if (player.action === 'punch' || player.action === 'kick') {
          ai.intent = r < diffParams.blockChance ? 'block' : 'retreat';
        } else if (dist > 140) {
          if (cpu.energy >= MAX_ENERGY && r < 0.65) {
            triggerAttack(cpu, 2, 'super');
            ai.intent = 'idle';
          } else if (cpu.energy >= 25 && cpu.specialCooldown <= 0 && r < diffParams.specialChance) {
            triggerAttack(cpu, 2, 'special');
            ai.intent = 'retreat';
          } else {
            ai.intent = r < 0.78 ? 'approach' : 'idle';
          }
        } else if (dist <= 92) {
          if (r < diffParams.attackChance) {
            if (cpu.energy >= MAX_ENERGY && Math.random() < 0.55) {
              triggerAttack(cpu, 2, 'super');
            } else {
              triggerAttack(cpu, 2, Math.random() < 0.55 ? 'punch' : 'kick');
            }
            ai.intent = 'attack';
          } else if (r < 0.82) {
            ai.intent = 'block';
          } else {
            ai.intent = 'retreat';
          }
        } else {
          ai.intent = r < 0.72 ? 'approach' : 'retreat';
        }
      }

      if (ai.intent === 'approach') {
        if (cpu.x > player.x) left = true;
        else right = true;
      } else if (ai.intent === 'retreat') {
        if (cpu.x > player.x) right = true;
        else left = true;
      } else if (ai.intent === 'block') {
        guard = true;
      }

      return { left, right, jump, crouch: false, guard };
    };

    const drawFighter = (ctx: CanvasRenderingContext2D, f: FighterRuntime) => {
      ctx.save();
      ctx.translate(f.x, f.y);

      const arch = f.preset.archetype;

      // Ground shadow scaled to fighter build
      const heightRatio = Math.max(0.35, 1 - (GROUND_Y - f.y) / 180);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 28 * f.preset.scaleX * heightRatio, 7 * heightRatio, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(f.facing * f.preset.scaleX, f.preset.scaleY);

      const bob =
        f.action === 'idle'
          ? Math.sin(f.animTick * (arch === 'shinobi' ? 0.2 : 0.14)) * (arch === 'warrior' ? 2.2 : 3.2)
          : f.action === 'walk'
          ? Math.abs(Math.sin(f.animTick * 0.24)) * -4.5
          : 0;

      const crouchOffset = f.action === 'crouch' ? 24 : 0;
      const walkSwing = f.action === 'walk' ? Math.sin(f.animTick * 0.26) * 14 : 0;
      const hurtLean = f.action === 'hurt' ? -10 : 0;

      if (f.action === 'ko') {
        ctx.translate(0, -14);
        ctx.rotate(-Math.PI / 2);
      } else {
        ctx.translate(hurtLean, bob + crouchOffset);
      }

      // Super aura glow when energy is full
      if (f.energy >= MAX_ENERGY && f.action !== 'ko') {
        ctx.save();
        ctx.strokeStyle = f.preset.accent;
        ctx.globalAlpha = 0.38 + Math.sin(f.animTick * 0.25) * 0.22;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -58, 32, 58, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const hipY = -44;
      const shoulderY = -84;
      const headY = -100;
      const wave = Math.sin(f.animTick * 0.22) * 4.5;

      // ARCHETYPE BACK ACCESSORIES (Drawn behind body)
      if (arch === 'shinobi') {
        // Empty lacquered katana scabbard (saya) strapped diagonally across back (blade is drawn in hand!)
        ctx.save();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-21, shoulderY - 11);
        ctx.lineTo(14, hipY + 4);
        ctx.stroke();
        // Silver scabbard collar (koiguchi) & emerald cord wrap
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-22, shoulderY - 12);
        ctx.lineTo(-19, shoulderY - 9);
        ctx.stroke();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-12, shoulderY - 4);
        ctx.lineTo(-6, shoulderY + 1);
        ctx.stroke();
        ctx.restore();

        // Long billowing ninja emerald scarf
        ctx.strokeStyle = f.preset.secondary;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, shoulderY + 2);
        ctx.quadraticCurveTo(-28, shoulderY + 6 + wave, -44, shoulderY + 18 - wave);
        ctx.stroke();
      } else if (arch === 'warrior') {
        // Flowing royal saffron/gold battle cape sash behind shoulders
        ctx.fillStyle = 'rgba(234, 88, 12, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-12, shoulderY + 2);
        ctx.quadraticCurveTo(-30, shoulderY + 24 + wave * 0.7, -34, hipY + 16 - wave * 0.5);
        ctx.lineTo(-14, hipY + 8);
        ctx.closePath();
        ctx.fill();
      } else if (arch === 'thunder') {
        // THOR: Majestic billowing royal crimson Asgardian war cape
        ctx.save();
        const capeGrad = ctx.createLinearGradient(-44, shoulderY, -8, hipY + 34);
        capeGrad.addColorStop(0, '#dc2626');
        capeGrad.addColorStop(0.65, '#991b1b');
        capeGrad.addColorStop(1, '#450a0a');
        ctx.fillStyle = capeGrad;
        ctx.beginPath();
        ctx.moveTo(-12, shoulderY + 1);
        ctx.quadraticCurveTo(-38, shoulderY + 28 + wave * 0.9, -46, hipY + 32 - wave * 0.85);
        ctx.lineTo(-22, hipY + 35 + wave * 0.5);
        ctx.quadraticCurveTo(-18, hipY + 10, -10, shoulderY + 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Subtle crackling ambient electric storm arcs around Thor
        if (f.animTick % 5 < 3 || f.action === 'special' || f.action === 'super' || f.action === 'victory') {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
          ctx.lineWidth = 1.8;
          const jitter = Math.sin(f.animTick * 1.7) * 5;
          ctx.beginPath();
          ctx.moveTo(-26, shoulderY + 8);
          ctx.lineTo(-33 + jitter, shoulderY + 24);
          ctx.lineTo(-24 - jitter * 0.5, hipY - 4);
          ctx.lineTo(-31 + jitter, hipY + 14);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Legs (distinct leg silhouettes & boots/wraps)
      ctx.lineCap = 'round';
      ctx.lineWidth = arch === 'warrior' ? 14 : arch === 'thunder' ? 13 : arch === 'shinobi' ? 10.5 : 12;
      ctx.strokeStyle = arch === 'warrior' ? '#9a3412' : arch === 'thunder' ? '#1e293b' : f.preset.primary;

      // Back Leg
      ctx.beginPath();
      ctx.moveTo(-6, hipY);
      ctx.lineTo(-14 - walkSwing * 0.6, -22);
      ctx.lineTo(-18 - walkSwing, -2);
      ctx.stroke();

      // Front Leg (extended during kick)
      ctx.beginPath();
      ctx.moveTo(6, hipY);
      if (f.action === 'kick') {
        ctx.lineTo(30, hipY - 10);
        ctx.lineTo(58, hipY - 22);
      } else if (f.action === 'crouch') {
        ctx.lineTo(18, -16);
        ctx.lineTo(14, -2);
      } else {
        ctx.lineTo(14 + walkSwing * 0.6, -22);
        ctx.lineTo(16 + walkSwing, -2);
      }
      ctx.stroke();

      // Shin wraps / armored greaves
      if (arch === 'warrior' || arch === 'shinobi' || arch === 'thunder') {
        ctx.strokeStyle = arch === 'thunder' ? '#94a3b8' : f.preset.secondary;
        ctx.lineWidth = arch === 'warrior' || arch === 'thunder' ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(-16 - walkSwing * 0.8, -13);
        ctx.lineTo(-18 - walkSwing, -3);
        if (f.action !== 'kick') {
          ctx.moveTo(15 + walkSwing * 0.8, -13);
          ctx.lineTo(16 + walkSwing, -3);
        }
        ctx.stroke();
      }

      // Kick flash arc (unique color & flare per archetype)
      if (f.action === 'kick' && f.actionTimer >= 6 && f.actionTimer <= 16) {
        ctx.save();
        ctx.strokeStyle = f.preset.accent;
        ctx.lineWidth = arch === 'thunder' ? 5.5 : 4;
        ctx.beginPath();
        ctx.arc(24, hipY - 14, arch === 'warrior' || arch === 'thunder' ? 44 : 38, -0.75, 0.55);
        ctx.stroke();
        if (arch === 'thunder') {
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(34, hipY - 28);
          ctx.lineTo(48, hipY - 22);
          ctx.lineTo(42, hipY - 13);
          ctx.lineTo(62, hipY - 16);
          ctx.stroke();
        }
        ctx.restore();
      }

      // TORSO (Distinct Costume per Character!)
      if (arch === 'karate') {
        // RYO: Crisp white karate gi + black belt with knotted tails
        ctx.fillStyle = f.preset.primary;
        ctx.beginPath();
        ctx.roundRect(-16, shoulderY, 32, 44, 6);
        ctx.fill();
        // Gi lapel
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-8, shoulderY);
        ctx.lineTo(2, shoulderY + 19);
        ctx.lineTo(10, shoulderY);
        ctx.stroke();
        // Black martial-arts belt
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-17, hipY - 8, 34, 7);
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(4, hipY - 3);
        ctx.lineTo(10, hipY + 12);
        ctx.stroke();
      } else if (arch === 'thunder') {
        // THOR: Forged gunmetal Asgardian scale armor + 6 glowing storm discs + silver pauldrons
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-18, shoulderY, 36, 44, 7);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(-15, shoulderY + 2, 30, 34, 5);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // 6 Iconic Glowing Asgardian Storm Armor Discs
        const discCols = [-7, 7];
        const discRows = [shoulderY + 9, shoulderY + 20, shoulderY + 30];
        for (const dx of discCols) {
          for (const dy of discRows) {
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(dx, dy, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Heavy Silver-Steel Shoulder Pauldrons + Gold Cape Clasps
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(-16, shoulderY + 4, 8.5, Math.PI, Math.PI * 2);
        ctx.arc(16, shoulderY + 4, 8.5, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-11, shoulderY + 4, 3, 0, Math.PI * 2);
        ctx.arc(11, shoulderY + 4, 3, 0, Math.PI * 2);
        ctx.fill();

        // Nordic Crimson & Silver War Belt
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(-18, hipY - 9, 36, 8);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-6, hipY - 9, 12, 8);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-3, hipY - 7, 6, 4);
      } else if (arch === 'warrior') {
        // KAI: Broad bare/armored Maha-Warrior chest with golden kavacha breastplate & pauldrons
        ctx.fillStyle = f.preset.skin;
        ctx.beginPath();
        ctx.roundRect(-18, shoulderY, 36, 44, 7);
        ctx.fill();
        // Golden royal chest armor (Kavacha)
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(-17, shoulderY + 2);
        ctx.lineTo(17, shoulderY + 2);
        ctx.lineTo(13, shoulderY + 24);
        ctx.lineTo(0, shoulderY + 30);
        ctx.lineTo(-13, shoulderY + 24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Armored shoulder pauldrons
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(-16, shoulderY + 5, 9, Math.PI, Math.PI * 2);
        ctx.arc(16, shoulderY + 5, 9, Math.PI, Math.PI * 2);
        ctx.fill();
        // Royal waist armor sash
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(-18, hipY - 9, 36, 9);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-5, hipY - 9, 10, 9);
      } else {
        // SORA: Sleek obsidian shinobi bodysuit with emerald chest straps
        ctx.fillStyle = f.preset.primary;
        ctx.beginPath();
        ctx.roundRect(-14, shoulderY, 28, 43, 6);
        ctx.fill();
        ctx.strokeStyle = f.preset.secondary;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-12, shoulderY + 2);
        ctx.lineTo(12, hipY - 6);
        ctx.moveTo(12, shoulderY + 2);
        ctx.lineTo(-12, hipY - 6);
        ctx.stroke();
        ctx.fillStyle = f.preset.secondary;
        ctx.fillRect(-14, hipY - 7, 28, 5);
      }

      // Back Arm
      ctx.lineWidth = arch === 'warrior' || arch === 'thunder' ? 11.5 : 9.5;
      ctx.strokeStyle = arch === 'shinobi' ? '#0f172a' : arch === 'thunder' ? '#334155' : f.preset.skin;
      ctx.beginPath();
      ctx.moveTo(-10, shoulderY + 6);
      if (f.action === 'block') {
        ctx.lineTo(10, shoulderY - 4);
      } else if (f.action === 'special' || f.action === 'super') {
        ctx.lineTo(28, shoulderY + 14);
      } else {
        ctx.lineTo(-20, shoulderY + 24);
      }
      ctx.stroke();

      // HEAD & UNIQUE HAIR / HEADGEAR PER ARCHETYPE
      ctx.fillStyle = f.preset.skin;
      ctx.beginPath();
      ctx.arc(0, headY, 14, 0, Math.PI * 2);
      ctx.fill();

      if (arch === 'karate') {
        // RYO: Dark spiky hair + flowing red hachimaki headband
        ctx.fillStyle = f.preset.hair;
        ctx.beginPath();
        ctx.arc(-1, headY - 4, 14, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-12, headY - 10);
        ctx.lineTo(-8, headY - 21);
        ctx.lineTo(0, headY - 14);
        ctx.lineTo(5, headY - 22);
        ctx.lineTo(11, headY - 11);
        ctx.closePath();
        ctx.fill();
        // Red headband + ribbon
        ctx.fillStyle = f.preset.secondary;
        ctx.fillRect(-14, headY - 7, 28, 4.5);
        ctx.strokeStyle = f.preset.secondary;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-14, headY - 5);
        ctx.quadraticCurveTo(-25, headY - 4 + wave, -34, headY + 4 - wave);
        ctx.stroke();
        // Eyes
        ctx.fillStyle = '#09090b';
        ctx.fillRect(5, headY - 2, 4.5, 2.5);
      } else if (arch === 'thunder') {
        // THOR: Flowing golden Viking hair + golden beard + gleaming winged silver Nordic helmet + electric cyan eyes
        // Golden mane flowing behind helmet
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.moveTo(-10, headY - 4);
        ctx.quadraticCurveTo(-22, headY + 4 + wave * 0.4, -18, headY + 17);
        ctx.lineTo(-6, headY + 12);
        ctx.closePath();
        ctx.fill();

        // Sculpted golden Viking beard along jaw
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath();
        ctx.moveTo(-4, headY + 5);
        ctx.lineTo(14, headY + 5);
        ctx.lineTo(11, headY + 15);
        ctx.lineTo(3, headY + 17);
        ctx.lineTo(-5, headY + 11);
        ctx.closePath();
        ctx.fill();

        // Gleaming Silver Asgardian Helmet Dome & Brow Guard
        const helmGrad = ctx.createLinearGradient(-15, headY - 17, 15, headY - 2);
        helmGrad.addColorStop(0, '#94a3b8');
        helmGrad.addColorStop(0.5, '#f8fafc');
        helmGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = helmGrad;
        ctx.beginPath();
        ctx.arc(0, headY - 3, 14.5, Math.PI * 0.92, Math.PI * 2.08);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-15, headY - 7, 30, 4.5);
        // Nose guard
        ctx.fillRect(9, headY - 5, 3, 7);

        // Tall Swept Silver Helmet Wings (Iconic Thor Silhouette)
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-7, headY - 7);
        ctx.lineTo(-22, headY - 25);
        ctx.lineTo(-10, headY - 18);
        ctx.lineTo(-15, headY - 27);
        ctx.lineTo(-2, headY - 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Electric Cyan Thunder Eyes
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(4.5, headY - 2.5, 5.5, 2.8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(6, headY - 2, 2.5, 1.5);
      } else if (arch === 'warrior') {
        // KAI: Dark warrior hair + tall ornate golden royal Mukut crown + tilak mark
        ctx.fillStyle = f.preset.hair;
        ctx.beginPath();
        ctx.arc(-2, headY - 3, 14, Math.PI * 0.85, Math.PI * 2);
        ctx.fill();
        // Golden Mukut (Mahabharata-inspired warrior crown)
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(-13, headY - 7);
        ctx.lineTo(-10, headY - 22);
        ctx.lineTo(-4, headY - 15);
        ctx.lineTo(0, headY - 28);
        ctx.lineTo(5, headY - 15);
        ctx.lineTo(11, headY - 22);
        ctx.lineTo(13, headY - 7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Crimson gem & tilak
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(10, headY - 6, 2.5, 5);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(5, headY - 2, 4.5, 2.6);
      } else {
        // SORA: Full dark ninja hood + face mask + silver headband plate + glowing emerald eyes
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, headY, 15, 0, Math.PI * 2);
        ctx.fill();
        // Eye slit skin band
        ctx.fillStyle = f.preset.skin;
        ctx.fillRect(1, headY - 5, 13, 6);
        // Metallic shinobi forehead plate
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-14, headY - 9, 28, 4.5);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(4, headY - 8, 6, 2.5);
        // Glowing emerald eyes
        ctx.fillStyle = '#34d399';
        ctx.fillRect(6, headY - 3, 5, 2.4);
      }

      // Front Arm (Punch / Guard / Special)
      ctx.lineWidth = arch === 'warrior' || arch === 'thunder' ? 12 : 10;
      ctx.strokeStyle = arch === 'shinobi' ? '#0f172a' : arch === 'thunder' ? '#334155' : f.preset.skin;
      ctx.beginPath();
      ctx.moveTo(8, shoulderY + 6);
      if (f.action === 'punch') {
        ctx.lineTo(52, shoulderY + 4);
      } else if (f.action === 'special' || f.action === 'super') {
        ctx.lineTo(arch === 'thunder' ? 28 : 36, arch === 'thunder' ? shoulderY - 18 : shoulderY + 10);
      } else if (f.action === 'block') {
        ctx.lineTo(18, shoulderY - 6);
      } else if (f.action === 'victory') {
        ctx.lineTo(14, shoulderY - 34);
      } else {
        ctx.lineTo(22, shoulderY + 16);
      }
      ctx.stroke();

      // Fighting Gloves / Golden Bracers / Mjölnir Hammer
      let fistX = 24;
      let fistY = shoulderY + 16;
      if (f.action === 'punch') {
        fistX = 54;
        fistY = shoulderY + 4;
      } else if (f.action === 'special' || f.action === 'super') {
        fistX = arch === 'thunder' ? 30 : 38;
        fistY = arch === 'thunder' ? shoulderY - 20 : shoulderY + 10;
      } else if (f.action === 'block') {
        fistX = 18;
        fistY = shoulderY - 6;
      } else if (f.action === 'victory') {
        fistX = 14;
        fistY = shoulderY - 36;
      }
      ctx.fillStyle = arch === 'warrior' ? '#f59e0b' : arch === 'thunder' ? '#94a3b8' : f.preset.secondary;
      ctx.beginPath();
      ctx.arc(fistX, fistY, arch === 'warrior' || arch === 'thunder' ? 8 : 7, 0, Math.PI * 2);
      ctx.fill();

      // THOR'S FORGED MJÖLNIR WAR HAMMER + SKY-TO-HAMMER THUNDERBOLT STRIKE
      if (arch === 'thunder') {
        ctx.save();
        ctx.translate(fistX, fistY);
        const hammerAngle =
          f.action === 'punch'
            ? 0.28
            : f.action === 'special' || f.action === 'super' || f.action === 'victory'
            ? -1.35
            : f.action === 'block'
            ? -0.6
            : -0.42 + Math.sin(f.animTick * 0.12) * 0.08;
        ctx.rotate(hammerAngle);

        // Leather-wrapped handle & pommel strap
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(20, 0);
        ctx.stroke();

        // Chamfered Uru Steel Hammer Head
        const headGrad = ctx.createLinearGradient(14, -12, 30, 12);
        headGrad.addColorStop(0, '#e2e8f0');
        headGrad.addColorStop(0.5, '#94a3b8');
        headGrad.addColorStop(1, '#475569');
        ctx.fillStyle = headGrad;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(14, -12, 16, 24, 3);
        ctx.fill();
        ctx.stroke();

        // Glowing Cyan Nordic Rune Core on Mjölnir
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(20, -7, 4, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(21, -4, 2, 8);
        ctx.restore();

        // Dramatic Sky-to-Hammer Thunderbolt Strike on Special / Super / Victory!
        if (
          f.action === 'special' ||
          f.action === 'super' ||
          f.action === 'victory'
        ) {
          ctx.save();
          const boltX = fistX + 6;
          const boltTargetY = fistY - 18;
          const jag1 = Math.sin(f.animTick * 2.3) * 14;
          const jag2 = Math.cos(f.animTick * 2.9) * 12;
          // Outer cyan lightning aura
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
          ctx.lineWidth = f.action === 'super' ? 8 : 5;
          ctx.beginPath();
          ctx.moveTo(boltX - 8, -320);
          ctx.lineTo(boltX + jag1, -225);
          ctx.lineTo(boltX - jag2, -165);
          ctx.lineTo(boltX + jag1 * 0.6, boltTargetY);
          ctx.stroke();
          // White-hot core bolt
          ctx.strokeStyle = '#f0f9ff';
          ctx.lineWidth = f.action === 'super' ? 3.2 : 2;
          ctx.stroke();
          // Impact storm flash around Mjölnir
          ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
          ctx.beginPath();
          ctx.arc(boltX, boltTargetY, f.action === 'super' ? 28 : 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // KAI'S FORGED ROYAL MAHABHARATA SWORD (KHANDA / TALWAR)
      if (arch === 'warrior') {
        ctx.save();
        ctx.translate(fistX, fistY);
        const swordAngle =
          f.action === 'punch'
            ? 0.22
            : f.action === 'block'
            ? -1.42
            : f.action === 'special' || f.action === 'super' || f.action === 'victory'
            ? -1.16
            : -0.58 + Math.sin(f.animTick * 0.12) * 0.06;
        ctx.rotate(swordAngle);

        // Crimson-wrapped hilt & golden pommel orb
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-11, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(-12, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Ornate curved golden crossguard
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(4, -10);
        ctx.quadraticCurveTo(9, 0, 4, 10);
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Broad Forged Royal Steel Khanda Sword Blade
        const bladeGrad = ctx.createLinearGradient(8, -6, 54, 6);
        bladeGrad.addColorStop(0, '#e2e8f0');
        bladeGrad.addColorStop(0.55, '#ffffff');
        bladeGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = bladeGrad;
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(8, -4.5);
        ctx.lineTo(44, -6);
        ctx.lineTo(55, 0);
        ctx.lineTo(44, 6);
        ctx.lineTo(8, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Golden Surya Spine Inlay down center of blade
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(45, 0);
        ctx.stroke();

        // Radiant Golden Surya Glow on Special / Super / Victory
        if (f.action === 'special' || f.action === 'super' || f.action === 'victory') {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
          ctx.lineWidth = f.action === 'super' ? 6 : 3.5;
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(57, 0);
          ctx.stroke();
        }
        ctx.restore();
      }

      // SORA'S DRAWN RAZOR-SHARP SHINOBI KATANA
      if (arch === 'shinobi') {
        ctx.save();
        ctx.translate(fistX, fistY);
        const katanaAngle =
          f.action === 'punch'
            ? 0.14
            : f.action === 'block'
            ? -1.48
            : f.action === 'special' || f.action === 'super' || f.action === 'victory'
            ? -1.12
            : -0.4 + Math.sin(f.animTick * 0.16) * 0.06;
        ctx.rotate(katanaAngle);

        // Diamond-wrapped dark & emerald katana hilt (Tsuka)
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        for (let wx = -11; wx <= 2; wx += 4) {
          ctx.beginPath();
          ctx.moveTo(wx, -2.2);
          ctx.lineTo(wx + 2, 2.2);
          ctx.stroke();
        }

        // Sleek Obsidian & Gold Circular Guard (Tsuba)
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(6, 0, 2.4, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Long Sleek Curved Shinobi Katana Blade
        const katGrad = ctx.createLinearGradient(8, -4, 58, 2);
        katGrad.addColorStop(0, '#cbd5e1');
        katGrad.addColorStop(0.5, '#f8fafc');
        katGrad.addColorStop(1, '#ffffff');
        ctx.fillStyle = katGrad;
        ctx.beginPath();
        ctx.moveTo(8, -2.4);
        ctx.quadraticCurveTo(34, -3.5, 58, -5.2); // Razor curved kissaki tip
        ctx.lineTo(53, 1.2);
        ctx.quadraticCurveTo(32, 1.6, 8, 2.4);
        ctx.closePath();
        ctx.fill();

        // Glowing Emerald Chakra Cutting Edge
        ctx.strokeStyle =
          f.action === 'special' || f.action === 'super' || f.action === 'punch'
            ? '#34d399'
            : 'rgba(52, 211, 153, 0.75)';
        ctx.lineWidth = f.action === 'super' ? 3 : 1.6;
        ctx.beginPath();
        ctx.moveTo(9, -2.5);
        ctx.quadraticCurveTo(34, -3.8, 58, -5.2);
        ctx.stroke();
        ctx.restore();
      }

      // Distinct punch / weapon slash flair per fighter
      if (f.action === 'punch' && f.actionTimer >= 3 && f.actionTimer <= 11) {
        ctx.save();
        ctx.strokeStyle = f.preset.accent;
        ctx.lineWidth = 3;
        if (arch === 'thunder') {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
          ctx.beginPath();
          ctx.arc(fistX + 20, fistY, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(fistX + 8, fistY - 14);
          ctx.lineTo(fistX + 24, fistY - 4);
          ctx.lineTo(fistX + 18, fistY + 4);
          ctx.lineTo(fistX + 34, fistY + 12);
          ctx.stroke();
        } else if (arch === 'shinobi') {
          // Razor-sharp Emerald Moonlight Katana Slash Crescent
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(fistX + 14, fistY + 2, 46, -0.78, 0.58);
          ctx.stroke();
          ctx.strokeStyle = '#ecfdf5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(fistX + 16, fistY + 2, 48, -0.7, 0.5);
          ctx.stroke();
        } else if (arch === 'warrior') {
          // Blazing Golden Royal Sword Slash Wave
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.arc(fistX + 12, fistY + 2, 44, -0.85, 0.65);
          ctx.stroke();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(fistX + 14, fistY + 2, 46, -0.75, 0.55);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Guard shield shimmer
      if (f.action === 'block') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(22, shoulderY + 12, 26, -1.1, 1.1);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawChineseNewYearArena = (ctx: CanvasRenderingContext2D) => {
      // Deep crimson-indigo festive night sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, '#120714');
      skyGrad.addColorStop(0.5, '#3b0b18');
      skyGrad.addColorStop(1, '#7c1816');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Glowing Lunar Full Moon
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.beginPath();
      ctx.arc(STAGE_W * 0.5, 96, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
      ctx.beginPath();
      ctx.arc(STAGE_W * 0.5, 96, 30, 0, Math.PI * 2);
      ctx.fill();

      // Animated Festive New Year Fireworks (4 timed bursts)
      const fireworks = [
        { cx: 145, cy: 76, phase: 0, color: '#fde047' },
        { cx: 615, cy: 68, phase: 45, color: '#fb7185' },
        { cx: 265, cy: 56, phase: 85, color: '#fb923c' },
        { cx: 505, cy: 84, phase: 120, color: '#34d399' },
      ];
      fireworks.forEach((fw) => {
        const cycle = (frameCount + fw.phase) % 150;
        if (cycle < 56) {
          const progress = cycle / 56;
          const radius = 8 + progress * 44;
          const alpha = Math.max(0, 1 - progress * 1.1);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = fw.color;
          ctx.lineWidth = 2;
          for (let ray = 0; ray < 12; ray++) {
            const ang = (Math.PI * 2 * ray) / 12;
            const rInner = Math.max(2, radius - 14);
            ctx.beginPath();
            ctx.moveTo(fw.cx + Math.cos(ang) * rInner, fw.cy + Math.sin(ang) * rInner);
            ctx.lineTo(fw.cx + Math.cos(ang) * radius, fw.cy + Math.sin(ang) * radius);
            ctx.stroke();
          }
          ctx.restore();
        }
      });

      // Animated Flying Chinese Dragons Soaring Behind the Courtyard & Pagoda
      const drawFlyingChineseDragon = (cfg: {
        baseY: number;
        speed: number;
        dir: 1 | -1;
        scale: number;
        offset: number;
        bodyColor: string;
        bellyColor: string;
        ridgeColor: string;
        glowColor: string;
        alpha: number;
        hasPearl: boolean;
      }) => {
        ctx.save();
        ctx.globalAlpha = cfg.alpha;
        const span = STAGE_W + 420;
        const rawProgress = (frameCount * cfg.speed + cfg.offset) % span;
        const headX = cfg.dir === 1 ? rawProgress - 160 : STAGE_W + 160 - rawProgress;
        const headY = cfg.baseY + Math.sin(frameCount * 0.035 + cfg.offset) * 16 * cfg.scale;

        // Glowing Flaming Pearl of Wisdom floating ahead of the dragon
        if (cfg.hasPearl) {
          const px = headX + cfg.dir * 38 * cfg.scale;
          const py = headY - 4 * cfg.scale + Math.sin(frameCount * 0.08) * 5;
          const pGlow = ctx.createRadialGradient(px, py, 2, px, py, 16 * cfg.scale);
          pGlow.addColorStop(0, '#ffffff');
          pGlow.addColorStop(0.45, '#fde047');
          pGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = pGlow;
          ctx.beginPath();
          ctx.arc(px, py, 16 * cfg.scale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Compute serpentine undulating spine points from tail to head
        const segments = 22;
        const pts: Array<{ x: number; y: number; r: number }> = [];
        for (let s = 0; s < segments; s++) {
          const t = s / (segments - 1);
          const sx = headX - cfg.dir * s * 9.5 * cfg.scale;
          const sy =
            headY +
            Math.sin(frameCount * 0.075 - s * 0.44 + cfg.offset * 0.1) *
              (13 + t * 8) *
              cfg.scale;
          const r = (1 - t * 0.72) * 8.2 * cfg.scale;
          pts.push({ x: sx, y: sy, r });
        }

        // Luminous sky trail aura behind dragon coils
        ctx.strokeStyle = cfg.glowColor;
        ctx.lineWidth = 17 * cfg.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        // Draw segmented scaly serpentine body (tail -> neck)
        for (let s = segments - 1; s >= 1; s--) {
          const pt = pts[s];
          // Golden dorsal fin ridge spine
          if (s % 2 === 0 && s < segments - 2) {
            ctx.fillStyle = cfg.ridgeColor;
            ctx.beginPath();
            ctx.moveTo(pt.x - cfg.dir * 3 * cfg.scale, pt.y - pt.r * 0.6);
            ctx.lineTo(pt.x - cfg.dir * 8 * cfg.scale, pt.y - pt.r * 1.9);
            ctx.lineTo(pt.x + cfg.dir * 3 * cfg.scale, pt.y - pt.r * 0.7);
            ctx.closePath();
            ctx.fill();
          }

          // Small clawed dragon legs at segments 5 and 13
          if (s === 5 || s === 13) {
            ctx.strokeStyle = cfg.ridgeColor;
            ctx.lineWidth = 2.2 * cfg.scale;
            const legSwing = Math.sin(frameCount * 0.12 + s) * 4 * cfg.scale;
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y + pt.r * 0.4);
            ctx.lineTo(pt.x - cfg.dir * 6 * cfg.scale + legSwing, pt.y + pt.r * 1.9);
            ctx.lineTo(pt.x + cfg.dir * 2 * cfg.scale + legSwing, pt.y + pt.r * 2.2);
            ctx.stroke();
          }

          // Outer crimson/jade scale segment
          ctx.fillStyle = cfg.bodyColor;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();

          // Bright golden belly scale stripe
          ctx.fillStyle = cfg.bellyColor;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y + pt.r * 0.25, pt.r * 0.55, 0, Math.PI);
          ctx.fill();
        }

        // Flowing Fiery Tail Plume
        const tail = pts[segments - 1];
        ctx.strokeStyle = cfg.ridgeColor;
        ctx.lineWidth = 2.5 * cfg.scale;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.quadraticCurveTo(
          tail.x - cfg.dir * 16 * cfg.scale,
          tail.y - 8 * cfg.scale,
          tail.x - cfg.dir * 28 * cfg.scale,
          tail.y + Math.sin(frameCount * 0.14) * 7 * cfg.scale
        );
        ctx.stroke();

        // Sculpted Chinese Dragon Head (facing cfg.dir)
        ctx.save();
        ctx.translate(headX, headY);
        ctx.scale(cfg.dir * cfg.scale, cfg.scale);

        // Fiery golden mane behind head
        ctx.fillStyle = cfg.ridgeColor;
        ctx.beginPath();
        ctx.moveTo(-4, -9);
        ctx.lineTo(-18, -14);
        ctx.lineTo(-10, -3);
        ctx.lineTo(-20, 4);
        ctx.lineTo(-8, 9);
        ctx.closePath();
        ctx.fill();

        // Branching golden antlers / horns
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-4, -7);
        ctx.lineTo(-16, -20);
        ctx.moveTo(-11, -14);
        ctx.lineTo(-8, -22);
        ctx.stroke();

        // Snout & Roaring Jaw
        ctx.fillStyle = cfg.bodyColor;
        ctx.beginPath();
        ctx.ellipse(2, -1, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cfg.bellyColor;
        ctx.beginPath();
        ctx.moveTo(6, 2);
        ctx.lineTo(16, 4);
        ctx.lineTo(13, 8);
        ctx.lineTo(3, 6);
        ctx.closePath();
        ctx.fill();

        // Glowing Dragon Eye
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(5, -3.5, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Flowing Animated Golden Whiskers
        const whiskWave = Math.sin(frameCount * 0.14) * 5;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.quadraticCurveTo(22, -6 + whiskWave, 28, -2 - whiskWave);
        ctx.moveTo(11, 2);
        ctx.quadraticCurveTo(20, 8 - whiskWave, 26, 5 + whiskWave);
        ctx.stroke();

        ctx.restore();
        ctx.restore();
      };

      // Distant Jade-Gold Spirit Dragon gliding high in the night sky
      drawFlyingChineseDragon({
        baseY: 54,
        speed: 0.72,
        dir: -1,
        scale: 0.66,
        offset: 480,
        bodyColor: '#047857',
        bellyColor: '#6ee7b7',
        ridgeColor: '#fde047',
        glowColor: 'rgba(52, 211, 153, 0.22)',
        alpha: 0.82,
        hasPearl: false,
      });

      // Imperial Crimson & Gold New Year Dragon chasing the Flaming Pearl across the sky
      drawFlyingChineseDragon({
        baseY: 102,
        speed: 1.05,
        dir: 1,
        scale: 1.0,
        offset: 110,
        bodyColor: '#dc2626',
        bellyColor: '#fbbf24',
        ridgeColor: '#fef08a',
        glowColor: 'rgba(251, 191, 36, 0.26)',
        alpha: 0.94,
        hasPearl: true,
      });

      // Distant Imperial Pagoda Silhouette (multi-tiered upturned eaves)
      ctx.fillStyle = '#250910';
      ctx.fillRect(0, 232, STAGE_W, GROUND_Y - 232);
      // Pagoda tiers
      const drawPagodaTier = (cx: number, topY: number, w: number, h: number) => {
        ctx.fillStyle = '#1f070c';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 - 14, topY + 12);
        ctx.quadraticCurveTo(cx - w / 2, topY + 4, cx, topY - 12);
        ctx.quadraticCurveTo(cx + w / 2, topY + 4, cx + w / 2 + 14, topY + 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#330c14';
        ctx.fillRect(cx - w / 2 + 8, topY + 12, w - 16, h);
        // Warm glowing windows
        ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
        const winCount = 3;
        for (let i = 0; i < winCount; i++) {
          const wx = cx - w / 3 + (i * (w * 2 / 3)) / (winCount - 1) - 4;
          ctx.fillRect(wx, topY + 17, 8, Math.max(8, h - 10));
        }
      };
      drawPagodaTier(STAGE_W * 0.5, 134, 86, 26);
      drawPagodaTier(STAGE_W * 0.5, 170, 128, 30);
      drawPagodaTier(STAGE_W * 0.5, 210, 178, 38);
      // Golden Spire
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(STAGE_W * 0.5, 122);
      ctx.lineTo(STAGE_W * 0.5, 102);
      ctx.stroke();

      // Vermilion Temple Pillars with Gold Trim on Left & Right
      const pillars = [38, STAGE_W - 64];
      pillars.forEach((px) => {
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(px, 64, 26, GROUND_Y - 64);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(px - 3, 76, 32, 6);
        ctx.fillRect(px - 3, 275, 32, 8);
        // Festive vertical red-gold banner
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(px + 5, 100, 16, 118);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(px + 5, 100, 16, 118);
        // Decorative gold glyphs
        ctx.fillStyle = '#fde047';
        for (let g = 0; g < 4; g++) {
          ctx.fillRect(px + 9, 114 + g * 24, 8, 8);
        }
      });

      // Overhead Garland Wire & Swaying Glowing Red New Year Lanterns
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(40, 82);
      ctx.quadraticCurveTo(STAGE_W * 0.5, 124, STAGE_W - 40, 82);
      ctx.stroke();

      const lanternXs = [105, 195, 285, 380, 475, 565, 655];
      lanternXs.forEach((lx, i) => {
        const t = (lx - 40) / (STAGE_W - 80);
        const wireY = 82 + 4 * t * (1 - t) * 21;
        const sway = Math.sin(frameCount * 0.035 + i * 0.9) * 3.5;
        const cx = lx + sway;
        const cy = wireY + 26;

        // Glow halo
        ctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.fill();

        // Hanging cord
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lx, wireY);
        ctx.lineTo(cx, cy - 12);
        ctx.stroke();

        // Lantern body
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 11, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Gold caps & tassel
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(cx - 5, cy - 14, 10, 3);
        ctx.fillRect(cx - 5, cy + 12, 10, 3);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 15);
        ctx.lineTo(cx + sway * 0.4, cy + 27);
        ctx.stroke();
      });

      // Imperial Red-Gold Stone Courtyard Floor
      const floorGrad = ctx.createLinearGradient(0, GROUND_Y - 12, 0, STAGE_H);
      floorGrad.addColorStop(0, '#451216');
      floorGrad.addColorStop(1, '#1a0709');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, GROUND_Y - 10, STAGE_W, STAGE_H - GROUND_Y + 10);

      // Golden Courtyard Tile Lines
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y - 10);
      ctx.lineTo(STAGE_W, GROUND_Y - 10);
      ctx.moveTo(0, GROUND_Y + 18);
      ctx.lineTo(STAGE_W, GROUND_Y + 18);
      for (let gx = 40; gx < STAGE_W; gx += 75) {
        ctx.moveTo(gx, GROUND_Y - 10);
        ctx.lineTo(gx + (gx - STAGE_W / 2) * 0.34, STAGE_H);
      }
      ctx.stroke();
    };

    const drawMahabharataArena = (ctx: CanvasRenderingContext2D) => {
      // Epic Kurukshetra Fiery Saffron-Crimson Dusk Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, '#1c0909');
      skyGrad.addColorStop(0.38, '#6b1d14');
      skyGrad.addColorStop(0.74, '#c2410c');
      skyGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Blazing Kurukshetra Sun Disc + Radiance Rays
      const sunX = STAGE_W * 0.5;
      const sunY = 148;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 145);
      sunGlow.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
      sunGlow.addColorStop(0.35, 'rgba(251, 191, 36, 0.45)');
      sunGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 145, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
      ctx.fill();

      // Swirling Battle Dust Clouds
      ctx.fillStyle = 'rgba(124, 45, 18, 0.35)';
      for (let c = 0; c < 4; c++) {
        const cx = ((c * 230 + frameCount * 0.25) % (STAGE_W + 180)) - 90;
        ctx.beginPath();
        ctx.ellipse(cx, 110 + (c % 2) * 28, 95, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant Hills & Kurukshetra Ridge Silhouette
      ctx.fillStyle = '#2d0f0b';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y - 10);
      ctx.lineTo(0, 245);
      ctx.quadraticCurveTo(150, 212, 300, 242);
      ctx.quadraticCurveTo(470, 218, 620, 236);
      ctx.lineTo(STAGE_W, 224);
      ctx.lineTo(STAGE_W, GROUND_Y - 10);
      ctx.closePath();
      ctx.fill();

      // Arcing Flaming War Arrows Flying Across the Kurukshetra Dusk Sky
      const arrowVolleys = [
        { startX: 60, endX: 430, peakY: 72, phase: 0, speed: 0.011 },
        { startX: 700, endX: 310, peakY: 64, phase: 0.35, speed: 0.012 },
        { startX: 140, endX: 560, peakY: 88, phase: 0.62, speed: 0.01 },
        { startX: 640, endX: 210, peakY: 82, phase: 0.84, speed: 0.0115 },
      ];
      arrowVolleys.forEach((av) => {
        const t = (frameCount * av.speed + av.phase) % 1;
        const baseY = 238;
        const cx = (av.startX + av.endX) / 2;
        const x = (1 - t) * (1 - t) * av.startX + 2 * (1 - t) * t * cx + t * t * av.endX;
        const y = (1 - t) * (1 - t) * baseY + 2 * (1 - t) * t * av.peakY + t * t * baseY;
        const tPrev = Math.max(0, t - 0.035);
        const px =
          (1 - tPrev) * (1 - tPrev) * av.startX +
          2 * (1 - tPrev) * tPrev * cx +
          tPrev * tPrev * av.endX;
        const py =
          (1 - tPrev) * (1 - tPrev) * baseY +
          2 * (1 - tPrev) * tPrev * av.peakY +
          tPrev * tPrev * baseY;
        const fade = Math.sin(t * Math.PI);
        ctx.save();
        ctx.globalAlpha = fade * 0.85;
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
        // Glowing fiery arrowhead
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Distant Marching Spear Silhouettes Along the Kurukshetra Ridge
      ctx.save();
      ctx.fillStyle = '#1f0907';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.4;
      for (let m = 0; m < 18; m++) {
        const mx = 54 + m * 38 + Math.sin(frameCount * 0.04 + m * 1.7) * 2.5;
        const my = 242 + (m % 3) * 4;
        const bob = Math.abs(Math.sin(frameCount * 0.08 + m)) * 2;
        ctx.beginPath();
        ctx.arc(mx, my - 11 - bob, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(mx - 2.5, my - 8 - bob, 5, 10);
        // Raised ancient spear / bow silhouette
        const tilt = m < 9 ? 7 : -7;
        ctx.beginPath();
        ctx.moveTo(mx, my - 4 - bob);
        ctx.lineTo(mx + tilt, my - 26 - bob);
        ctx.stroke();
      }
      ctx.restore();

      // Ancient Vedic War Chariots (Ratha) Silhouettes with Spoked Wheels
      const drawChariot = (cx: number, baseY: number, dir: 1 | -1) => {
        ctx.save();
        ctx.translate(cx, baseY);
        ctx.scale(dir, 1);
        ctx.fillStyle = '#1c0806';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.4;
        // Chariot body & curved canopy
        ctx.beginPath();
        ctx.moveTo(-26, -12);
        ctx.lineTo(22, -12);
        ctx.lineTo(14, -36);
        ctx.lineTo(-22, -32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Ornate domed roof
        ctx.beginPath();
        ctx.arc(-4, -36, 18, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Iconic 8-Spoked Mahabharata Chariot Wheel
        ctx.fillStyle = '#290d09';
        ctx.beginPath();
        ctx.arc(-4, -12, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        for (let sp = 0; sp < 8; sp++) {
          const a = (Math.PI * 2 * sp) / 8 + frameCount * 0.008;
          ctx.beginPath();
          ctx.moveTo(-4, -12);
          ctx.lineTo(-4 + Math.cos(a) * 15, -12 + Math.sin(a) * 15);
          ctx.stroke();
        }
        // Chariot horse silhouette ahead
        ctx.fillStyle = '#1c0806';
        ctx.beginPath();
        ctx.ellipse(42, -22, 16, 8, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(30, -18, 4, 18);
        ctx.fillRect(50, -18, 4, 18);
        ctx.beginPath();
        ctx.moveTo(52, -24);
        ctx.lineTo(62, -40);
        ctx.lineTo(68, -34);
        ctx.lineTo(58, -18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawChariot(155, 294, 1);
      drawChariot(STAGE_W - 165, 294, -1);

      // Animated Dueling Mahabharata Soldiers Clashing in the Background Battlefield
      const drawDuelingSoldierPair = (
        centerX: number,
        groundY: number,
        scale: number,
        phase: number,
        weaponMode: 'sword' | 'spear' | 'mace'
      ) => {
        ctx.save();
        ctx.translate(centerX, groundY);
        ctx.scale(scale, scale);

        const cycle = Math.sin(frameCount * 0.11 + phase);
        const lunge = Math.max(0, cycle) * 6;
        const counterLunge = Math.max(0, -cycle) * 6;

        const drawBgWarrior = (
          side: -1 | 1,
          adv: number,
          swing: number,
          dhotiColor: string,
          plumeColor: string
        ) => {
          ctx.save();
          ctx.translate(side * (20 - adv), 0);
          ctx.scale(-side, 1); // Face toward center clash point

          // Legs in battle stance
          ctx.strokeStyle = '#1c0806';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-2, -16);
          ctx.lineTo(-9, 0);
          ctx.moveTo(3, -16);
          ctx.lineTo(10, 0);
          ctx.stroke();

          // Warrior dhoti & armored torso
          ctx.fillStyle = dhotiColor;
          ctx.beginPath();
          ctx.moveTo(-6, -18);
          ctx.lineTo(7, -18);
          ctx.lineTo(9, -8);
          ctx.lineTo(-8, -8);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#290d09';
          ctx.beginPath();
          ctx.roundRect(-6, -32, 12, 16, 3);
          ctx.fill();

          // Crested Vedic warrior helmet (Mukut)
          ctx.fillStyle = '#1c0806';
          ctx.beginPath();
          ctx.arc(0, -37, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = plumeColor;
          ctx.beginPath();
          ctx.moveTo(-3, -41);
          ctx.lineTo(0, -49);
          ctx.lineTo(3, -41);
          ctx.closePath();
          ctx.fill();

          // Round Vedic Battle Shield
          ctx.fillStyle = '#451a03';
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(7, -23, 5, 8, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Swinging Weapon Arm + Talwar Sword / Spear / Golden Gada Mace
          ctx.save();
          ctx.translate(3, -29);
          ctx.rotate(-0.85 + swing * 1.15);
          ctx.strokeStyle = '#1c0806';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(12, -2);
          ctx.stroke();

          if (weaponMode === 'spear') {
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-8, 0);
            ctx.lineTo(28, -4);
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(27, -7);
            ctx.lineTo(35, -4);
            ctx.lineTo(27, -1);
            ctx.closePath();
            ctx.fill();
          } else if (weaponMode === 'mace') {
            // Golden Mahabharata Gada Mace
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(8, -1);
            ctx.lineTo(24, -4);
            ctx.stroke();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(26, -4, 5.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Curved Talwar Blade
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(11, -2);
            ctx.quadraticCurveTo(22, -7, 29, -1);
            ctx.stroke();
          }
          ctx.restore();
          ctx.restore();
        };

        // Pandava (Saffron/Gold) vs Kaurava (Crimson/Bronze) Dueling Warriors
        drawBgWarrior(-1, lunge, Math.max(0, cycle), '#ea580c', '#fbbf24');
        drawBgWarrior(1, counterLunge, Math.max(0, -cycle), '#991b1b', '#f87171');

        // Bright Metallic Clash Sparks Bursting When Weapons Collide
        const impactStrength = 1 - Math.min(1, Math.abs(Math.abs(cycle) - 0.88) * 7.5);
        if (impactStrength > 0.15) {
          ctx.save();
          ctx.globalAlpha = impactStrength;
          const sparkY = -30;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.8;
          for (let sp = 0; sp < 6; sp++) {
            const ang = (Math.PI * 2 * sp) / 6 + frameCount * 0.25;
            const len = 6 + impactStrength * 8;
            ctx.beginPath();
            ctx.moveTo(0, sparkY);
            ctx.lineTo(Math.cos(ang) * len, sparkY + Math.sin(ang) * len);
            ctx.stroke();
          }
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, sparkY, 3.2 * impactStrength, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      };

      // 4 Mid-Ground Dueling Mahabharata Soldier Pairs Fighting Behind Our Heroes
      drawDuelingSoldierPair(118, 308, 0.86, 0.4, 'sword');
      drawDuelingSoldierPair(298, 304, 0.82, 1.9, 'mace');
      drawDuelingSoldierPair(468, 305, 0.84, 3.3, 'spear');
      drawDuelingSoldierPair(642, 308, 0.88, 4.7, 'sword');

      // Fluttering Saffron War Banners (Dhwaja) along Battlefield
      const flags = [
        { x: 96, h: 122, color: '#f97316' },
        { x: 256, h: 98, color: '#eab308' },
        { x: 504, h: 102, color: '#f97316' },
        { x: 664, h: 124, color: '#dc2626' },
      ];
      flags.forEach((fl, i) => {
        const topY = GROUND_Y - 26 - fl.h;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fl.x, GROUND_Y - 12);
        ctx.lineTo(fl.x, topY);
        ctx.stroke();
        // Spear tip
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(fl.x - 4, topY + 6);
        ctx.lineTo(fl.x, topY - 6);
        ctx.lineTo(fl.x + 4, topY + 6);
        ctx.closePath();
        ctx.fill();
        // Animated waving triangular Dhwaja pennant
        const flutter = Math.sin(frameCount * 0.1 + i * 1.4) * 7;
        ctx.fillStyle = fl.color;
        ctx.beginPath();
        ctx.moveTo(fl.x + 1, topY + 6);
        ctx.quadraticCurveTo(fl.x + 24, topY + 12 + flutter * 0.5, fl.x + 44, topY + 18 + flutter);
        ctx.lineTo(fl.x + 1, topY + 30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Carved Ancient Sandstone Pillars framing Left & Right edges
      [18, STAGE_W - 46].forEach((px) => {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(px, 118, 28, GROUND_Y - 118);
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px, 118, 28, GROUND_Y - 118);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(px - 5, 112, 38, 10);
        ctx.fillRect(px - 5, GROUND_Y - 24, 38, 12);
      });

      // Rising Golden-Orange Battlefield Embers
      for (let e = 0; e < 22; e++) {
        const seed = e * 73.1;
        const ex = ((seed * 19 + frameCount * (0.4 + (e % 3) * 0.25)) % STAGE_W);
        const ey = GROUND_Y - ((seed * 11 + frameCount * (0.7 + (e % 4) * 0.25)) % 260);
        const alpha = Math.max(0.15, 0.85 - (GROUND_Y - ey) / 300);
        ctx.fillStyle = e % 2 === 0 ? `rgba(253, 224, 71, ${alpha})` : `rgba(251, 146, 60, ${alpha})`;
        ctx.fillRect(ex, ey, 2.5, 2.5);
      }

      // Sacred Kurukshetra Ochre Battlefield Earth Floor
      const floorGrad = ctx.createLinearGradient(0, GROUND_Y - 12, 0, STAGE_H);
      floorGrad.addColorStop(0, '#5c2d12');
      floorGrad.addColorStop(0.5, '#3b1908');
      floorGrad.addColorStop(1, '#1a0a04');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, GROUND_Y - 10, STAGE_W, STAGE_H - GROUND_Y + 10);

      // Warm Dusty Horizon Glow & Perspective Battlefield Lines
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y - 10);
      ctx.lineTo(STAGE_W, GROUND_Y - 10);
      ctx.moveTo(0, GROUND_Y + 18);
      ctx.lineTo(STAGE_W, GROUND_Y + 18);
      for (let gx = 40; gx < STAGE_W; gx += 75) {
        ctx.moveTo(gx, GROUND_Y - 10);
        ctx.lineTo(gx + (gx - STAGE_W / 2) * 0.34, STAGE_H);
      }
      ctx.stroke();
    };

    const drawNeonDojoArena = (ctx: CanvasRenderingContext2D) => {
      // Twilight Dojo / Cyber Skyline Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, '#090d16');
      skyGrad.addColorStop(0.55, '#182235');
      skyGrad.addColorStop(1, '#312e45');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Moon / Horizon glow
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.arc(STAGE_W * 0.5, 118, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
      ctx.beginPath();
      ctx.arc(STAGE_W * 0.5, 118, 28, 0, Math.PI * 2);
      ctx.fill();

      // Distant Dojo Pagoda & City Skyline Silhouettes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 210, STAGE_W, GROUND_Y - 210);
      ctx.beginPath();
      ctx.moveTo(290, 210);
      ctx.lineTo(380, 168);
      ctx.lineTo(470, 210);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(328, 196, 104, 28);

      // Side skyscrapers with neon window strips
      ctx.fillStyle = '#111827';
      ctx.fillRect(30, 140, 76, 186);
      ctx.fillRect(122, 178, 64, 148);
      ctx.fillRect(574, 172, 68, 154);
      ctx.fillRect(658, 134, 78, 192);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.fillRect(42, 156, 52, 4);
      ctx.fillRect(670, 152, 54, 4);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.fillRect(134, 194, 40, 3);
      ctx.fillRect(586, 188, 44, 3);

      // Swaying Neon Paper Lanterns
      const lanterns = [110, 250, 510, 650];
      lanterns.forEach((lx, i) => {
        const sway = Math.sin(frameCount * 0.03 + i) * 2.5;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx, 120);
        ctx.lineTo(lx + sway, 150);
        ctx.stroke();

        ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.85)' : 'rgba(244, 63, 94, 0.85)';
        ctx.beginPath();
        ctx.ellipse(lx + sway, 158, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(244, 63, 94, 0.22)';
        ctx.beginPath();
        ctx.arc(lx + sway, 158, 18, 0, Math.PI * 2);
        ctx.fill();
      });

      // Arena Street / Dojo Timber Floor
      const floorGrad = ctx.createLinearGradient(0, GROUND_Y - 12, 0, STAGE_H);
      floorGrad.addColorStop(0, '#1e293b');
      floorGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, GROUND_Y - 10, STAGE_W, STAGE_H - GROUND_Y + 10);

      // Perspective floor lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y - 10);
      ctx.lineTo(STAGE_W, GROUND_Y - 10);
      ctx.moveTo(0, GROUND_Y + 18);
      ctx.lineTo(STAGE_W, GROUND_Y + 18);
      for (let gx = 40; gx < STAGE_W; gx += 75) {
        ctx.moveTo(gx, GROUND_Y - 10);
        ctx.lineTo(gx + (gx - STAGE_W / 2) * 0.32, STAGE_H);
      }
      ctx.stroke();
    };

    const renderArena = (ctx: CanvasRenderingContext2D) => {
      ctx.save();

      // Screen shake
      if (shakeRef.current > 0) {
        const sx = (Math.random() - 0.5) * shakeRef.current;
        const sy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(sx, sy);
      }

      // Render Selected Arena Stage
      if (arenaRef.current === 'cny_festival') {
        drawChineseNewYearArena(ctx);
      } else if (arenaRef.current === 'mahabharata') {
        drawMahabharataArena(ctx);
      } else {
        drawNeonDojoArena(ctx);
      }

      // Super Move Flash Backdrop
      if (superFlashRef.current > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${superFlashRef.current / 32})`;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // Draw Fighters
      drawFighter(ctx, p1Ref.current);
      drawFighter(ctx, p2Ref.current);

      // Draw Distinct Projectiles per Character (Orb, Fireball, Surya Chakra, Wind Shuriken)
      for (const p of projectilesRef.current) {
        ctx.save();
        ctx.translate(p.x, p.y);
        const dir = Math.sign(p.vx) || 1;

        if (p.style === 'chakra') {
          // Spinning Golden Spiked Surya Chakra Disc
          ctx.rotate(frameCount * 0.35 * dir);
          const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.9);
          aura.addColorStop(0, '#ffffff');
          aura.addColorStop(0.5, '#fde047');
          aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 0.85, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          for (let tooth = 0; tooth < 8; tooth++) {
            const ang = (Math.PI * 2 * tooth) / 8;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang - 0.18) * p.radius * 0.8, Math.sin(ang - 0.18) * p.radius * 0.8);
            ctx.lineTo(Math.cos(ang) * p.radius * 1.35, Math.sin(ang) * p.radius * 1.35);
            ctx.lineTo(Math.cos(ang + 0.18) * p.radius * 0.8, Math.sin(ang + 0.18) * p.radius * 0.8);
            ctx.closePath();
            ctx.fill();
          }
        } else if (p.style === 'shuriken') {
          // Spinning 4-Blade Emerald Tempest Shuriken
          ctx.rotate(frameCount * 0.45 * dir);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ecfdf5';
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let b = 0; b < 4; b++) {
            const ang = (Math.PI / 2) * b;
            ctx.lineTo(Math.cos(ang) * p.radius * 1.35, Math.sin(ang) * p.radius * 1.35);
            ctx.lineTo(Math.cos(ang + 0.42) * p.radius * 0.38, Math.sin(ang + 0.42) * p.radius * 0.38);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (p.style === 'hammer') {
          // THOR: Spinning Electrified Mjölnir War Hammer with Jagged Lightning Trail
          const stormGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 2.2);
          stormGrad.addColorStop(0, '#ffffff');
          stormGrad.addColorStop(0.4, '#38bdf8');
          stormGrad.addColorStop(0.8, 'rgba(14, 165, 233, 0.35)');
          stormGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = stormGrad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Trailing jagged cyan thunderbolt arcs
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = p.isSuper ? 3 : 2;
          ctx.beginPath();
          ctx.moveTo(-dir * p.radius * 0.4, 0);
          ctx.lineTo(-dir * p.radius * 1.4, -p.radius * 0.55);
          ctx.lineTo(-dir * p.radius * 1.9, p.radius * 0.25);
          ctx.lineTo(-dir * p.radius * 2.8, -p.radius * 0.35);
          ctx.stroke();

          // Fast-spinning Forged Mjölnir Hammer
          ctx.save();
          ctx.rotate(frameCount * 0.48 * dir);
          const sc = p.isSuper ? 1.35 : 1.0;
          ctx.scale(sc, sc);
          // Handle
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(6, 0);
          ctx.stroke();
          // Silver-Steel Hammer Head
          ctx.fillStyle = '#e2e8f0';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(2, -10, 13, 20, 2.5);
          ctx.fill();
          ctx.stroke();
          // Glowing Rune
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(7, -5, 3, 10);
          ctx.restore();
        } else {
          // Classic Electric Hadou Energy Wave Orb
          const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.9);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.45, p.color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = p.glow;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.ellipse(-dir * p.radius, 0, p.radius * 1.4, p.radius * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Sparks
      for (const s of sparksRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
        ctx.restore();
      }

      // Draw Floating Callouts
      for (const c of calloutsRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (c.life / c.maxLife) * 1.5);
        ctx.font = '700 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(c.text, c.x + 1, c.y + 1);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (timestamp: number) => {
      frameCount += 1;

      if (shakeRef.current > 0) shakeRef.current *= 0.85;
      if (shakeRef.current < 0.3) shakeRef.current = 0;
      if (superFlashRef.current > 0) superFlashRef.current -= 1;

      if (matchStateRef.current === 'ROUND_INTRO') {
        phaseTimerRef.current -= 1;
        p1Ref.current.animTick += 1;
        p2Ref.current.animTick += 1;
        if (phaseTimerRef.current === 25) {
          syncHud({ bannerText: 'FIGHT!', bannerSub: '' });
          playSfx('bell');
        }
        if (phaseTimerRef.current <= 0) {
          matchStateRef.current = 'FIGHTING';
          lastSecondRef.current = timestamp;
          setMatchState('FIGHTING');
          syncHud({ bannerText: '', bannerSub: '' });
        }
      } else if (matchStateRef.current === 'ROUND_OVER') {
        phaseTimerRef.current -= 1;
        p1Ref.current.animTick += 1;
        p2Ref.current.animTick += 1;
        if (phaseTimerRef.current <= 0) {
          startRound(roundRef.current + 1, true);
        }
      } else if (matchStateRef.current === 'FIGHTING') {
        if (hitStopRef.current > 0) {
          hitStopRef.current -= 1;
        } else {
          // Timer countdown
          if (timestamp - lastSecondRef.current >= 1000) {
            lastSecondRef.current = timestamp;
            timerRef.current = Math.max(0, timerRef.current - 1);
            if (timerRef.current === 0) {
              if (p1Ref.current.hp > p2Ref.current.hp) finishRound('P1', 'TIME OVER');
              else if (p2Ref.current.hp > p1Ref.current.hp) finishRound('P2', 'TIME OVER');
              else finishRound('DRAW', 'TIME OVER');
            }
          }

          // P1 Controls: Customized keyboard bindings + dedicated mobile/tablet touch inputs
          const p1Keys = keyBindingsRef.current.p1;
          const p1BoundSet = new Set(Object.values(p1Keys));
          const p1Left =
            Boolean(keysRef.current[p1Keys.left]) ||
            Boolean(touchKeysRef.current['touch_p1_left']) ||
            (modeRef.current === 'cpu' && !p1BoundSet.has('ArrowLeft') && Boolean(keysRef.current['ArrowLeft']));
          const p1Right =
            Boolean(keysRef.current[p1Keys.right]) ||
            Boolean(touchKeysRef.current['touch_p1_right']) ||
            (modeRef.current === 'cpu' && !p1BoundSet.has('ArrowRight') && Boolean(keysRef.current['ArrowRight']));
          const p1Jump =
            Boolean(keysRef.current[p1Keys.jump]) ||
            Boolean(touchKeysRef.current['touch_p1_jump']) ||
            (modeRef.current === 'cpu' && !p1BoundSet.has('ArrowUp') && Boolean(keysRef.current['ArrowUp']));
          const p1Crouch =
            Boolean(keysRef.current[p1Keys.crouch]) ||
            Boolean(touchKeysRef.current['touch_p1_crouch']) ||
            (modeRef.current === 'cpu' && !p1BoundSet.has('ArrowDown') && Boolean(keysRef.current['ArrowDown']));
          const p1Guard =
            Boolean(keysRef.current[p1Keys.guard]) || Boolean(touchKeysRef.current['touch_p1_guard']);

          if (keysRef.current[p1Keys.punch]) {
            triggerAttack(p1Ref.current, 1, 'punch');
          }
          if (keysRef.current[p1Keys.kick]) {
            triggerAttack(p1Ref.current, 1, 'kick');
          }
          if (keysRef.current[p1Keys.special]) {
            triggerAttack(p1Ref.current, 1, 'special');
          }
          if (keysRef.current[p1Keys.super]) {
            triggerAttack(p1Ref.current, 1, 'super');
          }

          updateFighterPhysics(
            p1Ref.current,
            p2Ref.current,
            p1Left,
            p1Right,
            p1Jump,
            p1Crouch,
            p1Guard,
            1
          );

          // P2 Controls: Either CPU AI or Local 2P (customized P2 bindings + tablet P2 touch)
          if (modeRef.current === 'cpu') {
            const aiMove = runCpuAi(p2Ref.current, p1Ref.current);
            updateFighterPhysics(
              p2Ref.current,
              p1Ref.current,
              aiMove.left,
              aiMove.right,
              aiMove.jump,
              aiMove.crouch,
              aiMove.guard,
              2
            );
          } else {
            const p2Keys = keyBindingsRef.current.p2;
            const p2Left =
              Boolean(keysRef.current[p2Keys.left]) || Boolean(touchKeysRef.current['touch_p2_left']);
            const p2Right =
              Boolean(keysRef.current[p2Keys.right]) || Boolean(touchKeysRef.current['touch_p2_right']);
            const p2Jump =
              Boolean(keysRef.current[p2Keys.jump]) || Boolean(touchKeysRef.current['touch_p2_jump']);
            const p2Crouch =
              Boolean(keysRef.current[p2Keys.crouch]) || Boolean(touchKeysRef.current['touch_p2_crouch']);
            const p2Guard =
              Boolean(keysRef.current[p2Keys.guard]) || Boolean(touchKeysRef.current['touch_p2_guard']);

            if (keysRef.current[p2Keys.punch]) triggerAttack(p2Ref.current, 2, 'punch');
            if (keysRef.current[p2Keys.kick]) triggerAttack(p2Ref.current, 2, 'kick');
            if (keysRef.current[p2Keys.special]) triggerAttack(p2Ref.current, 2, 'special');
            if (keysRef.current[p2Keys.super]) triggerAttack(p2Ref.current, 2, 'super');

            updateFighterPhysics(
              p2Ref.current,
              p1Ref.current,
              p2Left,
              p2Right,
              p2Jump,
              p2Crouch,
              p2Guard,
              2
            );
          }

          // Prevent fighter body overlap
          const bodyDist = Math.abs(p1Ref.current.x - p2Ref.current.x);
          const minSep = FIGHTER_W;
          if (bodyDist < minSep && Math.abs(p1Ref.current.y - p2Ref.current.y) < 70) {
            const push = (minSep - bodyDist) / 2;
            if (p1Ref.current.x <= p2Ref.current.x) {
              p1Ref.current.x = Math.max(46, p1Ref.current.x - push);
              p2Ref.current.x = Math.min(STAGE_W - 46, p2Ref.current.x + push);
            } else {
              p1Ref.current.x = Math.min(STAGE_W - 46, p1Ref.current.x + push);
              p2Ref.current.x = Math.max(46, p2Ref.current.x - push);
            }
          }

          // Update Projectiles & Check Collisions
          const activeProjs: Projectile[] = [];
          for (const proj of projectilesRef.current) {
            proj.x += proj.vx;
            proj.life -= 1;
            const target = proj.owner === 1 ? p2Ref.current : p1Ref.current;
            const attacker = proj.owner === 1 ? p1Ref.current : p2Ref.current;
            const hitBoxX = Math.abs(proj.x - target.x) < proj.radius + 24;
            const hitBoxY = proj.y > target.y - FIGHTER_H && proj.y < target.y;

            if (hitBoxX && hitBoxY) {
              applyHit(attacker, target, proj.damage, proj.isSuper ? 14 : 7.5, proj.x, proj.y, true);
              continue;
            }

            if (proj.life > 0 && proj.x > -30 && proj.x < STAGE_W + 30) {
              activeProjs.push(proj);
            }
          }
          projectilesRef.current = activeProjs;

          // Check K.O.
          if (p1Ref.current.hp <= 0 && p2Ref.current.hp <= 0) {
            finishRound('DRAW', 'DOUBLE K.O.!');
          } else if (p2Ref.current.hp <= 0) {
            finishRound('P1', p1Ref.current.hp === MAX_HP ? 'PERFECT K.O.!' : 'K.O.!');
          } else if (p1Ref.current.hp <= 0) {
            finishRound('P2', p2Ref.current.hp === MAX_HP ? 'PERFECT K.O.!' : 'K.O.!');
          }
        }
      } else if (matchStateRef.current === 'TITLE_MENU') {
        p1Ref.current.preset = FIGHTERS[p1Choice];
        p2Ref.current.preset = FIGHTERS[p2Choice];
        p1Ref.current.animTick += 1;
        p2Ref.current.animTick += 1;
      }

      // Update Sparks & Callouts
      sparksRef.current = sparksRef.current.filter((s) => {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.22;
        s.life -= 1;
        return s.life > 0;
      });
      calloutsRef.current = calloutsRef.current.filter((c) => {
        c.y -= 0.7;
        c.life -= 1;
        return c.life > 0;
      });

      // Throttle HUD React updates cleanly every 4 frames during active combat
      if (frameCount % 4 === 0 && matchStateRef.current === 'FIGHTING') {
        syncHud();
      }

      // Render Canvas at Crisp HiDPI / Retina Native Resolution (Eliminates Blur on Desktop, Mobile & Fullscreen)
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        const cssScale =
          rect.width > 0 ? Math.max(rect.width / STAGE_W, rect.height / STAGE_H) : 1;
        const renderScale = Math.min(4, Math.max(2, dpr * Math.max(1, cssScale)));
        const targetW = Math.round(STAGE_W * renderScale);
        const targetH = Math.round(STAGE_H * renderScale);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(targetW / STAGE_W, 0, 0, targetH / STAGE_H, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          renderArena(ctx);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [p1Choice, p2Choice, playSfx, playCharacterSoundbite, startRound, syncHud, triggerAttack]);

  // Multi-touch pointer-capture hold helper for touch/mouse arcade buttons
  const bindHold = (code: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      touchKeysRef.current[code] = true;
      triggerHaptic(8);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      touchKeysRef.current[code] = false;
    },
    onPointerCancel: () => {
      touchKeysRef.current[code] = false;
    },
    onLostPointerCapture: () => {
      touchKeysRef.current[code] = false;
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const handleJoystick = useCallback(
    (player: 1 | 2, dirs: { left: boolean; right: boolean; up: boolean; down: boolean }) => {
      if (player === 1) {
        touchKeysRef.current['touch_p1_left'] = dirs.left;
        touchKeysRef.current['touch_p1_right'] = dirs.right;
        touchKeysRef.current['touch_p1_jump'] = dirs.up;
        touchKeysRef.current['touch_p1_crouch'] = dirs.down;
      } else {
        touchKeysRef.current['touch_p2_left'] = dirs.left;
        touchKeysRef.current['touch_p2_right'] = dirs.right;
        touchKeysRef.current['touch_p2_jump'] = dirs.up;
        touchKeysRef.current['touch_p2_crouch'] = dirs.down;
      }
    },
    []
  );

  // Visual touch cursor tracker exclusively for Android, iOS & Tablet users (never active on computer)
  const syncTouchCursors = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!isMobileOrTablet || !touchPrefs.showCursor) return;
      const el = cabinetRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const points: Array<{ id: number; x: number; y: number }> = [];
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        points.push({
          id: t.identifier,
          x: t.clientX - rect.left,
          y: t.clientY - rect.top,
        });
      }
      setTouchCursors(points);
    },
    [isMobileOrTablet, touchPrefs.showCursor]
  );

  const fireTouchAttack = useCallback(
    (player: 1 | 2, kind: 'punch' | 'kick' | 'special' | 'super') => {
      if (matchStateRef.current !== 'FIGHTING') return;
      const fighter = player === 1 ? p1Ref.current : p2Ref.current;
      triggerAttack(fighter, player, kind);
      triggerHaptic(kind === 'super' ? 24 : kind === 'kick' || kind === 'special' ? 16 : 10);
    },
    [triggerAttack, triggerHaptic]
  );

  const p1Preset = FIGHTERS[p1Choice];
  const p2Preset = FIGHTERS[p2Choice];
  const selectedArena = ARENAS.find((a) => a.id === arenaChoice) || ARENAS[0];
  const activeLeaderboard = leaderboardScope === 'global' ? globalLeaderboard : leaderboard;
  const isActiveCombat =
    matchState === 'FIGHTING' || matchState === 'ROUND_INTRO' || matchState === 'ROUND_OVER';
  const showRotateOverlay =
    isFullscreen && isPortrait && isPhoneViewport && !dismissRotatePrompt;

  // Responsive touch pad sizing for Android, iOS & Tablet
  const joystickScale =
    touchPrefs.scale === 'compact' ? 0.86 : touchPrefs.scale === 'large' ? 1.14 : 1;
  const actionBtnSizeClass =
    touchPrefs.scale === 'compact'
      ? 'w-[50px] h-[50px] sm:w-[58px] sm:h-[58px] text-[10px]'
      : touchPrefs.scale === 'large'
      ? 'w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] text-xs'
      : 'w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] text-[11px]';

  return (
    <div className="space-y-4">
      {/* Arcade Cabinet Container (Transitions smoothly to Fullscreen Theater on Start Fight) */}
      <div
        id="street-fighter-cabinet"
        ref={cabinetRef}
        onTouchStart={isMobileOrTablet ? syncTouchCursors : undefined}
        onTouchMove={isMobileOrTablet ? syncTouchCursors : undefined}
        onTouchEnd={isMobileOrTablet ? syncTouchCursors : undefined}
        onTouchCancel={isMobileOrTablet ? () => setTouchCursors([]) : undefined}
        className={
          isFullscreen
            ? 'sf-fullscreen fixed inset-0 z-[100] w-screen h-[100dvh] bg-black flex flex-col justify-between overflow-hidden touch-none select-none'
            : 'relative w-full rounded-2xl bg-zinc-950 border border-zinc-850 overflow-hidden shadow-2xl shadow-black/70'
        }
      >
        {/* Android / iOS / Tablet Visual Touch Cursor Overlay (Never rendered on Computer) */}
        {isMobileOrTablet && touchPrefs.showCursor && touchCursors.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-[60] overflow-hidden" aria-hidden="true">
            {touchCursors.map((pt) => (
              <div
                key={pt.id}
                style={{
                  transform: `translate3d(${pt.x - 22}px, ${pt.y - 22}px, 0)`,
                }}
                className="absolute top-0 left-0 w-11 h-11 rounded-full border-2 border-amber-400/90 bg-amber-400/15 shadow-[0_0_16px_rgba(251,191,36,0.45)] flex items-center justify-center"
              >
                <span className="w-2 h-2 rounded-full bg-white shadow-sm" />
              </div>
            ))}
          </div>
        )}
        {/* Top Fighter HUD Bar */}
        <div
          className={`bg-zinc-950/95 border-b border-zinc-900 shrink-0 ${
            isFullscreen ? 'px-3 py-2 sm:px-5 sm:py-2.5' : 'px-3 sm:px-4 py-3'
          }`}
        >
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            {/* P1 Info & Health */}
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <span className="font-bold text-white truncate">P1 · {p1Preset.name}</span>
                  <div className="flex items-center gap-1" aria-label={`Player 1 rounds won: ${hud.p1Wins}`}>
                    {[0, 1].map((orb) => (
                      <span
                        key={orb}
                        className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border ${
                          hud.p1Wins > orb
                            ? 'bg-amber-400 border-amber-300'
                            : 'bg-zinc-900 border-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 whitespace-nowrap tabular-nums">
                  {hud.p1Score > 0 && (
                    <span className="hidden sm:inline text-[10px] text-amber-400">
                      {hud.p1Score.toLocaleString()} PTS
                    </span>
                  )}
                  <span className="text-zinc-300">
                    {hud.p1Hp}/{MAX_HP}
                  </span>
                </div>
              </div>

              {/* P1 Health Bar */}
              <div className="w-full h-3 sm:h-3.5 rounded bg-zinc-900 border border-zinc-800 overflow-hidden relative">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-amber-500 to-emerald-500 transition-all duration-100"
                  style={{ width: `${hud.p1Hp}%` }}
                />
              </div>

              {/* P1 Super Meter */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.p1Energy >= MAX_ENERGY ? 'bg-sky-400' : 'bg-sky-600/80'
                    }`}
                    style={{ width: `${hud.p1Energy}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono tabular-nums text-sky-400 whitespace-nowrap">
                  {hud.p1Energy >= MAX_ENERGY ? 'SUPER READY' : `SP ${hud.p1Energy}%`}
                </span>
              </div>
            </div>

            {/* Center Round Timer & Quick Actions */}
            <div className="flex flex-col items-center px-1.5 sm:px-3 shrink-0">
              <span className="text-[10px] font-mono text-zinc-400">R{hud.round}</span>
              <span className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-none">
                {String(hud.timer).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-0.5 sm:gap-1 mt-1">
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
                  aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                {(matchState === 'FIGHTING' || matchState === 'PAUSED') && (
                  <button
                    type="button"
                    onClick={togglePause}
                    className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    title={matchState === 'PAUSED' ? 'Resume fight' : 'Pause fight'}
                    aria-label={matchState === 'PAUSED' ? 'Resume fight' : 'Pause fight'}
                  >
                    {matchState === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                )}
                {isMobileOrTablet && isFullscreen && !isPortrait && (
                  <button
                    type="button"
                    onClick={() => setShowTouchOverlay((prev) => !prev)}
                    className={`p-1.5 rounded hover:bg-zinc-800 transition-colors cursor-pointer ${
                      showTouchOverlay ? 'text-sky-400' : 'text-zinc-500'
                    }`}
                    title={showTouchOverlay ? 'Hide touch controls' : 'Show touch controls'}
                    aria-label={showTouchOverlay ? 'Hide touch controls' : 'Show touch controls'}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={openLeaderboard}
                  id="street-fighter-leaderboard-btn"
                  className="p-1.5 rounded hover:bg-zinc-800 text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                  title="Global Leaderboard & Match Records"
                  aria-label="Global Leaderboard & Match Records"
                >
                  <Trophy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={openControlsCustomizer}
                  id="street-fighter-keys-btn"
                  className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  title="Customize Movement & Fighting Keys"
                  aria-label="Customize Movement & Fighting Keys"
                >
                  {isMobileOrTablet ? (
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  ) : (
                    <Keyboard className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => (isFullscreen ? void exitFullscreen() : void enterFullscreen(true))}
                  id="street-fighter-fullscreen-btn"
                  className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* P2 Info & Health */}
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono">
                <div className="flex items-center gap-2 whitespace-nowrap tabular-nums">
                  <span className="text-zinc-300">
                    {hud.p2Hp}/{MAX_HP}
                  </span>
                  {hud.p2Score > 0 && mode === '2p' && (
                    <span className="hidden sm:inline text-[10px] text-amber-400">
                      {hud.p2Score.toLocaleString()} PTS
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <div className="flex items-center gap-1" aria-label={`Player 2 rounds won: ${hud.p2Wins}`}>
                    {[0, 1].map((orb) => (
                      <span
                        key={orb}
                        className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border ${
                          hud.p2Wins > orb
                            ? 'bg-amber-400 border-amber-300'
                            : 'bg-zinc-900 border-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-bold text-white truncate">
                    {mode === 'cpu' ? 'CPU' : 'P2'} · {p2Preset.name}
                  </span>
                </div>
              </div>

              {/* P2 Health Bar (drains right-to-left) */}
              <div className="w-full h-3 sm:h-3.5 rounded bg-zinc-900 border border-zinc-800 overflow-hidden flex justify-end">
                <div
                  className="h-full bg-gradient-to-l from-rose-600 via-amber-500 to-emerald-500 transition-all duration-100"
                  style={{ width: `${hud.p2Hp}%` }}
                />
              </div>

              {/* P2 Super Meter */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono tabular-nums text-amber-400 whitespace-nowrap">
                  {hud.p2Energy >= MAX_ENERGY ? 'SUPER READY' : `SP ${hud.p2Energy}%`}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-zinc-900 overflow-hidden flex justify-end">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.p2Energy >= MAX_ENERGY ? 'bg-amber-400' : 'bg-amber-600/80'
                    }`}
                    style={{ width: `${hud.p2Energy}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2D Widescreen Arena Canvas Stage */}
        <div
          className={
            isFullscreen
              ? isPortrait
                ? 'sf-stage-screen relative w-full aspect-[16/10] sm:aspect-[2/1] bg-black select-none overflow-hidden shrink-0 my-auto'
                : 'sf-stage-screen relative flex-1 min-h-0 w-full bg-black select-none overflow-hidden flex items-center justify-center'
              : matchState === 'MATCH_OVER'
              ? 'sf-stage-screen relative w-full min-h-[410px] sm:min-h-[430px] aspect-[16/10] sm:aspect-[16/9] lg:aspect-[2/1] bg-black select-none overflow-hidden'
              : 'sf-stage-screen relative w-full min-h-[240px] sm:min-h-[320px] aspect-[16/10] sm:aspect-[16/9] lg:aspect-[2/1] bg-black select-none overflow-hidden'
          }
        >
          <canvas
            ref={canvasRef}
            className={
              isFullscreen && !isPortrait
                ? 'max-w-full max-h-full w-auto h-full aspect-[2/1] object-contain block'
                : 'w-full h-full object-contain block'
            }
          />

          {/* Persistent Active Combat HUD Overlay: Animated Combo Counters (Pop on Increase) & Character Soundbite Cue */}
          {(isActiveCombat || matchState === 'PAUSED') && (
            <div className="pointer-events-none absolute inset-x-0 top-2.5 px-3 sm:px-4 flex items-start justify-between gap-2 z-10">
              {/* Player 1 Live Combo Counter */}
              <div
                key={`p1-combo-${p1ComboPopTick}`}
                className={`inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg border backdrop-blur-sm tabular-nums ${
                  hud.p1Combo >= 5
                    ? 'bg-rose-950/85 border-rose-400/70 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.45)] animate-combo-pop'
                    : hud.p1Combo >= 2
                    ? 'bg-amber-950/85 border-amber-400/70 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.38)] animate-combo-pop'
                    : hud.p1Combo === 1
                    ? 'bg-sky-950/80 border-sky-400/50 text-sky-200 animate-combo-pop'
                    : 'bg-zinc-950/65 border-zinc-800/80 text-zinc-400'
                }`}
                aria-live="polite"
              >
                <span className="text-[10px] font-mono uppercase tracking-wider opacity-85">
                  Combo
                </span>
                <span
                  className={`font-arcade font-extrabold italic leading-none ${
                    hud.p1Combo >= 2 ? 'text-xl sm:text-2xl text-white' : 'text-sm sm:text-base'
                  }`}
                >
                  {hud.p1Combo}x
                </span>
                {hud.p1Combo >= 2 && (
                  <span className="text-[10px] font-mono font-bold uppercase text-amber-300">
                    {hud.p1Combo >= 5 ? 'Blazing!' : 'Hits'}
                  </span>
                )}
              </div>

              {/* Player 2 / CPU Live Combo Counter */}
              {hud.p2Combo > 0 && (
                <div
                  key={`p2-combo-${p2ComboPopTick}`}
                  className={`inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg border backdrop-blur-sm tabular-nums animate-combo-pop ${
                    hud.p2Combo >= 5
                      ? 'bg-rose-950/85 border-rose-400/70 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.45)]'
                      : hud.p2Combo >= 2
                      ? 'bg-amber-950/85 border-amber-400/70 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.38)]'
                      : 'bg-zinc-900/80 border-zinc-600/60 text-zinc-200'
                  }`}
                  aria-live="polite"
                >
                  {hud.p2Combo >= 2 && (
                    <span className="text-[10px] font-mono font-bold uppercase text-amber-300">
                      {hud.p2Combo >= 5 ? 'Blazing!' : 'Hits'}
                    </span>
                  )}
                  <span
                    className={`font-arcade font-extrabold italic leading-none ${
                      hud.p2Combo >= 2 ? 'text-xl sm:text-2xl text-white' : 'text-sm sm:text-base'
                    }`}
                  >
                    {hud.p2Combo}x
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider opacity-85">
                    {mode === 'cpu' ? 'CPU' : 'P2'} Combo
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Dynamic Character Audio Soundbite Caption Toast (Special / Super / Match Victory) */}
          {activeSoundbite && (
            <div
              key={`soundbite-${activeSoundbite.id}`}
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-3 sm:bottom-4 z-20 max-w-[90%] animate-soundbite-in"
              aria-live="polite"
            >
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950/90 border backdrop-blur-md shadow-xl text-xs"
                style={{ borderColor: activeSoundbite.accent }}
              >
                <Volume2
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: activeSoundbite.accent }}
                />
                <span className="font-bold text-white whitespace-nowrap">
                  {activeSoundbite.fighterName}:
                </span>
                <span className="text-zinc-200 italic truncate">
                  &ldquo;{activeSoundbite.line}&rdquo;
                </span>
              </div>
            </div>
          )}

          {/* Subtle Live Arena Caption when Inline on Title Menu (Unobstructed Stage Preview) */}
          {!isFullscreen && matchState === 'TITLE_MENU' && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 sm:p-4 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex items-end justify-between gap-2 z-10">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white truncate">
                    {selectedArena.name}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-mono text-zinc-300 truncate">
                    {p1Preset.name} ({p1Preset.style}) vs {p2Preset.name} ({p2Preset.style})
                  </div>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono text-amber-300 shrink-0">
                <Sparkles className="w-3 h-3" />
                <span>Live Stage Preview</span>
              </span>
            </div>
          )}

          {/* Round Intro / Round Over Banner */}
          {(matchState === 'ROUND_INTRO' || matchState === 'ROUND_OVER') && hud.bannerText && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-black/25 z-10">
              <div className="px-6 py-3 rounded-xl bg-black/80 border border-zinc-700 text-center shadow-2xl">
                <div className="text-2xl sm:text-4xl font-extrabold font-mono tracking-wider text-white">
                  {hud.bannerText}
                </div>
                {hud.bannerSub && (
                  <div className="text-xs font-mono text-amber-300 mt-1">{hud.bannerSub}</div>
                )}
              </div>
            </div>
          )}

          {/* Fullscreen Landscape Semi-Transparent Touch Arcade Overlay (Android, iOS & Tablet ONLY) */}
          {isMobileOrTablet && isFullscreen && !isPortrait && isActiveCombat && showTouchOverlay && (
            <div
              className={`absolute inset-x-0 bottom-0 p-3 sm:p-5 flex items-end justify-between pointer-events-none z-20 ${
                mode === 'cpu' && touchPrefs.swapSides ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {mode === 'cpu' ? (
                <>
                  {/* Movement Thumb Zone: Virtual Joystick + Guard */}
                  <div className="flex items-end gap-2.5 sm:gap-4 pointer-events-auto">
                    <VirtualJoystick
                      size={Math.round((isPhoneViewport ? 104 : 124) * joystickScale)}
                      label="MOVE"
                      accentClass="border-zinc-500/80"
                      onDirectionChange={(dirs) => handleJoystick(1, dirs)}
                    />
                    <button
                      type="button"
                      {...bindHold('touch_p1_guard')}
                      className="min-w-[54px] min-h-[54px] px-3 rounded-full bg-zinc-950/75 active:bg-sky-600/80 border-2 border-sky-400/70 text-sky-200 text-[11px] font-mono font-bold flex flex-col items-center justify-center gap-0.5 backdrop-blur-sm touch-none select-none active:scale-95 transition-transform shadow-lg"
                      aria-label="Guard"
                    >
                      <Shield className="w-4 h-4" />
                      <span>GRD</span>
                    </button>
                  </div>

                  {/* Attack Thumb Zone: Classic 4-Button Street Fighter Arcade Cluster */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pointer-events-auto">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        fireTouchAttack(1, 'special');
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      className={`${actionBtnSizeClass} rounded-full border-2 font-mono font-bold flex flex-col items-center justify-center backdrop-blur-sm touch-none select-none active:scale-90 transition-transform shadow-lg ${
                        hud.p1Energy >= 25
                          ? 'bg-sky-950/75 border-sky-400 text-sky-200 active:bg-sky-500 active:text-black'
                          : 'bg-zinc-950/60 border-zinc-700 text-zinc-500'
                      }`}
                      aria-label="Energy Wave"
                    >
                      <Zap className="w-4 h-4" />
                      <span>WAVE</span>
                    </button>

                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        fireTouchAttack(1, 'super');
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      disabled={hud.p1Energy < MAX_ENERGY}
                      className={`${actionBtnSizeClass} rounded-full border-2 font-mono font-extrabold flex flex-col items-center justify-center backdrop-blur-sm touch-none select-none active:scale-90 transition-transform shadow-lg ${
                        hud.p1Energy >= MAX_ENERGY
                          ? 'bg-white/95 border-amber-400 text-black shadow-amber-400/40'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-600'
                      }`}
                      aria-label="Super Finisher"
                    >
                      <Flame className="w-4 h-4" />
                      <span>{hud.p1Energy >= MAX_ENERGY ? 'SUPER' : `${hud.p1Energy}%`}</span>
                    </button>

                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        fireTouchAttack(1, 'punch');
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      className={`${actionBtnSizeClass} rounded-full bg-zinc-900/80 active:bg-white active:text-black border-2 border-zinc-300/80 text-white font-mono font-extrabold flex items-center justify-center backdrop-blur-sm touch-none select-none active:scale-90 transition-transform shadow-lg`}
                      aria-label="Punch"
                    >
                      PUNCH
                    </button>

                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        fireTouchAttack(1, 'kick');
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      className={`${actionBtnSizeClass} rounded-full bg-amber-950/80 active:bg-amber-400 active:text-black border-2 border-amber-400/90 text-amber-200 font-mono font-extrabold flex items-center justify-center backdrop-blur-sm touch-none select-none active:scale-90 transition-transform shadow-lg`}
                      aria-label="Kick"
                    >
                      KICK
                    </button>
                  </div>
                </>
              ) : (
                /* 2P Local Split-Touch Versus Mode for Tablets & Wide Phones */
                <>
                  {/* Player 1 Left Half Controls */}
                  <div className="flex items-end gap-2 pointer-events-auto">
                    <VirtualJoystick
                      size={isPhoneViewport ? 84 : 96}
                      label="P1"
                      accentClass="border-sky-400/70"
                      onDirectionChange={(dirs) => handleJoystick(1, dirs)}
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(1, 'punch');
                        }}
                        className="w-11 h-11 rounded-full bg-zinc-900/85 border border-zinc-300 text-white font-mono text-[10px] font-bold touch-none select-none active:scale-90"
                      >
                        P
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(1, 'kick');
                        }}
                        className="w-11 h-11 rounded-full bg-amber-950/85 border border-amber-400 text-amber-200 font-mono text-[10px] font-bold touch-none select-none active:scale-90"
                      >
                        K
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(1, 'special');
                        }}
                        className="w-11 h-11 rounded-full bg-sky-950/85 border border-sky-400 text-sky-200 font-mono text-[10px] font-bold touch-none select-none active:scale-90"
                      >
                        W
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(1, 'super');
                        }}
                        disabled={hud.p1Energy < MAX_ENERGY}
                        className={`w-11 h-11 rounded-full border font-mono text-[10px] font-bold touch-none select-none active:scale-90 ${
                          hud.p1Energy >= MAX_ENERGY
                            ? 'bg-white border-amber-400 text-black'
                            : 'bg-zinc-950/70 border-zinc-800 text-zinc-600'
                        }`}
                      >
                        SP
                      </button>
                    </div>
                  </div>

                  {/* Player 2 Right Half Controls */}
                  <div className="flex items-end gap-2 pointer-events-auto">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(2, 'punch');
                        }}
                        className="w-11 h-11 rounded-full bg-zinc-900/85 border border-zinc-300 text-white font-mono text-[10px] font-bold touch-none select-none active:scale-90"
                      >
                        P
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(2, 'kick');
                        }}
                        className="w-11 h-11 rounded-full bg-amber-950/85 border border-amber-400 text-amber-200 font-mono text-[10px] font-bold touch-none select-none active:scale-90"
                      >
                        K
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(2, 'special');
                        }}
                        className="w-11 h-11 rounded-full bg-sky-950/85 border border-sky-400 text-sky-200 font-mono text-[10px] font-bold touch-none select-none active:scale-90"
                      >
                        W
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          fireTouchAttack(2, 'super');
                        }}
                        disabled={hud.p2Energy < MAX_ENERGY}
                        className={`w-11 h-11 rounded-full border font-mono text-[10px] font-bold touch-none select-none active:scale-90 ${
                          hud.p2Energy >= MAX_ENERGY
                            ? 'bg-white border-amber-400 text-black'
                            : 'bg-zinc-950/70 border-zinc-800 text-zinc-600'
                        }`}
                      >
                        SP
                      </button>
                    </div>
                    <VirtualJoystick
                      size={isPhoneViewport ? 84 : 96}
                      label="P2"
                      accentClass="border-amber-400/70"
                      onDirectionChange={(dirs) => handleJoystick(2, dirs)}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Fullscreen Title / Fighter & Arena Select Overlay */}
          {isFullscreen && matchState === 'TITLE_MENU' && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-[3px] flex flex-col items-center justify-center p-3 sm:p-6 text-center overflow-y-auto z-20">
              <div className="max-w-2xl w-full space-y-3 sm:space-y-4 my-auto">
                <div className="space-y-0.5">
                  <div className="text-[11px] sm:text-xs font-mono text-amber-400 tracking-wide">
                    1v1 Street Arena · {selectedArena.name}
                  </div>
                  <h3 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                    Street Clash 2D
                  </h3>
                </div>

                {/* Arena Map Quick Selector */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-left">
                  {ARENAS.map((arena) => {
                    const isSelected = arenaChoice === arena.id;
                    return (
                      <button
                        key={arena.id}
                        type="button"
                        onClick={() => setArenaChoice(arena.id)}
                        className={`min-h-[42px] p-2 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-zinc-900 border-amber-400 text-white'
                            : 'bg-zinc-950/90 border-zinc-800 text-zinc-400 hover:border-zinc-600'
                        }`}
                      >
                        <div className={`h-1 w-full rounded-full bg-gradient-to-r ${arena.swatch} mb-1.5`} />
                        <div className="text-[11px] font-mono font-bold truncate text-white">
                          {arena.shortName}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Mode & Difficulty Selector */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <div className="inline-flex bg-zinc-900 p-1 rounded-lg border border-zinc-800 text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => setMode('cpu')}
                      className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        mode === 'cpu' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      <span>1P vs CPU</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('2p')}
                      className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        mode === '2p' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>2P Versus</span>
                    </button>
                  </div>

                  {mode === 'cpu' && (
                    <div className="inline-flex bg-zinc-900 p-1 rounded-lg border border-zinc-800 text-xs font-mono">
                      {(['rookie', 'fighter', 'master'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setDifficulty(lvl)}
                          className={`px-2.5 py-1.5 rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                            difficulty === lvl
                              ? 'bg-zinc-700 text-white font-semibold'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Fighter Selection Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  <div className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-2">
                    <div className="text-[11px] font-mono text-zinc-400 truncate">
                      Player 1: <span className="text-white font-semibold">{p1Preset.name}</span> · {p1Preset.style}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {FIGHTERS.map((f, idx) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setP1Choice(idx)}
                          className={`min-h-[40px] py-1.5 px-1 rounded text-[11px] font-mono border transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                            p1Choice === idx
                              ? 'bg-white text-black border-white font-bold'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            <span
                              className="w-2 h-2 rounded-full border border-black/30"
                              style={{ backgroundColor: f.primary }}
                            />
                            <span
                              className="w-2 h-2 rounded-full border border-black/30"
                              style={{ backgroundColor: f.accent }}
                            />
                          </span>
                          <span>{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-2">
                    <div className="text-[11px] font-mono text-zinc-400 truncate">
                      {mode === 'cpu' ? 'CPU' : 'Player 2'}:{' '}
                      <span className="text-white font-semibold">{p2Preset.name}</span> · {p2Preset.style}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {FIGHTERS.map((f, idx) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setP2Choice(idx)}
                          className={`min-h-[40px] py-1.5 px-1 rounded text-[11px] font-mono border transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                            p2Choice === idx
                              ? 'bg-white text-black border-white font-bold'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            <span
                              className="w-2 h-2 rounded-full border border-black/30"
                              style={{ backgroundColor: f.primary }}
                            />
                            <span
                              className="w-2 h-2 rounded-full border border-black/30"
                              style={{ backgroundColor: f.accent }}
                            />
                          </span>
                          <span>{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Start Fight CTA + Leaderboard + Customize Keys */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={startMatch}
                    className="min-h-[44px] px-6 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-xs font-mono inline-flex items-center gap-2 transition-colors cursor-pointer shadow-lg whitespace-nowrap"
                  >
                    <Swords className="w-4 h-4" />
                    <span>Start Fight</span>
                  </button>
                  <button
                    type="button"
                    onClick={openLeaderboard}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-300 font-mono text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Global Board</span>
                  </button>
                  <button
                    type="button"
                    onClick={openControlsCustomizer}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    <span>Customize Keys</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Paused Overlay */}
          {matchState === 'PAUSED' && !showControlsModal && !showLeaderboardModal && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-30 p-4">
              <h4 className="text-2xl font-bold font-mono text-white">Paused</h4>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={togglePause}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-white text-black font-semibold text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-black" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={openLeaderboard}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-amber-300 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Leaderboard</span>
                </button>
                <button
                  type="button"
                  onClick={openControlsCustomizer}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Customize Keys</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    matchStateRef.current = 'TITLE_MENU';
                    setMatchState('TITLE_MENU');
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-mono cursor-pointer"
                >
                  Arena &amp; Fighters
                </button>
                {isFullscreen && (
                  <button
                    type="button"
                    onClick={() => void exitFullscreen()}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Exit Fullscreen</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Match Over Modal (Every Player Can Save / Update Their Best Score on Global & Local Leaderboard) */}
          {matchState === 'MATCH_OVER' && !showLeaderboardModal && (
            <div className="absolute inset-0 bg-black/88 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-6 text-center z-30 overflow-y-auto">
              {(() => {
                const isP2WinIn2P = mode === '2p' && hud.matchWinner === 'P2';
                const playerWon = hud.matchWinner === 'P1' || isP2WinIn2P;
                const winnerTag = isP2WinIn2P ? 'Player 2' : 'Player 1';
                return (
                  <div className="w-full max-w-md space-y-3.5 my-auto">
                    <div className="flex flex-col items-center space-y-1">
                      <Trophy className="w-8 h-8 text-amber-400" />
                      <div className="text-xl sm:text-3xl font-extrabold font-mono text-white leading-tight">
                        {hud.bannerText}
                      </div>
                      <div className="text-xs font-mono text-zinc-400 tabular-nums">
                        {p1Preset.name} {hud.p1Wins} – {hud.p2Wins} {p2Preset.name}
                        {' · '}
                        <span className="text-amber-400 font-bold">
                          {hud.winnerScore.toLocaleString()} PTS
                        </span>
                        {hud.winnerMaxCombo >= 2 && ` · ${hud.winnerMaxCombo}x Max Combo`}
                        {hud.winnerPerfectRounds > 0 &&
                          ` · ${hud.winnerPerfectRounds} Perfect`}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500">
                        Stage: {selectedArena.name}
                      </div>
                    </div>

                    {scoreSubmitted ? (
                      <div
                        className={`p-3 rounded-xl bg-zinc-900/90 border text-xs font-mono space-y-2 ${
                          globalPublishStatus === 'published'
                            ? 'border-emerald-500/40'
                            : 'border-amber-500/40'
                        }`}
                      >
                        <div
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            globalPublishStatus === 'published'
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {globalPublishStatus === 'published' ? (
                            <Globe className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {globalPublishStatus === 'published'
                              ? 'Best Score Synced on Global Leaderboard!'
                              : `Best Score Saved on This Device${savedRank ? ` · #${savedRank}` : ''}`}
                          </span>
                        </div>
                        <div className="text-zinc-300 tabular-nums">
                          {winnerNameInput} · {hud.winnerScore.toLocaleString()} pts
                        </div>
                        {globalPublishMsg && (
                          <div className="text-[11px] text-zinc-400">{globalPublishMsg}</div>
                        )}
                        {globalPublishStatus !== 'published' && (
                          <button
                            type="button"
                            onClick={(e) => void handleSaveLeaderboardScore(e)}
                            disabled={isPublishingGlobal}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-bold text-[11px] font-mono inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>
                              {isPublishingGlobal
                                ? 'Publishing...'
                                : 'Sign in with Google to Post Globally'}
                            </span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <form
                        onSubmit={handleSaveLeaderboardScore}
                        className="p-3 sm:p-3.5 rounded-xl bg-zinc-900/95 border border-zinc-800 space-y-2.5 text-left"
                      >
                        <label
                          htmlFor="sf-leaderboard-name-input"
                          className="block text-[11px] font-mono text-zinc-300"
                        >
                          {mode === '2p'
                            ? `${winnerTag} — Enter your name to save your Best Score`
                            : playerWon
                            ? 'Victory! Enter your name to post your Best Score'
                            : 'Match Complete! Enter your name to save your Best Score'}
                        </label>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            id="sf-leaderboard-name-input"
                            type="text"
                            value={winnerNameInput}
                            onChange={(e) => setWinnerNameInput(e.target.value)}
                            maxLength={18}
                            placeholder="Enter your name"
                            autoComplete="nickname"
                            className="sf-dark-input flex-1 min-h-[42px] px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 text-xs font-mono focus:outline-none focus:border-amber-400"
                          />
                          <button
                            type="submit"
                            disabled={isPublishingGlobal}
                            className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs font-mono inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            <span>{isPublishingGlobal ? 'Saving...' : 'Save Best Score'}</span>
                          </button>
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400">
                          {authUser
                            ? `Signed in as ${authUser.displayName || 'Player'} · Keeps your highest score for all visitors to see`
                            : 'Saves your best score on this device and opens Google Sign-In to post globally.'}
                        </div>
                      </form>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={startMatch}
                        className="min-h-[44px] px-5 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-xs font-mono inline-flex items-center gap-2 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Play Again</span>
                      </button>
                      <button
                        type="button"
                        onClick={openLeaderboard}
                        className="min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-300 font-mono text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Leaderboard</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          matchStateRef.current = 'TITLE_MENU';
                          setMatchState('TITLE_MENU');
                        }}
                        className="min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs cursor-pointer"
                      >
                        Change Arena / Fighters
                      </button>
                      {isFullscreen && (
                        <button
                          type="button"
                          onClick={() => void exitFullscreen()}
                          className="min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-mono text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Exit Fullscreen</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Organized Inline Match Setup Deck (Below Live Canvas when Inline on Title Menu — Big & Clean on Mobile/Tablet) */}
        {!isFullscreen && matchState === 'TITLE_MENU' && (
          <div className="p-3.5 sm:p-5 bg-zinc-950 border-t border-zinc-900 space-y-5">
            {/* Step 1: Battle Arena Map Selector */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-white">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>1. Choose Battle Arena</span>
                </div>

                {/* Mode & Difficulty inline toggles */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex bg-zinc-900 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setMode('cpu')}
                      className={`min-h-[34px] px-3 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        mode === 'cpu' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      <span>1P vs CPU</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('2p')}
                      className={`min-h-[34px] px-3 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        mode === '2p' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>2P Versus</span>
                    </button>
                  </div>

                  {mode === 'cpu' && (
                    <div className="inline-flex bg-zinc-900 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
                      {(['rookie', 'fighter', 'master'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setDifficulty(lvl)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-md capitalize transition-colors cursor-pointer ${
                            difficulty === lvl
                              ? 'bg-zinc-700 text-white font-semibold'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {ARENAS.map((arena) => {
                  const isSelected = arenaChoice === arena.id;
                  return (
                    <button
                      key={arena.id}
                      type="button"
                      onClick={() => setArenaChoice(arena.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-zinc-900 border-amber-400 shadow-lg shadow-amber-500/10'
                          : 'bg-black/60 border-zinc-850 hover:border-zinc-700'
                      }`}
                    >
                      <div className={`h-2 w-full rounded-full bg-gradient-to-r ${arena.swatch} mb-2.5`} />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-white truncate">
                          {arena.name}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] font-mono text-zinc-400 mt-0.5 truncate">
                        {arena.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Distinct Fighter Roster Selection */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-white">
                <Swords className="w-3.5 h-3.5 text-amber-400" />
                <span>2. Pick Distinct Fighters</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* Player 1 Roster */}
                <div className="p-3 sm:p-3.5 rounded-xl bg-black/50 border border-zinc-850 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-zinc-400">
                      Player 1:{' '}
                      <strong className="text-white">{p1Preset.name}</strong> · {p1Preset.style}
                    </span>
                    <span className="text-[10px] text-amber-400 truncate">
                      {p1Preset.specialName}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FIGHTERS.map((f, idx) => {
                      const active = p1Choice === idx;
                      const spdPct = Math.round(((f.speed - 3.2) / 2.2) * 100);
                      const pwrPct = Math.round(((f.power - 0.75) / 0.5) * 100);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setP1Choice(idx)}
                          className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1.5 ${
                            active
                              ? 'bg-zinc-900 border-white text-white'
                              : 'bg-zinc-950 border-zinc-850 text-zinc-300 hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-mono font-bold text-white">{f.name}</span>
                            <span className="flex items-center gap-1 shrink-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-zinc-700"
                                style={{ backgroundColor: f.primary }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-zinc-700"
                                style={{ backgroundColor: f.accent }}
                              />
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 truncate">
                            {f.style}
                          </div>
                          <div className="space-y-1 pt-0.5">
                            <div className="flex items-center gap-1.5 text-[9px] font-mono text-zinc-500">
                              <span className="w-6">SPD</span>
                              <div className="flex-1 h-1 rounded-full bg-zinc-800 overflow-hidden">
                                <div
                                  className="h-full bg-sky-400"
                                  style={{ width: `${Math.min(100, Math.max(25, spdPct))}%` }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 text-[9px] font-mono text-zinc-500">
                              <span className="w-6">PWR</span>
                              <div className="flex-1 h-1 rounded-full bg-zinc-800 overflow-hidden">
                                <div
                                  className="h-full bg-amber-400"
                                  style={{ width: `${Math.min(100, Math.max(25, pwrPct))}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* CPU / Player 2 Roster */}
                <div className="p-3 sm:p-3.5 rounded-xl bg-black/50 border border-zinc-850 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-zinc-400">
                      {mode === 'cpu' ? 'CPU Opponent' : 'Player 2'}:{' '}
                      <strong className="text-white">{p2Preset.name}</strong> · {p2Preset.style}
                    </span>
                    <span className="text-[10px] text-amber-400 truncate">
                      {p2Preset.specialName}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FIGHTERS.map((f, idx) => {
                      const active = p2Choice === idx;
                      const spdPct = Math.round(((f.speed - 3.2) / 2.2) * 100);
                      const pwrPct = Math.round(((f.power - 0.75) / 0.5) * 100);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setP2Choice(idx)}
                          className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1.5 ${
                            active
                              ? 'bg-zinc-900 border-amber-400 text-white'
                              : 'bg-zinc-950 border-zinc-850 text-zinc-300 hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-mono font-bold text-white">{f.name}</span>
                            <span className="flex items-center gap-1 shrink-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-zinc-700"
                                style={{ backgroundColor: f.primary }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-zinc-700"
                                style={{ backgroundColor: f.accent }}
                              />
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 truncate">
                            {f.style}
                          </div>
                          <div className="space-y-1 pt-0.5">
                            <div className="flex items-center gap-1.5 text-[9px] font-mono text-zinc-500">
                              <span className="w-6">SPD</span>
                              <div className="flex-1 h-1 rounded-full bg-zinc-800 overflow-hidden">
                                <div
                                  className="h-full bg-sky-400"
                                  style={{ width: `${Math.min(100, Math.max(25, spdPct))}%` }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 text-[9px] font-mono text-zinc-500">
                              <span className="w-6">PWR</span>
                              <div className="flex-1 h-1 rounded-full bg-zinc-800 overflow-hidden">
                                <div
                                  className="h-full bg-amber-400"
                                  style={{ width: `${Math.min(100, Math.max(25, pwrPct))}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Action Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1 border-t border-zinc-900">
              <button
                type="button"
                onClick={startMatch}
                id="start-street-fighter-btn"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-bold text-xs sm:text-sm font-mono inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
              >
                <Swords className="w-4 h-4" />
                <span>Start Fight (Fullscreen)</span>
              </button>

              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={openLeaderboard}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-amber-300 font-mono text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Global Board</span>
                </button>
                <button
                  type="button"
                  onClick={openControlsCustomizer}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-mono text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isMobileOrTablet ? (
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  ) : (
                    <Keyboard className="w-3.5 h-3.5" />
                  )}
                  <span>{isMobileOrTablet ? 'Touch & Keys' : 'Customize Keys'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fullscreen Portrait Handheld Controller Deck (Android, iOS & Tablet ONLY) */}
        {isMobileOrTablet && isFullscreen && isPortrait && (
          <div className="px-4 py-4 pb-6 bg-zinc-950 border-t border-zinc-900 shrink-0 space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
              <span>Handheld Touch Deck</span>
              <button
                type="button"
                onClick={() => void attemptLandscapeLock()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-amber-300 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>Landscape Mode</span>
              </button>
            </div>

            <div
              className={`flex items-center justify-between gap-3 ${
                touchPrefs.swapSides ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {/* Movement Thumb: Virtual Arcade Joystick + Guard */}
              <div className="flex flex-col items-center gap-2">
                <VirtualJoystick
                  size={Math.round(112 * joystickScale)}
                  label="MOVE"
                  accentClass="border-zinc-600"
                  onDirectionChange={(dirs) => handleJoystick(1, dirs)}
                />
                <button
                  type="button"
                  {...bindHold('touch_p1_guard')}
                  className="min-h-[44px] px-4 rounded-full bg-zinc-900 active:bg-sky-500 active:text-black border border-sky-500/70 text-sky-300 text-xs font-mono font-semibold inline-flex items-center gap-1.5 touch-none select-none"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Guard</span>
                </button>
              </div>

              {/* Attack Thumb: 4-Button Street Fighter Cluster */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    fireTouchAttack(1, 'special');
                  }}
                  className="w-[64px] h-[64px] rounded-full border-2 font-mono text-xs font-bold flex flex-col items-center justify-center touch-none select-none active:scale-90 transition-transform bg-sky-950/90 border-sky-400 text-sky-200"
                >
                  <Zap className="w-4 h-4" />
                  <span>WAVE</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    fireTouchAttack(1, 'super');
                  }}
                  disabled={hud.p1Energy < MAX_ENERGY}
                  className={`w-[64px] h-[64px] rounded-full border-2 font-mono text-xs font-extrabold flex flex-col items-center justify-center touch-none select-none active:scale-90 transition-transform ${
                    hud.p1Energy >= MAX_ENERGY
                      ? 'bg-white border-amber-400 text-black'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-600'
                  }`}
                >
                  <Flame className="w-4 h-4" />
                  <span>{hud.p1Energy >= MAX_ENERGY ? 'SUPER' : `${hud.p1Energy}%`}</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    fireTouchAttack(1, 'punch');
                  }}
                  className="w-[64px] h-[64px] rounded-full bg-zinc-900 active:bg-white active:text-black border-2 border-zinc-300 text-white font-mono text-xs font-extrabold flex items-center justify-center touch-none select-none active:scale-90 transition-transform"
                >
                  PUNCH
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    fireTouchAttack(1, 'kick');
                  }}
                  className="w-[64px] h-[64px] rounded-full bg-amber-950/90 active:bg-amber-400 active:text-black border-2 border-amber-400 text-amber-200 font-mono text-xs font-extrabold flex items-center justify-center touch-none select-none active:scale-90 transition-transform"
                >
                  KICK
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Phone Screen Rotation Prompt Overlay (Fullscreen Portrait on Phone) */}
        {showRotateOverlay && (
          <div className="absolute inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-700 flex items-center justify-center relative">
              <Smartphone className="w-8 h-8 text-white -rotate-90 transition-transform duration-500" />
              <RotateCw className="w-4 h-4 text-amber-400 absolute -top-1.5 -right-1.5" />
            </div>

            <div className="space-y-1.5 max-w-xs">
              <h4 className="text-lg font-bold text-white tracking-tight">
                Rotate Phone to Landscape
              </h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Turn your phone sideways for the full-screen 1v1 fighting arena with dual-thumb arcade controls.
              </p>
              {rotateHintMsg && (
                <p className="text-[11px] font-mono text-amber-300 pt-1">{rotateHintMsg}</p>
              )}
            </div>

            <div className="flex flex-col w-full max-w-[240px] gap-2.5">
              <button
                type="button"
                onClick={() => void attemptLandscapeLock()}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-xs font-mono inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                <span>Auto-Rotate Landscape</span>
              </button>
              <button
                type="button"
                onClick={() => setDismissRotatePrompt(true)}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs cursor-pointer"
              >
                Play in Portrait Mode
              </button>
              <button
                type="button"
                onClick={() => void exitFullscreen()}
                className="min-h-[40px] px-4 py-2 text-zinc-400 hover:text-white font-mono text-xs cursor-pointer"
              >
                Exit Fullscreen
              </button>
            </div>
          </div>
        )}

        {/* Customize Fighting & Movement Keys + Mobile Touch Preferences Modal */}
        {showControlsModal && (
          <div
            id="street-fighter-controls-modal"
            className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <div className="w-full max-w-2xl rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden my-auto text-left">
              {/* Modal Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Keyboard className="w-4 h-4 text-amber-400 shrink-0" />
                  <h4 className="text-sm sm:text-base font-bold text-white truncate">
                    Customize Movement &amp; Fighting Controls
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setListeningTarget(null);
                    setShowControlsModal(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close Controls Customizer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Player / Touch Tabs */}
              <div className="px-4 sm:px-5 pt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex bg-zinc-900 p-1 rounded-lg border border-zinc-800 text-xs font-mono">
                  <button
                    type="button"
                    onClick={() => {
                      setListeningTarget(null);
                      setControlsTab('p1');
                    }}
                    className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      controlsTab === 'p1' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Player 1 Keys
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setListeningTarget(null);
                      setControlsTab('p2');
                    }}
                    className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      controlsTab === 'p2' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Player 2 Keys
                  </button>
                  {isMobileOrTablet && (
                    <button
                      type="button"
                      onClick={() => {
                        setListeningTarget(null);
                        setControlsTab('touch');
                      }}
                      className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        controlsTab === 'touch' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Touch &amp; Cursor
                    </button>
                  )}
                </div>

                <span className="text-[11px] font-mono text-zinc-400">
                  {listeningTarget
                    ? 'Press any key to assign · Esc to cancel'
                    : 'Click any key to rebind · Saved automatically'}
                </span>
              </div>

              {/* Modal Body */}
              <div className="p-4 sm:p-5 max-h-[60vh] overflow-y-auto">
                {controlsTab === 'touch' && isMobileOrTablet ? (
                  <div className="space-y-4 font-mono text-xs">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                      <div>
                        <div className="text-white font-semibold">Touch Cursor Indicator</div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          Shows glowing touch ring under fingers (Android, iOS &amp; Tablet only)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTouchPrefs((prev) => ({ ...prev, showCursor: !prev.showCursor }))
                        }
                        className={`min-h-[38px] px-3.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          touchPrefs.showCursor
                            ? 'bg-white text-black border-white'
                            : 'bg-zinc-950 text-zinc-400 border-zinc-700'
                        }`}
                      >
                        {touchPrefs.showCursor ? 'On' : 'Off'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                      <div>
                        <div className="text-white font-semibold">Swap Joystick &amp; Attack Sides</div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          Move joystick to right thumb for left-handed players
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTouchPrefs((prev) => ({ ...prev, swapSides: !prev.swapSides }))
                        }
                        className={`min-h-[38px] px-3.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          touchPrefs.swapSides
                            ? 'bg-white text-black border-white'
                            : 'bg-zinc-950 text-zinc-400 border-zinc-700'
                        }`}
                      >
                        {touchPrefs.swapSides ? 'Swapped' : 'Standard'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                      <div>
                        <div className="text-white font-semibold">Touch Button Size</div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          Adjust joystick and fighting pad scale for phone or tablet
                        </div>
                      </div>
                      <div className="inline-flex bg-zinc-950 p-1 rounded-lg border border-zinc-800">
                        {(['compact', 'normal', 'large'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setTouchPrefs((prev) => ({ ...prev, scale: sz }))}
                            className={`px-3 py-1.5 rounded-md capitalize cursor-pointer ${
                              touchPrefs.scale === sz
                                ? 'bg-white text-black font-semibold'
                                : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Movement Keys Column */}
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-semibold text-zinc-300 pb-1 border-b border-zinc-800">
                        Movement Controls
                      </div>
                      {MOVEMENT_ACTIONS.map((item) => {
                        const activePlayer = controlsTab === 'p2' ? 'p2' : 'p1';
                        const isListening =
                          listeningTarget?.player === activePlayer &&
                          listeningTarget?.action === item.id;
                        const currentCode = keyBindings[activePlayer][item.id];
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80"
                          >
                            <span className="text-xs text-zinc-200">{item.label}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setListeningTarget(
                                  isListening ? null : { player: activePlayer, action: item.id }
                                )
                              }
                              className={`min-w-[88px] min-h-[34px] px-3 py-1 rounded-md font-mono text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                                isListening
                                  ? 'bg-amber-400 text-black border-amber-300'
                                  : 'bg-zinc-950 hover:bg-zinc-800 text-white border-zinc-700'
                              }`}
                            >
                              {isListening ? 'Press key...' : formatKeyCode(currentCode)}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Fighting Keys Column */}
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-semibold text-zinc-300 pb-1 border-b border-zinc-800">
                        Fighting Controls
                      </div>
                      {FIGHTING_ACTIONS.map((item) => {
                        const activePlayer = controlsTab === 'p2' ? 'p2' : 'p1';
                        const isListening =
                          listeningTarget?.player === activePlayer &&
                          listeningTarget?.action === item.id;
                        const currentCode = keyBindings[activePlayer][item.id];
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80"
                          >
                            <span className="text-xs text-zinc-200">{item.label}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setListeningTarget(
                                  isListening ? null : { player: activePlayer, action: item.id }
                                )
                              }
                              className={`min-w-[88px] min-h-[34px] px-3 py-1 rounded-md font-mono text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                                isListening
                                  ? 'bg-amber-400 text-black border-amber-300'
                                  : 'bg-zinc-950 hover:bg-zinc-800 text-white border-zinc-700'
                              }`}
                            >
                              {isListening ? 'Press key...' : formatKeyCode(currentCode)}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-4 sm:px-5 py-3 border-t border-zinc-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={resetAllBindings}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setListeningTarget(null);
                    setShowControlsModal(false);
                  }}
                  className="min-h-[38px] px-5 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-xs font-mono cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Global & Local Leaderboard Modal (Visible to All Users, Works Inline & in Fullscreen) */}
        {showLeaderboardModal && (
          <div className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="sf-stage-screen w-full max-w-2xl rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden my-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-zinc-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                  <h4 className="text-sm sm:text-base font-bold text-white truncate">
                    Global &amp; Local Leaderboard
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowLeaderboardModal(false);
                    setConfirmClearBoard(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close leaderboard"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scope Switcher + Google Auth Strip */}
              <div className="px-4 sm:px-5 py-2.5 border-b border-zinc-800/80 bg-zinc-900/50 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex bg-zinc-950 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setLeaderboardScope('global')}
                    className={`min-h-[34px] px-3 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      leaderboardScope === 'global'
                        ? 'bg-white text-black font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Global Top 20 ({globalLeaderboard.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderboardScope('local')}
                    className={`min-h-[34px] px-3 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      leaderboardScope === 'local'
                        ? 'bg-white text-black font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>This Device ({leaderboard.length})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleGoogleAuthToggle()}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-mono inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {authUser ? (
                    <>
                      <LogOut className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Sign Out ({authUser.displayName?.split(' ')[0] || 'Player'})</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-3.5 h-3.5 text-amber-400" />
                      <span>Sign in with Google</span>
                    </>
                  )}
                </button>
              </div>

              {/* Personal Match Record Summary Strip */}
              <div className="px-4 sm:px-5 py-2 border-b border-zinc-800/70 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-300 tabular-nums">
                <div>
                  Your Record:{' '}
                  <span className="text-emerald-400 font-semibold">{matchRecord.wins}W</span>
                  {' · '}
                  <span className="text-rose-400 font-semibold">{matchRecord.losses}L</span>
                  {matchRecord.draws > 0 && (
                    <>
                      {' · '}
                      <span className="text-zinc-400">{matchRecord.draws}D</span>
                    </>
                  )}
                </div>
                <div>
                  Personal Best:{' '}
                  <span className="text-amber-400 font-semibold">
                    {matchRecord.bestScore.toLocaleString()}
                  </span>
                  {' · '}
                  Max Combo:{' '}
                  <span className="text-white font-semibold">
                    {matchRecord.bestCombo}x
                  </span>
                </div>
              </div>

              {/* Ranked Table */}
              <div className="p-4 sm:p-5 max-h-[54vh] overflow-y-auto">
                {leaderboardScope === 'global' && globalLoading ? (
                  <div className="py-10 text-center space-y-2">
                    <Globe className="w-7 h-7 text-amber-400/70 mx-auto animate-pulse" />
                    <p className="text-xs font-mono text-zinc-300">Loading global rankings...</p>
                  </div>
                ) : leaderboardScope === 'global' && globalError ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-xs font-mono text-amber-300">{globalError}</p>
                    <button
                      type="button"
                      onClick={() => setLeaderboardScope('local')}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-mono text-white cursor-pointer"
                    >
                      View This Device&apos;s Scores
                    </button>
                  </div>
                ) : activeLeaderboard.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <Medal className="w-8 h-8 text-zinc-600 mx-auto" />
                    <p className="text-xs font-mono text-zinc-300">
                      {leaderboardScope === 'global'
                        ? 'No global scores posted yet.'
                        : 'No local scores saved on this device yet.'}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-500">
                      Win a 1v1 match and enter your name to claim the #1 spot for all players.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-[10px] text-zinc-400 uppercase tracking-wider">
                          <th className="py-2 pr-2 font-medium">Rank</th>
                          <th className="py-2 px-2 font-medium">Player</th>
                          <th className="py-2 px-2 font-medium">Fighter &amp; Arena</th>
                          <th className="py-2 px-2 font-medium text-center">Rounds</th>
                          <th className="py-2 px-2 font-medium text-right hidden sm:table-cell">Combo</th>
                          <th className="py-2 pl-2 font-medium text-right">Best Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900">
                        {activeLeaderboard.map((entry, idx) => {
                          const rank = idx + 1;
                          const isCurrentUser =
                            Boolean(authUser?.uid) && entry.authorId === authUser?.uid;
                          const isHighlighted = savedEntryId === entry.id || isCurrentUser;
                          const canDeleteGlobal =
                            leaderboardScope === 'global' && isCurrentUser;
                          const rankColor =
                            rank === 1
                              ? 'text-amber-400 font-bold'
                              : rank === 2
                              ? 'text-zinc-200 font-bold'
                              : rank === 3
                              ? 'text-orange-400 font-bold'
                              : 'text-zinc-500';
                          return (
                            <tr
                              key={entry.id}
                              className={
                                isHighlighted
                                  ? 'bg-amber-400/10 text-white'
                                  : 'hover:bg-zinc-900/50 text-zinc-200'
                              }
                            >
                              <td className={`py-2.5 pr-2 tabular-nums ${rankColor}`}>#{rank}</td>
                              <td className="py-2.5 px-2 font-semibold text-white max-w-[150px] truncate">
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="truncate">{entry.playerName}</span>
                                  {isCurrentUser && (
                                    <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
                                      You
                                    </span>
                                  )}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 whitespace-nowrap">
                                <div className="text-zinc-200">{entry.fighter}</div>
                                <div className="text-[10px] text-zinc-500">
                                  {entry.arena || 'Chinese New Year'}
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-center text-zinc-300 tabular-nums whitespace-nowrap">
                                {entry.roundsRecord}
                              </td>
                              <td className="py-2.5 px-2 text-right text-zinc-400 tabular-nums hidden sm:table-cell">
                                {entry.maxCombo}x
                              </td>
                              <td className="py-2.5 pl-2 text-right font-bold text-amber-400 tabular-nums whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <span>{entry.score.toLocaleString()}</span>
                                  {canDeleteGlobal && (
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteGlobalEntry(entry.id)}
                                      className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
                                      title="Delete your score"
                                      aria-label="Delete your score"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-4 sm:px-5 py-3 border-t border-zinc-800 flex items-center justify-between gap-3">
                {leaderboardScope === 'local' &&
                (leaderboard.length > 0 || matchRecord.wins + matchRecord.losses + matchRecord.draws > 0) ? (
                  <button
                    type="button"
                    onClick={handleClearLeaderboard}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-mono inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      confirmClearBoard
                        ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                        : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-300'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{confirmClearBoard ? 'Confirm Clear Local?' : 'Clear Local'}</span>
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-zinc-500">
                    {leaderboardScope === 'global'
                      ? 'Shared live rankings visible to all players'
                      : 'Saved locally on this device'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowLeaderboardModal(false);
                    setConfirmClearBoard(false);
                  }}
                  className="min-h-[38px] px-5 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-xs font-mono cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Inline Embedded Bottom Controls Bar (Visible during Active Inline Match) */}
        {!isFullscreen && matchState !== 'TITLE_MENU' && (
          <div className="p-4 bg-zinc-950 border-t border-zinc-900 flex flex-col lg:flex-row items-center justify-between gap-4">
            {isMobileOrTablet ? (
              /* Android, iOS & Tablet Inline Touch Pad */
              <div
                className={`flex flex-wrap items-center justify-center gap-3 w-full lg:w-auto ${
                  touchPrefs.swapSides ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <VirtualJoystick
                  size={Math.round(88 * joystickScale)}
                  label="MOVE"
                  accentClass="border-zinc-700"
                  onDirectionChange={(dirs) => handleJoystick(1, dirs)}
                />

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    {...bindHold('touch_p1_guard')}
                    className="min-h-[44px] px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-700 border border-zinc-800 text-sky-300 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer touch-none select-none"
                    title="Guard"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Guard</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      fireTouchAttack(1, 'punch');
                    }}
                    className="min-h-[44px] px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-700 border border-zinc-700 text-white text-xs font-mono font-semibold cursor-pointer touch-none select-none"
                  >
                    Punch
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      fireTouchAttack(1, 'kick');
                    }}
                    className="min-h-[44px] px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-700 border border-zinc-700 text-amber-300 text-xs font-mono font-semibold cursor-pointer touch-none select-none"
                  >
                    Kick
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      fireTouchAttack(1, 'special');
                    }}
                    className="min-h-[44px] px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-700 border border-sky-800 text-sky-300 text-xs font-mono font-semibold inline-flex items-center gap-1 cursor-pointer touch-none select-none"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Wave</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      fireTouchAttack(1, 'super');
                    }}
                    disabled={hud.p1Energy < MAX_ENERGY}
                    className={`min-h-[44px] px-3.5 rounded-lg text-xs font-mono font-bold inline-flex items-center gap-1 transition-colors touch-none select-none ${
                      hud.p1Energy >= MAX_ENERGY
                        ? 'bg-white text-black hover:bg-zinc-200 cursor-pointer'
                        : 'bg-zinc-900 text-zinc-600 border border-zinc-850 cursor-not-allowed'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Super</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Computer / Desktop Clean Keyboard Action Strip (No Touch Cursor/Pad) */
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={openControlsCustomizer}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-mono font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Keyboard className="w-3.5 h-3.5 text-amber-400" />
                  <span>Customize Keys</span>
                </button>
                <span className="text-[11px] font-mono text-zinc-400">
                  Esc Pause · Hold away to auto-block
                </span>
              </div>
            )}

            {/* Dynamic Keyboard Legend Reflecting User's Custom Keys */}
            <div className="text-[11px] font-mono text-zinc-400 text-center lg:text-right space-y-1">
              <div>
                <span className="text-zinc-200 font-semibold">P1:</span>{' '}
                {formatKeyCode(keyBindings.p1.left)}/{formatKeyCode(keyBindings.p1.right)}/
                {formatKeyCode(keyBindings.p1.jump)}/{formatKeyCode(keyBindings.p1.crouch)} Move ·{' '}
                {formatKeyCode(keyBindings.p1.punch)} Punch · {formatKeyCode(keyBindings.p1.kick)} Kick ·{' '}
                {formatKeyCode(keyBindings.p1.special)} Wave · {formatKeyCode(keyBindings.p1.super)} Super ·{' '}
                {formatKeyCode(keyBindings.p1.guard)} Guard
              </div>
              {mode === '2p' ? (
                <div>
                  <span className="text-zinc-200 font-semibold">P2:</span>{' '}
                  {formatKeyCode(keyBindings.p2.left)}/{formatKeyCode(keyBindings.p2.right)}/
                  {formatKeyCode(keyBindings.p2.jump)}/{formatKeyCode(keyBindings.p2.crouch)} Move ·{' '}
                  {formatKeyCode(keyBindings.p2.punch)} Punch · {formatKeyCode(keyBindings.p2.kick)} Kick ·{' '}
                  {formatKeyCode(keyBindings.p2.special)} Wave · {formatKeyCode(keyBindings.p2.super)} Super ·{' '}
                  {formatKeyCode(keyBindings.p2.guard)} Guard
                </div>
              ) : (
                isMobileOrTablet && (
                  <div className="flex items-center justify-center lg:justify-end gap-2">
                    <span>Touch Cursor Active · Tap Settings to customize layout or keys</span>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* Inline Global Leaderboard & Match Record Panel (Shows Every Player's Best Score) */}
      {!isFullscreen && (
        <div
          id="street-fighter-leaderboard-card"
          className="rounded-2xl bg-zinc-950 border border-zinc-850 p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white font-mono">
                  {leaderboardScope === 'global'
                    ? `All Players Leaderboard · Best Score (${globalLeaderboard.length})`
                    : `This Device · Best Score (${leaderboard.length})`}
                </h4>
                <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
                  Your Record: {matchRecord.wins}W · {matchRecord.losses}L
                  {matchRecord.draws > 0 ? ` · ${matchRecord.draws}D` : ''} · Personal Best{' '}
                  <strong className="text-amber-400">{matchRecord.bestScore.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-zinc-900 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setLeaderboardScope('global')}
                  className={`min-h-[34px] px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    leaderboardScope === 'global'
                      ? 'bg-white text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Global ({globalLeaderboard.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLeaderboardScope('local')}
                  className={`min-h-[34px] px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    leaderboardScope === 'local'
                      ? 'bg-white text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Device ({leaderboard.length})
                </button>
              </div>

              <button
                type="button"
                onClick={openLeaderboard}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-amber-400 hover:text-amber-300 text-[11px] font-mono font-semibold transition-colors cursor-pointer"
              >
                Full Board
              </button>
            </div>
          </div>

          {leaderboardScope === 'global' && globalLoading ? (
            <p className="text-xs font-mono text-zinc-400 py-2">
              Syncing live global leaderboard...
            </p>
          ) : activeLeaderboard.length === 0 ? (
            <p className="text-xs font-mono text-zinc-400">
              {leaderboardScope === 'global'
                ? 'No player scores yet. Finish a 1v1 match and save your name to claim #1 on the board!'
                : 'No scores saved on this device yet. Play a 1v1 match to record your Best Score.'}
            </p>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-zinc-900 border-t border-zinc-900 pr-1">
              {activeLeaderboard.map((entry, idx) => {
                const rank = idx + 1;
                const isCurrentUser =
                  Boolean(authUser?.uid) && entry.authorId === authUser?.uid;
                const rankClass =
                  rank === 1
                    ? 'text-amber-400 font-bold'
                    : rank === 2
                    ? 'text-zinc-200 font-bold'
                    : rank === 3
                    ? 'text-orange-400 font-bold'
                    : 'text-zinc-500';
                return (
                  <div
                    key={entry.id}
                    className={`py-2.5 px-2 rounded-lg flex items-center justify-between gap-3 text-xs font-mono ${
                      savedEntryId === entry.id || isCurrentUser
                        ? 'bg-amber-400/10 text-white'
                        : 'text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-7 shrink-0 tabular-nums ${rankClass}`}>#{rank}</span>
                      <span className="font-semibold text-white truncate">{entry.playerName}</span>
                      {isCurrentUser && (
                        <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30 shrink-0">
                          You
                        </span>
                      )}
                      <span className="text-[11px] text-zinc-400 truncate hidden sm:inline">
                        {entry.fighter} · {entry.arena || 'Chinese New Year'} · {entry.roundsRecord}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      {entry.maxCombo >= 2 && (
                        <span className="text-[11px] text-zinc-500 hidden md:inline">
                          {entry.maxCombo}x combo
                        </span>
                      )}
                      <span className="font-bold text-amber-400">
                        {entry.score.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
