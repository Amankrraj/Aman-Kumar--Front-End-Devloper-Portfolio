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
} from 'lucide-react';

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

interface FighterPreset {
  id: string;
  name: string;
  style: string;
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  hair: string;
  specialName: string;
  speed: number;
  power: number;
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

const FIGHTERS: FighterPreset[] = [
  {
    id: 'ryo',
    name: 'RYO',
    style: 'Shotokan Karate',
    primary: '#f8fafc',
    secondary: '#dc2626',
    accent: '#38bdf8',
    skin: '#f3c6a5',
    hair: '#18181b',
    specialName: 'HADOU WAVE',
    speed: 4.5,
    power: 1.0,
  },
  {
    id: 'kenji',
    name: 'KENJI',
    style: 'Flame Kickboxing',
    primary: '#dc2626',
    secondary: '#f59e0b',
    accent: '#fb923c',
    skin: '#f0bfa0',
    hair: '#facc15',
    specialName: 'BLAZE SHOT',
    speed: 5.0,
    power: 0.96,
  },
  {
    id: 'kai',
    name: 'KAI',
    style: 'Iron Muay Thai',
    primary: '#1e293b',
    secondary: '#eab308',
    accent: '#facc15',
    skin: '#d99b72',
    hair: '#09090b',
    specialName: 'TIGER BLAST',
    speed: 4.1,
    power: 1.15,
  },
  {
    id: 'sora',
    name: 'SORA',
    style: 'Shadow Ninjutsu',
    primary: '#0f172a',
    secondary: '#10b981',
    accent: '#34d399',
    skin: '#f5cfb6',
    hair: '#334155',
    specialName: 'TEMPEST ORB',
    speed: 5.4,
    power: 0.92,
  },
];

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
  playerName: string;
  score: number;
  fighter: string;
  opponent: string;
  mode: string;
  roundsRecord: string;
  maxCombo: number;
  perfectRounds: number;
  createdAt: number;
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
const MAX_LEADERBOARD_ENTRIES = 20;

const DEFAULT_MATCH_RECORD: MatchRecord = {
  wins: 0,
  losses: 0,
  draws: 0,
  bestScore: 0,
  bestCombo: 0,
};

function sortLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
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
        playerName: item.playerName.slice(0, 18) || 'Fighter',
        score: Math.max(0, Math.round(item.score)),
        fighter: typeof item.fighter === 'string' ? item.fighter : 'RYO',
        opponent: typeof item.opponent === 'string' ? item.opponent : 'CPU',
        mode: typeof item.mode === 'string' ? item.mode : 'vs CPU',
        roundsRecord: typeof item.roundsRecord === 'string' ? item.roundsRecord : '2-0',
        maxCombo: typeof item.maxCombo === 'number' ? Math.max(0, Math.round(item.maxCombo)) : 0,
        perfectRounds: typeof item.perfectRounds === 'number' ? Math.max(0, Math.round(item.perfectRounds)) : 0,
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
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
  const [p2Choice, setP2Choice] = useState<number>(1);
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

  // Mutable simulation refs (zero React churn inside 60fps loop)
  const matchStateRef = useRef<MatchState>('TITLE_MENU');
  const modeRef = useRef<GameMode>('cpu');
  const difficultyRef = useRef<CpuDifficulty>('fighter');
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
  const p2Ref = useRef<FighterRuntime>(createFighter(FIGHTERS[1], STAGE_W - 190, -1));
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
    setConfirmClearBoard(false);
    setShowControlsModal(false);
    setShowLeaderboardModal(false);
    setListeningTarget(null);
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

  const handleSaveLeaderboardScore = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (scoreSubmitted) return;

      const winner = hud.matchWinner;
      const isEligible = winner === 'P1' || (mode === '2p' && winner === 'P2');
      if (!isEligible) return;

      const trimmed = winnerNameInput.trim().slice(0, 18);
      const finalName = trimmed || (winner === 'P2' ? 'Player 2' : 'Fighter');
      try {
        localStorage.setItem(LAST_PLAYER_NAME_STORAGE_KEY, finalName);
      } catch {
        // ignore
      }

      const winnerFighter = winner === 'P1' ? p1Ref.current.preset.name : p2Ref.current.preset.name;
      const opponentFighter = winner === 'P1' ? p2Ref.current.preset.name : p1Ref.current.preset.name;
      const diffLabel =
        difficulty === 'master' ? 'Master' : difficulty === 'rookie' ? 'Rookie' : 'Fighter';
      const modeLabel = mode === 'cpu' ? `vs CPU (${diffLabel})` : `2P (${winner})`;
      const roundsRecord =
        winner === 'P1' ? `${hud.p1Wins}-${hud.p2Wins}` : `${hud.p2Wins}-${hud.p1Wins}`;

      const newEntry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        playerName: finalName,
        score: hud.winnerScore,
        fighter: winnerFighter,
        opponent: opponentFighter,
        mode: modeLabel,
        roundsRecord,
        maxCombo: hud.winnerMaxCombo,
        perfectRounds: hud.winnerPerfectRounds,
        createdAt: Date.now(),
      };

      setLeaderboard((prev) => {
        const next = sortLeaderboardEntries([...prev, newEntry]);
        const idx = next.findIndex((item) => item.id === newEntry.id);
        setSavedRank(idx >= 0 ? idx + 1 : null);
        return next;
      });
      setWinnerNameInput(finalName);
      setSavedEntryId(newEntry.id);
      setScoreSubmitted(true);
    },
    [
      difficulty,
      hud.matchWinner,
      hud.p1Wins,
      hud.p2Wins,
      hud.winnerMaxCombo,
      hud.winnerPerfectRounds,
      hud.winnerScore,
      mode,
      scoreSubmitted,
      winnerNameInput,
    ]
  );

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
        projectilesRef.current.push({
          owner,
          x: fighter.x + fighter.facing * 42,
          y: fighter.y - 68,
          vx: fighter.facing * 8.6,
          radius: 15,
          damage: Math.round(13 * fighter.preset.power),
          color: fighter.preset.accent,
          glow: fighter.preset.secondary,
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
        spawnCallout(fighter.preset.specialName + '!', fighter.x, fighter.y - 130, fighter.preset.accent);
        projectilesRef.current.push({
          owner,
          x: fighter.x + fighter.facing * 48,
          y: fighter.y - 68,
          vx: fighter.facing * 11.2,
          radius: 26,
          damage: Math.round(28 * fighter.preset.power),
          color: '#ffffff',
          glow: fighter.preset.accent,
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
    [playSfx]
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

        const winnerScore =
          finalWinner === 'P2' ? p2ScoreRef.current : p1ScoreRef.current;
        const winnerMaxCombo =
          finalWinner === 'P2' ? p2MaxComboRef.current : p1MaxComboRef.current;
        const winnerPerfectRounds =
          finalWinner === 'P2' ? p2PerfectRef.current : p1PerfectRef.current;

        // Update persistent local match record
        setMatchRecord((prev) => {
          if (modeRef.current === 'cpu') {
            return {
              wins: prev.wins + (finalWinner === 'P1' ? 1 : 0),
              losses: prev.losses + (finalWinner === 'P2' ? 1 : 0),
              draws: prev.draws + (finalWinner === 'DRAW' ? 1 : 0),
              bestScore:
                finalWinner === 'P1'
                  ? Math.max(prev.bestScore, p1ScoreRef.current)
                  : prev.bestScore,
              bestCombo: Math.max(prev.bestCombo, p1MaxComboRef.current),
            };
          }
          return {
            wins: prev.wins + (finalWinner === 'P1' || finalWinner === 'P2' ? 1 : 0),
            losses: prev.losses,
            draws: prev.draws + (finalWinner === 'DRAW' ? 1 : 0),
            bestScore:
              finalWinner === 'P1' || finalWinner === 'P2'
                ? Math.max(prev.bestScore, winnerScore)
                : prev.bestScore,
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
          const reach = fighter.action === 'punch' ? 68 : 84;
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
          fighter.vy = -15.6;
          fighter.action = 'jump';
          spawnSparks(fighter.x, GROUND_Y, '#94a3b8', 5, 2.5);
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

      // Ground shadow
      const heightRatio = Math.max(0.35, 1 - (GROUND_Y - f.y) / 180);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 28 * heightRatio, 7 * heightRatio, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(f.facing, 1);

      const bob =
        f.action === 'idle'
          ? Math.sin(f.animTick * 0.14) * 3
          : f.action === 'walk'
          ? Math.abs(Math.sin(f.animTick * 0.24)) * -4
          : 0;

      const crouchOffset = f.action === 'crouch' ? 24 : 0;
      const walkSwing = f.action === 'walk' ? Math.sin(f.animTick * 0.26) * 14 : 0;
      const hurtLean = f.action === 'hurt' ? -10 : 0;

      if (f.action === 'ko') {
        // Knocked out lying flat
        ctx.translate(0, -14);
        ctx.rotate(-Math.PI / 2);
      } else {
        ctx.translate(hurtLean, bob + crouchOffset);
      }

      // Super aura glow when energy is full
      if (f.energy >= MAX_ENERGY && f.action !== 'ko') {
        ctx.save();
        ctx.strokeStyle = f.preset.accent;
        ctx.globalAlpha = 0.35 + Math.sin(f.animTick * 0.25) * 0.2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -56, 30, 56, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const hipY = -44;
      const shoulderY = -84;
      const headY = -100;

      // Back Leg
      ctx.lineCap = 'round';
      ctx.lineWidth = 12;
      ctx.strokeStyle = f.preset.primary;
      ctx.beginPath();
      ctx.moveTo(-6, hipY);
      ctx.lineTo(-14 - walkSwing * 0.6, -22);
      ctx.lineTo(-18 - walkSwing, -2);
      ctx.stroke();

      // Front Leg (extended during kick!)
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

      // Kick flash arc
      if (f.action === 'kick' && f.actionTimer >= 6 && f.actionTimer <= 16) {
        ctx.strokeStyle = f.preset.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(24, hipY - 14, 38, -0.7, 0.5);
        ctx.stroke();
      }

      // Torso (Martial Arts Gi)
      ctx.fillStyle = f.preset.primary;
      ctx.beginPath();
      ctx.roundRect(-16, shoulderY, 32, 44, 6);
      ctx.fill();

      // Gi Sash / Belt
      ctx.fillStyle = f.preset.secondary;
      ctx.fillRect(-16, hipY - 8, 32, 7);
      // V-neck trim
      ctx.strokeStyle = f.preset.secondary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, shoulderY);
      ctx.lineTo(2, shoulderY + 18);
      ctx.lineTo(10, shoulderY);
      ctx.stroke();

      // Back Arm
      ctx.lineWidth = 10;
      ctx.strokeStyle = f.preset.skin;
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

      // Head
      ctx.fillStyle = f.preset.skin;
      ctx.beginPath();
      ctx.arc(0, headY, 14, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = f.preset.hair;
      ctx.beginPath();
      ctx.arc(-1, headY - 4, 14, Math.PI, Math.PI * 2);
      ctx.fill();

      // Headband + trailing ribbon
      ctx.fillStyle = f.preset.secondary;
      ctx.fillRect(-14, headY - 7, 28, 4.5);
      const wave = Math.sin(f.animTick * 0.2) * 4;
      ctx.strokeStyle = f.preset.secondary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, headY - 5);
      ctx.quadraticCurveTo(-24, headY - 4 + wave, -32, headY + 3 - wave);
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#09090b';
      ctx.fillRect(5, headY - 2, 4, 2.5);

      // Front Arm (Punch / Guard / Special)
      ctx.lineWidth = 10.5;
      ctx.strokeStyle = f.preset.skin;
      ctx.beginPath();
      ctx.moveTo(8, shoulderY + 6);
      if (f.action === 'punch') {
        ctx.lineTo(52, shoulderY + 4);
      } else if (f.action === 'special' || f.action === 'super') {
        ctx.lineTo(36, shoulderY + 10);
      } else if (f.action === 'block') {
        ctx.lineTo(18, shoulderY - 6);
      } else if (f.action === 'victory') {
        ctx.lineTo(14, shoulderY - 34);
      } else {
        ctx.lineTo(22, shoulderY + 16);
      }
      ctx.stroke();

      // Fighting Gloves
      ctx.fillStyle = f.preset.secondary;
      let fistX = 24;
      let fistY = shoulderY + 16;
      if (f.action === 'punch') {
        fistX = 54;
        fistY = shoulderY + 4;
      } else if (f.action === 'special' || f.action === 'super') {
        fistX = 38;
        fistY = shoulderY + 10;
      } else if (f.action === 'block') {
        fistX = 18;
        fistY = shoulderY - 6;
      } else if (f.action === 'victory') {
        fistX = 14;
        fistY = shoulderY - 36;
      }
      ctx.beginPath();
      ctx.arc(fistX, fistY, 7, 0, Math.PI * 2);
      ctx.fill();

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

    const renderArena = (ctx: CanvasRenderingContext2D) => {
      ctx.save();

      // Screen shake
      if (shakeRef.current > 0) {
        const sx = (Math.random() - 0.5) * shakeRef.current;
        const sy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(sx, sy);
      }

      // Twilight Dojo / Street Horizon Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, '#090d16');
      skyGrad.addColorStop(0.55, '#182235');
      skyGrad.addColorStop(1, '#312e45');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Moon / Horizon glow
      ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
      ctx.beginPath();
      ctx.arc(STAGE_W * 0.5, 118, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
      ctx.beginPath();
      ctx.arc(STAGE_W * 0.5, 118, 28, 0, Math.PI * 2);
      ctx.fill();

      // Distant Dojo Pagoda & City Skyline Silhouettes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 210, STAGE_W, GROUND_Y - 210);
      // Pagoda roof silhouette center
      ctx.beginPath();
      ctx.moveTo(290, 210);
      ctx.lineTo(380, 168);
      ctx.lineTo(470, 210);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(328, 196, 104, 28);
      // Side buildings
      ctx.fillStyle = '#111827';
      ctx.fillRect(30, 155, 76, 171);
      ctx.fillRect(122, 185, 64, 141);
      ctx.fillRect(574, 178, 68, 148);
      ctx.fillRect(658, 146, 78, 180);

      // Warm Paper Lanterns
      const lanterns = [110, 250, 510, 650];
      lanterns.forEach((lx, i) => {
        const sway = Math.sin(frameCount * 0.03 + i) * 2;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx, 120);
        ctx.lineTo(lx + sway, 150);
        ctx.stroke();

        ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.beginPath();
        ctx.ellipse(lx + sway, 158, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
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
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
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

      // Super Move Flash Backdrop
      if (superFlashRef.current > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${superFlashRef.current / 32})`;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // Draw Fighters
      drawFighter(ctx, p1Ref.current);
      drawFighter(ctx, p2Ref.current);

      // Draw Projectiles (Energy Waves / Fireballs)
      for (const p of projectilesRef.current) {
        ctx.save();
        const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.9);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, p.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Trailing comet tail
        ctx.fillStyle = p.glow;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(p.x - Math.sign(p.vx) * p.radius, p.y, p.radius * 1.4, p.radius * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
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

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderArena(ctx);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [p1Choice, p2Choice, playSfx, startRound, syncHud, triggerAttack]);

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
                  title="Local Leaderboard & Match Records"
                  aria-label="Local Leaderboard & Match Records"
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
                ? 'relative w-full aspect-[2/1] bg-black select-none overflow-hidden shrink-0 my-auto'
                : 'relative flex-1 min-h-0 w-full bg-black select-none overflow-hidden flex items-center justify-center'
              : 'relative w-full aspect-[2/1] bg-black select-none overflow-hidden'
          }
        >
          <canvas
            ref={canvasRef}
            width={STAGE_W}
            height={STAGE_H}
            className={
              isFullscreen && !isPortrait
                ? 'max-w-full max-h-full w-auto h-full aspect-[2/1] object-contain block'
                : 'w-full h-full block'
            }
          />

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

          {/* Title / Fighter Select Overlay */}
          {matchState === 'TITLE_MENU' && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-[3px] flex flex-col items-center justify-center p-3 sm:p-6 text-center overflow-y-auto z-20">
              <div className="max-w-xl w-full space-y-3 sm:space-y-4 my-auto">
                <div className="space-y-0.5">
                  <div className="text-[11px] sm:text-xs font-mono text-amber-400 tracking-wide">
                    1v1 Street Arena · Fullscreen &amp; Touch Ready
                  </div>
                  <h3 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                    Street Clash 2D
                  </h3>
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
                          className={`min-h-[36px] py-1.5 px-1 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
                            p1Choice === idx
                              ? 'bg-white text-black border-white font-bold'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                          }`}
                        >
                          {f.name}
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
                          className={`min-h-[36px] py-1.5 px-1 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
                            p2Choice === idx
                              ? 'bg-white text-black border-white font-bold'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Start Fight CTA + Customize Keys + Leaderboard */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={startMatch}
                    id="start-street-fighter-btn"
                    className="min-h-[44px] px-6 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-xs font-mono inline-flex items-center gap-2 transition-colors cursor-pointer shadow-lg whitespace-nowrap"
                  >
                    <Swords className="w-4 h-4" />
                    <span>Start Fight (Fullscreen)</span>
                  </button>
                  <button
                    type="button"
                    onClick={openLeaderboard}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-300 font-mono text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Leaderboard</span>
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
                  Fighter Select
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

          {/* Match Over Victory Modal (with Winner Name Entry for Local Leaderboard) */}
          {matchState === 'MATCH_OVER' && !showLeaderboardModal && (
            <div className="absolute inset-0 bg-black/88 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-6 text-center z-30 overflow-y-auto">
              {(() => {
                const canSubmitScore =
                  hud.matchWinner === 'P1' || (mode === '2p' && hud.matchWinner === 'P2');
                const winnerTag = hud.matchWinner === 'P2' ? 'Player 2' : 'Player 1';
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
                    </div>

                    {canSubmitScore ? (
                      scoreSubmitted ? (
                        <div className="p-3 rounded-xl bg-zinc-900/90 border border-emerald-500/40 text-xs font-mono space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              Saved to Leaderboard
                              {savedRank ? ` · Ranked #${savedRank}` : ''}
                            </span>
                          </div>
                          <div className="text-zinc-300 tabular-nums">
                            {winnerNameInput} · {hud.winnerScore.toLocaleString()} pts
                          </div>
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
                              ? `${winnerTag} Victory — Enter your name for the leaderboard`
                              : 'Victory! Enter your name to save your score'}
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
                              className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs font-mono inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Trophy className="w-3.5 h-3.5" />
                              <span>Save Score</span>
                            </button>
                          </div>
                        </form>
                      )
                    ) : (
                      <div className="text-[11px] font-mono text-zinc-400">
                        {hud.matchWinner === 'DRAW'
                          ? 'Double K.O. — Win a match to submit your score to the leaderboard.'
                          : 'Defeat the CPU to submit your score to the leaderboard.'}
                      </div>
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
                        Change Fighters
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

        {/* Local Storage Leaderboard & Match Records Modal (Works Inline & in Fullscreen) */}
        {showLeaderboardModal && (
          <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="w-full max-w-2xl rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden my-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-zinc-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                  <h4 className="text-sm sm:text-base font-bold text-white truncate">
                    Arcade Leaderboard &amp; Match Record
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

              {/* Aggregate Match Record Summary Strip */}
              <div className="px-4 sm:px-5 py-2.5 border-b border-zinc-800/80 bg-zinc-900/40 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-300 tabular-nums">
                <div>
                  Record:{' '}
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
                  Best Score:{' '}
                  <span className="text-amber-400 font-semibold">
                    {matchRecord.bestScore.toLocaleString()}
                  </span>
                  {' · '}
                  Best Combo:{' '}
                  <span className="text-white font-semibold">
                    {matchRecord.bestCombo}x
                  </span>
                </div>
              </div>

              {/* Ranked Table */}
              <div className="p-4 sm:p-5 max-h-[56vh] overflow-y-auto">
                {leaderboard.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <Medal className="w-8 h-8 text-zinc-600 mx-auto" />
                    <p className="text-xs font-mono text-zinc-300">No high scores recorded yet.</p>
                    <p className="text-[11px] font-mono text-zinc-500">
                      Win a 1v1 match and enter your name to claim the #1 spot.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-[10px] text-zinc-400 uppercase tracking-wider">
                          <th className="py-2 pr-2 font-medium">Rank</th>
                          <th className="py-2 px-2 font-medium">Player</th>
                          <th className="py-2 px-2 font-medium">Fighter</th>
                          <th className="py-2 px-2 font-medium hidden sm:table-cell">Mode</th>
                          <th className="py-2 px-2 font-medium text-center">Rounds</th>
                          <th className="py-2 px-2 font-medium text-right hidden sm:table-cell">Combo</th>
                          <th className="py-2 pl-2 font-medium text-right">Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900">
                        {leaderboard.map((entry, idx) => {
                          const rank = idx + 1;
                          const isHighlighted = savedEntryId === entry.id;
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
                              <td className="py-2.5 px-2 font-semibold text-white max-w-[130px] truncate">
                                {entry.playerName}
                              </td>
                              <td className="py-2.5 px-2 text-zinc-300 whitespace-nowrap">
                                {entry.fighter}
                              </td>
                              <td className="py-2.5 px-2 text-zinc-400 whitespace-nowrap hidden sm:table-cell">
                                {entry.mode}
                              </td>
                              <td className="py-2.5 px-2 text-center text-zinc-300 tabular-nums whitespace-nowrap">
                                {entry.roundsRecord}
                              </td>
                              <td className="py-2.5 px-2 text-right text-zinc-400 tabular-nums hidden sm:table-cell">
                                {entry.maxCombo}x
                              </td>
                              <td className="py-2.5 pl-2 text-right font-bold text-amber-400 tabular-nums whitespace-nowrap">
                                {entry.score.toLocaleString()}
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
                {leaderboard.length > 0 || matchRecord.wins + matchRecord.losses + matchRecord.draws > 0 ? (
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
                    <span>{confirmClearBoard ? 'Confirm Clear All?' : 'Clear Records'}</span>
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-zinc-500">Saved locally on this device</span>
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

        {/* Inline Embedded Bottom Controls Bar (Touch Pad ONLY for Android/iOS/Tablet; Keyboard + Customizer for Computer) */}
        {!isFullscreen && (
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

      {/* Inline Local Leaderboard & Match Record Panel (Visible when not in fullscreen) */}
      {!isFullscreen && (
        <div
          id="street-fighter-leaderboard-card"
          className="rounded-xl bg-zinc-950 border border-zinc-900 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <h4 className="text-xs sm:text-sm font-semibold text-white font-mono">
                Local Leaderboard &amp; Match Record
              </h4>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-zinc-400 tabular-nums">
              <span>
                {matchRecord.wins}W · {matchRecord.losses}L
                {matchRecord.draws > 0 ? ` · ${matchRecord.draws}D` : ''} · Best{' '}
                <strong className="text-white">{matchRecord.bestScore.toLocaleString()}</strong>
              </span>
              {leaderboard.length > 0 && (
                <button
                  type="button"
                  onClick={openLeaderboard}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors cursor-pointer"
                >
                  Full Board ({leaderboard.length})
                </button>
              )}
            </div>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-xs font-mono text-zinc-400">
              No scores saved yet. Win a 1v1 match and enter your name to rank on this device&apos;s leaderboard.
            </p>
          ) : (
            <div className="divide-y divide-zinc-900 border-t border-zinc-900">
              {leaderboard.slice(0, 5).map((entry, idx) => {
                const rank = idx + 1;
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
                    className={`py-2 flex items-center justify-between gap-3 text-xs font-mono ${
                      savedEntryId === entry.id ? 'text-white' : 'text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-6 shrink-0 tabular-nums ${rankClass}`}>#{rank}</span>
                      <span className="font-semibold text-white truncate">{entry.playerName}</span>
                      <span className="text-[11px] text-zinc-400 truncate hidden sm:inline">
                        {entry.fighter} · {entry.roundsRecord} · {entry.mode}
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
