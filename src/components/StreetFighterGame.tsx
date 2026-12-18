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
  Crown,
  BadgeCheck,
  Music,
  Copy,
  Link2,
  Radio,
  Wifi,
  UserPlus,
  MessageCircle,
  Send,
  ArrowLeftRight,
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
import {
  createDuelRoom,
  DuelControlPacket,
  DuelRoomDoc,
  FighterSyncSnapshot,
  GuestInputPacket,
  HostStatePacket,
  ICE_SERVERS,
  joinDuelRoom,
  leaveOrCloseDuelRoom,
  normalizeRoomCode,
  ProjectileSyncSnapshot,
  subscribeDuelRoom,
  subscribeGuestInputFallback,
  subscribeHostStateFallback,
  subscribeQuickChatFallback,
  updateGuestDuelRoom,
  updateHostDuelRoom,
  waitForIceGathering,
  writeGuestInputFallback,
  writeHostStateFallback,
  writeQuickChatFallback,
} from '../utils/duelRoomSync';

interface StreetFighterGameProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onGameActiveChange?: (active: boolean) => void;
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
  headline: string;
  hostName: string;
  stageTag: string;
  metaText: string;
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

interface ComboWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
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
const QUICK_REACTIONS = ['🔥', '⚡', '👏', '😈', '😂'] as const;
const QUICK_CHAT_PRESETS = ['GG!', 'Nice combo!', 'Rematch?', 'One more!', 'Wait up!'] as const;

const ARENAS: ArenaPreset[] = [
  {
    id: 'cny_festival',
    name: 'Chinese New Year',
    shortName: 'Chinese New Year',
    subtitle: 'Flying Dragons, Lanterns & Fireworks',
    headline: 'Chinese New Year — Flying Dragons, Lanterns & Fireworks',
    hostName: 'Ryo',
    stageTag: 'Festival',
    metaText: 'Stage 01 · Dragon Courtyard',
    swatch: 'from-red-600 via-amber-500 to-rose-900',
  },
  {
    id: 'mahabharata',
    name: 'Mahabharata Kurukshetra',
    shortName: 'Mahabharata',
    subtitle: 'Dueling Soldiers, Chariots & Embers',
    headline: 'Mahabharata Kurukshetra — Dueling Soldiers & Chariots',
    hostName: 'Kai',
    stageTag: 'Warfield',
    metaText: 'Stage 02 · Burning Battlefield',
    swatch: 'from-orange-500 via-amber-600 to-red-950',
  },
  {
    id: 'neon_dojo',
    name: 'Neon Rooftop Dojo',
    shortName: 'Neon Dojo',
    subtitle: 'Midnight Skyline & Cyber Lanterns',
    headline: 'Neon Rooftop Dojo — Midnight Skyline & Cyber Lanterns',
    hostName: 'Sora',
    stageTag: 'Cyber Dojo',
    metaText: 'Stage 03 · Midnight Rooftop',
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

// Close-up expressive Character Face Logo SVG matching each fighter's in-game look
const FighterFaceLogo: React.FC<{ fighter: string; className?: string }> = ({
  fighter,
  className = 'w-14 h-14',
}) => {
  const key = fighter.toUpperCase();
  const isThor = key.includes('THOR');
  const isKai = key.includes('KAI');
  const isSora = key.includes('SORA');

  const bgGradient = isThor
    ? 'from-[#232046] via-[#342a6b] to-[#0f172a]'
    : isKai
    ? 'from-[#4a1c0c] via-[#7c2d12] to-[#1c110a]'
    : isSora
    ? 'from-[#062e24] via-[#0f3d33] to-[#090d16]'
    : 'from-[#4c1222] via-[#7f1d32] to-[#18121c]';

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-gradient-to-br ${bgGradient} flex items-center justify-center shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" className="w-full h-full block">
        {/* Subtle radial halo behind character face */}
        <circle
          cx="40"
          cy="44"
          r="34"
          fill={
            isThor
              ? 'rgba(56,189,248,0.18)'
              : isKai
              ? 'rgba(251,191,36,0.2)'
              : isSora
              ? 'rgba(52,211,153,0.18)'
              : 'rgba(244,85,119,0.2)'
          }
        />

        {isThor ? (
          /* THOR: Big Winged Silver Asgardian Helmet + Golden Beard + Glowing Cyan Eyes */
          <g transform="translate(0, 2)">
            {/* Golden Viking mane behind helmet */}
            <path d="M13 38 Q9 58 17 72 L28 65 L26 42 Z" fill="#eab308" />
            <path d="M67 38 Q71 58 63 72 L52 65 L54 42 Z" fill="#eab308" />
            {/* Neck & broad collar */}
            <path d="M22 65 Q40 76 58 65 L64 78 L16 78 Z" fill="#334155" />
            <path d="M24 66 L40 73 L56 66 L52 78 L28 78 Z" fill="#dc2626" />
            {/* Face base (larger close-up) */}
            <ellipse cx="40" cy="45" rx="22" ry="24" fill="#f2c7a5" />
            {/* Sculpted golden Viking beard */}
            <path
              d="M19 47 Q22 67 40 71 Q58 67 61 47 L55 51 Q48 56 40 56 Q32 56 25 51 Z"
              fill="#ca8a04"
            />
            <path d="M29 56 Q40 61 51 56 L47 64 Q40 67 33 64 Z" fill="#eab308" />
            {/* Determined mouth */}
            <path d="M33 56 Q40 54 47 56" stroke="#713f12" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            {/* Swept Silver Helmet Wings */}
            <path d="M17 31 L3 10 L17 20 L11 6 L26 24 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.4" />
            <path d="M63 31 L77 10 L63 20 L69 6 L54 24 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.4" />
            {/* Silver Asgardian Helmet Dome */}
            <path d="M16 36 C16 14 64 14 64 36 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
            <path d="M24 22 C33 17 47 17 56 22 L52 32 L28 32 Z" fill="#f8fafc" opacity="0.65" />
            {/* Brow band & nose guard */}
            <rect x="15" y="31" width="50" height="7" rx="3" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
            <rect x="37" y="32" width="6" height="16" rx="2.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
            {/* Glowing Electric Cyan Thunder Eyes */}
            <path d="M23 41 L34 43 L32 47 L24 46 Z" fill="#38bdf8" />
            <path d="M57 41 L46 43 L48 47 L56 46 Z" fill="#38bdf8" />
            <circle cx="29" cy="44" r="1.8" fill="#ffffff" />
            <circle cx="51" cy="44" r="1.8" fill="#ffffff" />
          </g>
        ) : isKai ? (
          /* KAI: Big Ornate Golden Royal Mukut Crown + Crimson Tilak + Fierce Warrior Face */
          <g transform="translate(0, 2)">
            {/* Dark warrior hair locks */}
            <path d="M14 38 Q12 58 20 69 L28 60 Z" fill="#09090b" />
            <path d="M66 38 Q68 58 60 69 L52 60 Z" fill="#09090b" />
            {/* Golden armor collar */}
            <path d="M18 65 L40 73 L62 65 L66 78 L14 78 Z" fill="#f59e0b" />
            <path d="M26 67 L40 74 L54 67 L50 78 L30 78 Z" fill="#b91c1c" />
            {/* Large warm bronze warrior face */}
            <ellipse cx="40" cy="47" rx="22" ry="23" fill="#c98a5f" />
            {/* Dark hair framing forehead */}
            <path d="M18 40 C18 24 62 24 62 40 L57 34 L23 34 Z" fill="#18181b" />
            {/* Tall Ornate Golden Royal Mukut Crown */}
            <path
              d="M17 34 L21 15 L30 24 L40 5 L50 24 L59 15 L63 34 Z"
              fill="#f59e0b"
              stroke="#fef08a"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <rect x="17" y="29" width="46" height="6" rx="2.5" fill="#eab308" stroke="#fef08a" strokeWidth="1.2" />
            {/* Crown ruby & crimson tilak */}
            <circle cx="40" cy="21" r="3.4" fill="#dc2626" stroke="#fef08a" strokeWidth="1" />
            <path d="M38.2 35 L41.8 35 L40 43 Z" fill="#dc2626" />
            {/* Sharp warrior eyebrows & eyes */}
            <path d="M22 41 L35 44" stroke="#09090b" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M58 41 L45 44" stroke="#09090b" strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="29" cy="47" rx="4.5" ry="2.8" fill="#ffffff" />
            <ellipse cx="51" cy="47" rx="4.5" ry="2.8" fill="#ffffff" />
            <circle cx="30" cy="47" r="2.2" fill="#09090b" />
            <circle cx="50" cy="47" r="2.2" fill="#09090b" />
            {/* Fierce warrior mustache/mouth */}
            <path d="M30 58 Q40 54 50 58" stroke="#18181b" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M34 62 Q40 60 46 62" stroke="#7c2d12" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ) : isSora ? (
          /* SORA: Big Obsidian Shinobi Hood + Silver Forehead Crest + Glowing Emerald Eyes */
          <g transform="translate(0, 2)">
            {/* Shinobi collar */}
            <path d="M16 66 L40 75 L64 66 L68 78 L12 78 Z" fill="#0f172a" />
            <path d="M24 68 L40 75 L56 68" stroke="#10b981" strokeWidth="3" fill="none" />
            {/* Full Ninja Hood Head (large close-up) */}
            <ellipse cx="40" cy="43" rx="25" ry="27" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
            {/* Spiky hair tuft peeking on top */}
            <path d="M22 22 L30 9 L39 18 L48 8 L58 22 Z" fill="#1e293b" />
            {/* Eye-slit skin band */}
            <path
              d="M19 37 Q40 34 61 37 L59 50 Q40 47 21 50 Z"
              fill="#f5cfb6"
            />
            {/* Lower ninja face mask */}
            <path d="M18 48 Q40 44 62 48 L59 64 Q40 72 21 64 Z" fill="#111827" />
            <path d="M26 55 L54 55" stroke="#1f2937" strokeWidth="2" strokeLinecap="round" />
            {/* Metallic Shinobi Forehead Plate */}
            <rect x="16" y="26" width="48" height="9" rx="3.5" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
            <rect x="31" y="28.5" width="18" height="4" rx="1.8" fill="#10b981" />
            {/* Glowing Emerald Shinobi Eyes */}
            <path d="M22 40 L35 42.5 L33 46.5 L23 45 Z" fill="#10b981" />
            <path d="M58 40 L45 42.5 L47 46.5 L57 45 Z" fill="#10b981" />
            <circle cx="29" cy="43.5" r="1.9" fill="#d1fae5" />
            <circle cx="51" cy="43.5" r="1.9" fill="#d1fae5" />
          </g>
        ) : (
          /* RYO: Big Spiky Dark Karate Hair + Bold Crimson Headband + Determined Face */
          <g transform="translate(0, 2)">
            {/* Flowing red headband tails behind head */}
            <path d="M16 32 Q4 35 6 48 Q12 44 19 38 Z" fill="#dc2626" />
            <path d="M64 32 Q76 35 74 48 Q68 44 61 38 Z" fill="#dc2626" />
            {/* White karate gi collar */}
            <path d="M16 66 L40 77 L64 66 L68 78 L12 78 Z" fill="#f8fafc" />
            <path d="M26 67 L40 77 L54 67" stroke="#cbd5e1" strokeWidth="2.5" fill="none" />
            {/* Large face base */}
            <ellipse cx="40" cy="46" rx="22" ry="24" fill="#f3c6a5" />
            {/* Spiky Shotokan Hair */}
            <path
              d="M15 36 L14 20 L25 24 L29 8 L39 19 L49 7 L54 22 L66 17 L65 36 Z"
              fill="#18181b"
            />
            {/* Bold Crimson Hachimaki Headband */}
            <rect x="16" y="28" width="48" height="8" rx="3" fill="#dc2626" />
            <rect x="20" y="30" width="40" height="2" rx="1" fill="#f87171" opacity="0.55" />
            {/* Intense brows & eyes */}
            <path d="M22 41 L35 44" stroke="#18181b" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M58 41 L45 44" stroke="#18181b" strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="29" cy="47" rx="4.4" ry="2.8" fill="#ffffff" />
            <ellipse cx="51" cy="47" rx="4.4" ry="2.8" fill="#ffffff" />
            <circle cx="30" cy="47" r="2.2" fill="#09090b" />
            <circle cx="50" cy="47" r="2.2" fill="#09090b" />
            {/* Sharp jawline nose & battle grin */}
            <path d="M40 48 L38.5 54 L41.5 54" stroke="#c8926d" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M32 60 Q40 57.5 48 60" stroke="#7c2d12" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

// Simple original background-theme emblem for each Battle Arena Stage (no character face)
const ArenaThemeLogo: React.FC<{ arenaId: ArenaId; className?: string }> = ({
  arenaId,
  className = 'w-10 h-10',
}) => {
  const bgClass =
    arenaId === 'cny_festival'
      ? 'from-[#5a1019] via-[#991b1b] to-[#280812]'
      : arenaId === 'mahabharata'
      ? 'from-[#7c2d12] via-[#c2410c] to-[#2a0c09]'
      : 'from-[#172554] via-[#312e81] to-[#090d16]';

  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-gradient-to-br ${bgClass} flex items-center justify-center shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-full h-full block">
        {arenaId === 'cny_festival' ? (
          /* Chinese New Year: Minimal Crimson Lantern + Gold Pagoda Accent */
          <g>
            <circle cx="24" cy="24" r="17" fill="rgba(251,191,36,0.16)" />
            <line x1="24" y1="7" x2="24" y2="13" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="18" y="12" width="12" height="3" rx="1.5" fill="#f59e0b" />
            <ellipse cx="24" cy="24" rx="10.5" ry="9.5" fill="#dc2626" stroke="#fde047" strokeWidth="1.6" />
            <ellipse cx="24" cy="24" rx="5" ry="9.3" fill="none" stroke="#fca5a5" strokeWidth="1.1" opacity="0.7" />
            <rect x="19" y="33" width="10" height="2.8" rx="1.2" fill="#f59e0b" />
            <line x1="24" y1="36" x2="24" y2="41.5" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
          </g>
        ) : arenaId === 'mahabharata' ? (
          /* Mahabharata Kurukshetra: Blazing Golden Surya Chakra Sun Disc */
          <g>
            <circle cx="24" cy="24" r="16" fill="rgba(251,191,36,0.18)" />
            <circle cx="24" cy="24" r="10.5" fill="none" stroke="#fde047" strokeWidth="2.2" />
            <circle cx="24" cy="24" r="4.5" fill="#fef08a" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="24"
                y1="10"
                x2="24"
                y2="6.5"
                stroke="#fde047"
                strokeWidth="2.2"
                strokeLinecap="round"
                transform={`rotate(${deg} 24 24)`}
              />
            ))}
          </g>
        ) : (
          /* Neon Rooftop Dojo: Minimal Cyber Torii Gate + Glowing Horizon Moon */
          <g>
            <circle cx="24" cy="18" r="10" fill="rgba(56,189,248,0.22)" />
            <circle cx="24" cy="18" r="5.5" fill="#bae6fd" opacity="0.9" />
            <path d="M10 17 Q24 14 38 17" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <line x1="13" y1="22.5" x2="35" y2="22.5" stroke="#f45577" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="17" y1="18" x2="17" y2="38" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="31" y1="18" x2="31" y2="38" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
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
  const hasCoarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const isCoarseOnly =
    hasCoarsePointer &&
    !Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
  const isTouchTabletViewport =
    hasCoarsePointer && navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) <= 1024;
  return isAndroid || isIOS || isTabletUA || isCoarseOnly || isTouchTabletViewport;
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
  rotated90?: boolean;
  onDirectionChange: (dirs: { left: boolean; right: boolean; up: boolean; down: boolean }) => void;
}

const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  size = 112,
  label = 'MOVE',
  accentClass = 'border-zinc-600/80',
  rotated90 = false,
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
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Map screen-space deltas into rotated visual coordinates when CSS 90deg auto-landscape is active
    const rawX = rotated90 ? dy : dx;
    const rawY = rotated90 ? -dx : dy;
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
  onGameActiveChange,
}) => {
  const cabinetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sfxNoiseBufRef = useRef<AudioBuffer | null>(null);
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
  const [preferPortraitMode, setPreferPortraitMode] = useState<boolean>(false);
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
  const comboWavesRef = useRef<ComboWave[]>([]);
  const snapshotsCapturedRef = useRef(false);
  const [arenaSnapshots, setArenaSnapshots] = useState<Partial<Record<ArenaId, string>>>({});
  const victorySongNodesRef = useRef<AudioNode[]>([]);
  const victorySongTimerRef = useRef<number | null>(null);
  const [isVictorySongPlaying, setIsVictorySongPlaying] = useState(false);

  // Online 2P Room Code & Hybrid WebRTC/Firestore Sync State
  const [versusSubMode, setVersusSubMode] = useState<'online' | 'local'>('online');
  const [duelRoom, setDuelRoom] = useState<DuelRoomDoc | null>(null);
  const [onlineRole, setOnlineRole] = useState<'host' | 'guest' | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [roomBusy, setRoomBusy] = useState<boolean>(false);
  const [roomError, setRoomError] = useState<string>('');
  const [roomNotice, setRoomNotice] = useState<string>('');
  const [codeCopied, setCodeCopied] = useState<'code' | 'link' | null>(null);
  const [p2pStatus, setP2pStatus] = useState<'idle' | 'signaling' | 'p2p' | 'cloud'>('idle');
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [chatToast, setChatToast] = useState<{
    sender: string;
    text: string;
    kind?: 'chat' | 'reaction' | 'rematch';
    nonce: number;
  } | null>(null);
  const [quickChatInput, setQuickChatInput] = useState<string>('');
  const [showStageQuickChat, setShowStageQuickChat] = useState<boolean>(false);
  const [rematchRequestedFromGuest, setRematchRequestedFromGuest] = useState<boolean>(false);
  const [guestRematchSent, setGuestRematchSent] = useState<boolean>(false);
  const chatToastTimerRef = useRef<number | null>(null);
  const lastQuickChatNonceRef = useRef<number>(0);

  const versusSubModeRef = useRef<'online' | 'local'>('online');
  const duelRoomRef = useRef<DuelRoomDoc | null>(null);
  const onlineRoleRef = useRef<'host' | 'guest' | null>(null);
  const p2pStatusRef = useRef<'idle' | 'signaling' | 'p2p' | 'cloud'>('idle');
  const authUserRef = useRef<User | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const signalingKeyRef = useRef<string>('');
  const appliedRemoteAnswerKeyRef = useRef<string>('');
  const remoteGuestInputRef = useRef<GuestInputPacket>({
    left: false,
    right: false,
    jump: false,
    crouch: false,
    guard: false,
    attackKind: '',
    attackSeq: 0,
    seq: 0,
  });
  const lastConsumedGuestAttackSeqRef = useRef<number>(0);
  const localGuestAttackSeqRef = useRef<number>(0);
  const localGuestAttackKindRef = useRef<GuestInputPacket['attackKind']>('');
  const localGuestSeqRef = useRef<number>(0);
  const prevGuestAttackKeysRef = useRef({
    punch: false,
    kick: false,
    special: false,
    super: false,
  });
  const remoteHostStateRef = useRef<HostStatePacket | null>(null);
  const lastAppliedHostSeqRef = useRef<number>(0);
  const lastPlayedGuestSfxSeqRef = useRef<number>(0);
  const hostSfxSeqRef = useRef<number>(0);
  const hostSfxTypeRef = useRef<string>('');
  const hostStateSeqRef = useRef<number>(0);
  const lastFallbackWriteMsRef = useRef<number>(0);
  const lastFallbackInputMsRef = useRef<number>(0);
  const lastFallbackInputSigRef = useRef<string>('');
  const lastFallbackMatchOverSentRef = useRef<boolean>(false);
  const lastHandledMatchNonceRef = useRef<number>(0);
  const lastBroadcastMatchStateRef = useRef<string>('');

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    versusSubModeRef.current = versusSubMode;
  }, [versusSubMode]);

  useEffect(() => {
    duelRoomRef.current = duelRoom;
  }, [duelRoom]);

  useEffect(() => {
    onlineRoleRef.current = onlineRole;
  }, [onlineRole]);

  useEffect(() => {
    p2pStatusRef.current = p2pStatus;
  }, [p2pStatus]);

  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);

  useEffect(() => {
    arenaRef.current = arenaChoice;
  }, [arenaChoice]);

  // Detect ?room=XXXXXX invite query parameter on load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawCode = params.get('room');
      if (rawCode) {
        const clean = normalizeRoomCode(rawCode);
        if (clean.length === 6) {
          setMode('2p');
          setVersusSubMode('online');
          setJoinCodeInput(clean);
          setRoomNotice(`Invite code ${clean} loaded — tap Join Room to connect & play!`);
        }
      }
    } catch {
      // ignore URL parsing errors
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      authUserRef.current = user;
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

  // Notify portfolio shell when a match, fullscreen arcade view, or game modal is active so floating overlays stay hidden
  useEffect(() => {
    const isPlayingMatch =
      matchState !== 'TITLE_MENU' ||
      isFullscreen ||
      showControlsModal ||
      showLeaderboardModal;
    onGameActiveChange?.(isPlayingMatch);
    return () => {
      onGameActiveChange?.(false);
    };
  }, [matchState, isFullscreen, showControlsModal, showLeaderboardModal, onGameActiveChange]);

  // Synthesized Arcade Fighting Sound Effects (Multi-layered Oscillators + Filtered Noise)
  const playSfx = useCallback(
    (
      type:
        | 'punch'
        | 'kick'
        | 'hit'
        | 'heavyHit'
        | 'block'
        | 'special'
        | 'super'
        | 'ko'
        | 'bell'
        | 'jump'
    ) => {
      if (
        onlineRoleRef.current === 'host' &&
        modeRef.current === '2p' &&
        versusSubModeRef.current === 'online'
      ) {
        hostSfxSeqRef.current += 1;
        hostSfxTypeRef.current = type;
      }
      if (!soundEnabledRef.current) return;
      try {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
          sfxNoiseBufRef.current = null;
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        if (!sfxNoiseBufRef.current || sfxNoiseBufRef.current.sampleRate !== ctx.sampleRate) {
          const len = Math.floor(ctx.sampleRate * 0.45);
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
          sfxNoiseBufRef.current = buf;
        }

        const now = ctx.currentTime;
        const spawnNoise = (
          filterType: BiquadFilterType,
          freqStart: number,
          freqEnd: number,
          dur: number,
          peak: number,
          q = 1.0
        ) => {
          if (!sfxNoiseBufRef.current) return;
          const src = ctx.createBufferSource();
          src.buffer = sfxNoiseBufRef.current;
          const filter = ctx.createBiquadFilter();
          filter.type = filterType;
          filter.frequency.setValueAtTime(freqStart, now);
          filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
          filter.Q.setValueAtTime(q, now);
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.0001, now);
          nGain.gain.linearRampToValueAtTime(peak, now + 0.008);
          nGain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
          src.connect(filter);
          filter.connect(nGain);
          nGain.connect(ctx.destination);
          src.start(now);
          src.stop(now + dur + 0.015);
        };

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'jump') {
          spawnNoise('bandpass', 420, 1850, 0.14, 0.09, 1.6);
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(215, now);
          osc.frequency.exponentialRampToValueAtTime(590, now + 0.13);
          gain.gain.setValueAtTime(0.075, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.start(now);
          osc.stop(now + 0.15);
        } else if (type === 'punch') {
          spawnNoise('bandpass', 1500, 620, 0.065, 0.085, 1.2);
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(280, now);
          osc.frequency.exponentialRampToValueAtTime(86, now + 0.07);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.085);
        } else if (type === 'kick') {
          spawnNoise('bandpass', 960, 340, 0.11, 0.1, 1.0);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(205, now);
          osc.frequency.exponentialRampToValueAtTime(62, now + 0.11);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now);
          osc.stop(now + 0.125);
        } else if (type === 'hit') {
          // Layered punch impact: crisp noise smack + low body thump
          spawnNoise('bandpass', 1240, 480, 0.075, 0.17, 0.85);
          const sub = ctx.createOscillator();
          const subGain = ctx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(175, now);
          sub.frequency.exponentialRampToValueAtTime(44, now + 0.1);
          subGain.gain.setValueAtTime(0.16, now);
          subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          sub.connect(subGain);
          subGain.connect(ctx.destination);
          sub.start(now);
          sub.stop(now + 0.115);

          osc.type = 'square';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(50, now + 0.08);
          gain.gain.setValueAtTime(0.085, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.start(now);
          osc.stop(now + 0.095);
        } else if (type === 'heavyHit') {
          // Heavy crunch impact: deep sub slam + wide noise crunch
          spawnNoise('bandpass', 920, 260, 0.15, 0.22, 0.7);
          const sub = ctx.createOscillator();
          const subGain = ctx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(140, now);
          sub.frequency.exponentialRampToValueAtTime(28, now + 0.2);
          subGain.gain.setValueAtTime(0.22, now);
          subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
          sub.connect(subGain);
          subGain.connect(ctx.destination);
          sub.start(now);
          sub.stop(now + 0.22);

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(138, now);
          osc.frequency.exponentialRampToValueAtTime(34, now + 0.17);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.185);
          osc.start(now);
          osc.stop(now + 0.19);
        } else if (type === 'block') {
          const clang = ctx.createOscillator();
          const cGain = ctx.createGain();
          clang.type = 'triangle';
          clang.frequency.setValueAtTime(1040, now);
          clang.frequency.exponentialRampToValueAtTime(520, now + 0.07);
          cGain.gain.setValueAtTime(0.065, now);
          cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
          clang.connect(cGain);
          cGain.connect(ctx.destination);
          clang.start(now);
          clang.stop(now + 0.08);

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(640, now);
          osc.frequency.exponentialRampToValueAtTime(330, now + 0.07);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.085);
        } else if (type === 'special') {
          spawnNoise('bandpass', 600, 2200, 0.17, 0.11, 1.4);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(820, now + 0.16);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.start(now);
          osc.stop(now + 0.185);
        } else if (type === 'super') {
          spawnNoise('bandpass', 500, 2800, 0.28, 0.15, 1.2);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(180, now);
          osc.frequency.exponentialRampToValueAtTime(1080, now + 0.28);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          osc.start(now);
          osc.stop(now + 0.325);
        } else if (type === 'ko') {
          spawnNoise('lowpass', 950, 140, 0.42, 0.22, 0.7);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(165, now);
          osc.frequency.exponentialRampToValueAtTime(26, now + 0.55);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
          osc.start(now);
          osc.stop(now + 0.59);
        } else if (type === 'bell') {
          const chime = ctx.createOscillator();
          const chGain = ctx.createGain();
          chime.type = 'sine';
          chime.frequency.setValueAtTime(1480, now);
          chime.frequency.setValueAtTime(1976, now + 0.09);
          chGain.gain.setValueAtTime(0.045, now);
          chGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          chime.connect(chGain);
          chGain.connect(ctx.destination);
          chime.start(now);
          chime.stop(now + 0.27);

          osc.type = 'sine';
          osc.frequency.setValueAtTime(740, now);
          osc.frequency.setValueAtTime(988, now + 0.09);
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          osc.start(now);
          osc.stop(now + 0.27);
        }
      } catch {
        // ignore audio errors
      }
    },
    []
  );

  // Escalating Pentatonic Arcade Combo Chime on Consecutive Hits
  const playComboChime = useCallback((comboCount: number) => {
    if (!soundEnabledRef.current || comboCount < 2) return;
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
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const baseFreq = scale[Math.min(scale.length - 1, comboCount - 2)];
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(baseFreq, now);
      osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.11);
      osc2.frequency.setValueAtTime(baseFreq * 1.5, now);
      gain.gain.setValueAtTime(0.095, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.18);
      osc2.stop(now + 0.18);
    } catch {
      // ignore audio errors
    }
  }, []);

  // Stop any currently playing Victory / Defeat Song immediately
  const stopVictorySong = useCallback(() => {
    if (victorySongTimerRef.current !== null) {
      window.clearTimeout(victorySongTimerRef.current);
      victorySongTimerRef.current = null;
    }
    for (const node of victorySongNodesRef.current) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // node may already have ended
      }
    }
    victorySongNodesRef.current = [];
    setIsVictorySongPlaying(false);
  }, []);

  // Synthesized Smooth & Simple Rap Instrumental Beat (plays automatically after match ends)
  const playVictorySong = useCallback(
    (isVictory: boolean) => {
      stopVictorySong();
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
          void ctx.resume();
        }

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.24, ctx.currentTime);
        masterGain.connect(ctx.destination);

        const createdNodes: AudioNode[] = [masterGain];
        const t0 = ctx.currentTime + 0.06;

        // Reusable short white-noise buffer for crisp snare/clap & hi-hats
        const noiseLen = Math.floor(ctx.sampleRate * 0.22);
        const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) {
          noiseData[i] = Math.random() * 2 - 1;
        }

        // Warm 808 kick (smooth pitch envelope)
        const scheduleKick = (startSec: number, gainPeak = 0.72) => {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(128, t0 + startSec);
          osc.frequency.exponentialRampToValueAtTime(45, t0 + startSec + 0.13);
          env.gain.setValueAtTime(0.0001, t0 + startSec);
          env.gain.linearRampToValueAtTime(gainPeak, t0 + startSec + 0.008);
          env.gain.exponentialRampToValueAtTime(0.0008, t0 + startSec + 0.34);
          osc.connect(env);
          env.connect(masterGain);
          osc.start(t0 + startSec);
          osc.stop(t0 + startSec + 0.36);
          createdNodes.push(osc, env);
        };

        // Crisp laid-back rap snare/clap
        const scheduleSnare = (startSec: number, gainPeak = 0.28) => {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1750, t0 + startSec);
          bp.Q.setValueAtTime(0.9, t0 + startSec);
          const nEnv = ctx.createGain();
          nEnv.gain.setValueAtTime(0.0001, t0 + startSec);
          nEnv.gain.linearRampToValueAtTime(gainPeak, t0 + startSec + 0.005);
          nEnv.gain.exponentialRampToValueAtTime(0.0008, t0 + startSec + 0.15);
          src.connect(bp);
          bp.connect(nEnv);
          nEnv.connect(masterGain);
          src.start(t0 + startSec);
          src.stop(t0 + startSec + 0.17);

          const body = ctx.createOscillator();
          const bEnv = ctx.createGain();
          body.type = 'triangle';
          body.frequency.setValueAtTime(195, t0 + startSec);
          body.frequency.exponentialRampToValueAtTime(115, t0 + startSec + 0.08);
          bEnv.gain.setValueAtTime(0.0001, t0 + startSec);
          bEnv.gain.linearRampToValueAtTime(gainPeak * 0.55, t0 + startSec + 0.005);
          bEnv.gain.exponentialRampToValueAtTime(0.0008, t0 + startSec + 0.1);
          body.connect(bEnv);
          bEnv.connect(masterGain);
          body.start(t0 + startSec);
          body.stop(t0 + startSec + 0.12);

          createdNodes.push(src, bp, nEnv, body, bEnv);
        };

        // Light silky hi-hat tick
        const scheduleHat = (startSec: number, gainPeak = 0.095, dur = 0.045) => {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(7600, t0 + startSec);
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t0 + startSec);
          env.gain.linearRampToValueAtTime(gainPeak, t0 + startSec + 0.003);
          env.gain.exponentialRampToValueAtTime(0.0008, t0 + startSec + dur);
          src.connect(hp);
          hp.connect(env);
          env.connect(masterGain);
          src.start(t0 + startSec);
          src.stop(t0 + startSec + dur + 0.015);
          createdNodes.push(src, hp, env);
        };

        // Deep smooth 808 sub-bass note
        const schedule808 = (freq: number, startSec: number, durSec: number, vol = 0.42) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 1.04, t0 + startSec);
          osc.frequency.exponentialRampToValueAtTime(freq, t0 + startSec + 0.06);
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(220, t0 + startSec);
          env.gain.setValueAtTime(0.0001, t0 + startSec);
          env.gain.linearRampToValueAtTime(vol, t0 + startSec + 0.025);
          env.gain.setValueAtTime(vol * 0.85, t0 + startSec + Math.max(0.06, durSec * 0.65));
          env.gain.exponentialRampToValueAtTime(0.0008, t0 + startSec + durSec);
          osc.connect(lp);
          lp.connect(env);
          env.connect(masterGain);
          osc.start(t0 + startSec);
          osc.stop(t0 + startSec + durSec + 0.03);
          createdNodes.push(osc, lp, env);
        };

        // Smooth filtered electric piano (Rhodes-style warm chord)
        const scheduleChord = (notes: number[], startSec: number, durSec: number, vol = 0.11) => {
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1150, t0 + startSec);
          lp.frequency.exponentialRampToValueAtTime(680, t0 + startSec + durSec);
          lp.connect(masterGain);
          createdNodes.push(lp);

          for (const freq of notes) {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t0 + startSec);
            env.gain.setValueAtTime(0.0001, t0 + startSec);
            env.gain.linearRampToValueAtTime(vol, t0 + startSec + 0.045);
            env.gain.exponentialRampToValueAtTime(0.0008, t0 + startSec + durSec);
            osc.connect(env);
            env.connect(lp);
            osc.start(t0 + startSec);
            osc.stop(t0 + startSec + durSec + 0.03);
            createdNodes.push(osc, env);
          }
        };

        // Silky chill rap melodic pluck/hook
        const scheduleHookNote = (freq: number, startSec: number, durSec: number, vol = 0.16) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0 + startSec);
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1800, t0 + startSec);
          env.gain.setValueAtTime(0.0001, t0 + startSec);
          env.gain.linearRampToValueAtTime(vol, t0 + startSec + 0.02);
          env.gain.exponentialRampToValueAtTime(0.0008, t0 + startSec + durSec);
          osc.connect(lp);
          lp.connect(env);
          env.connect(masterGain);
          osc.start(t0 + startSec);
          osc.stop(t0 + startSec + durSec + 0.02);
          createdNodes.push(osc, lp, env);
        };

        // 88 BPM laid-back hip-hop groove (1 quarter beat ≈ 0.6818s)
        const beat = 60 / 88;

        if (isVictory) {
          // Bright synthesized Victory Fanfare brass arpeggio intro before the chill rap pocket
          const fanfareNotes: Array<[number, number, number]> = [
            [440.0, 0.0, 0.16],   // A4
            [523.25, 0.14, 0.16], // C5
            [659.25, 0.28, 0.18], // E5
            [880.0, 0.44, 0.62],  // A5 triumph hold
          ];
          for (const [fFreq, fSec, fDur] of fanfareNotes) {
            const fOsc = ctx.createOscillator();
            const fHarm = ctx.createOscillator();
            const fFilter = ctx.createBiquadFilter();
            const fEnv = ctx.createGain();
            fOsc.type = 'triangle';
            fHarm.type = 'sine';
            fOsc.frequency.setValueAtTime(fFreq, t0 + fSec);
            fHarm.frequency.setValueAtTime(fFreq * 2, t0 + fSec);
            fFilter.type = 'lowpass';
            fFilter.frequency.setValueAtTime(2800, t0 + fSec);
            fEnv.gain.setValueAtTime(0.0001, t0 + fSec);
            fEnv.gain.linearRampToValueAtTime(0.22, t0 + fSec + 0.015);
            fEnv.gain.exponentialRampToValueAtTime(0.0008, t0 + fSec + fDur);
            fOsc.connect(fFilter);
            fHarm.connect(fFilter);
            fFilter.connect(fEnv);
            fEnv.connect(masterGain);
            fOsc.start(t0 + fSec);
            fHarm.start(t0 + fSec);
            fOsc.stop(t0 + fSec + fDur + 0.02);
            fHarm.stop(t0 + fSec + fDur + 0.02);
            createdNodes.push(fOsc, fHarm, fFilter, fEnv);
          }

          // 4-bar Smooth & Simple Chill Rap Victory Loop (16 beats ≈ 10.9s)
          const totalBars = 4;

          // Warm chord progression: Am9 -> Fmaj7 -> Dm9 -> Em7
          const chordBars: Array<[number[], number]> = [
            [[220.0, 261.63, 329.63, 392.0], 0],   // Am7
            [[174.61, 220.0, 261.63, 329.63], 4],  // Fmaj7
            [[146.83, 220.0, 261.63, 329.63], 8],  // Dm9
            [[164.81, 246.94, 293.66, 392.0], 12], // Em7
          ];
          for (const [notes, startBeat] of chordBars) {
            scheduleChord(notes, startBeat * beat, 3.85 * beat, 0.095);
          }

          // Deep 808 sub-bass groove
          const subNotes: Array<[number, number, number]> = [
            [55.0, 0, 2.4],     // A1
            [55.0, 2.75, 1.1],  // A1 bounce
            [43.65, 4, 2.4],    // F1
            [43.65, 6.75, 1.1], // F1 bounce
            [73.42, 8, 2.4],    // D2
            [65.41, 10.75, 1.1],// C2 walk
            [82.41, 12, 2.4],   // E2
            [55.0, 14.75, 1.2], // A1 resolve
          ];
          for (const [freq, startBeat, durBeats] of subNotes) {
            schedule808(freq, startBeat * beat, durBeats * beat, 0.42);
          }

          // Clean boom-bap / smooth rap drum pocket per bar
          for (let bar = 0; bar < totalBars; bar++) {
            const b = bar * 4;
            // Kicks
            scheduleKick(b * beat, 0.7);
            scheduleKick((b + 2.5) * beat, 0.56);
            scheduleKick((b + 2.75) * beat, 0.64);
            // Snare on 2 and 4
            scheduleSnare((b + 1) * beat, 0.26);
            scheduleSnare((b + 3) * beat, 0.28);
            // Smooth 8th-note hi-hats with light swing feel
            for (let h = 0; h < 8; h++) {
              const offset = h * 0.5 + (h % 2 === 1 ? 0.03 : 0);
              const accent = h % 2 === 0 ? 0.095 : 0.06;
              scheduleHat((b + offset) * beat, accent, 0.045);
            }
            // Subtle smooth hi-hat roll at the end of bar 2 & 4
            if (bar === 1 || bar === 3) {
              scheduleHat((b + 3.625) * beat, 0.07, 0.032);
              scheduleHat((b + 3.75) * beat, 0.085, 0.032);
              scheduleHat((b + 3.875) * beat, 0.075, 0.032);
            }
          }

          // Simple, silky A-minor pentatonic chill rap hook
          const rapHook: Array<[number, number, number]> = [
            // Bar 1
            [440.0, 0.5, 0.75],   // A4
            [523.25, 1.5, 0.9],   // C5
            [659.25, 2.5, 1.25],  // E5
            // Bar 2
            [587.33, 4.5, 0.85],  // D5
            [523.25, 5.5, 0.85],  // C5
            [440.0, 6.5, 1.25],   // A4
            // Bar 3
            [523.25, 8.5, 0.75],  // C5
            [587.33, 9.5, 0.9],   // D5
            [659.25, 10.5, 0.7],  // E5
            [783.99, 11.25, 0.75],// G5
            // Bar 4 smooth resolve
            [659.25, 12.5, 1.0],  // E5
            [523.25, 13.75, 0.75],// C5
            [440.0, 14.5, 1.6],   // A4 resolve
          ];
          for (const [freq, startBeat, durBeats] of rapHook) {
            scheduleHookNote(freq, startBeat * beat, durBeats * beat, 0.16);
          }

          // Soft final chill chord tail
          scheduleChord([220.0, 261.63, 329.63, 440.0], 16 * beat, 1.8 * beat, 0.085);
          scheduleKick(16 * beat, 0.58);
          schedule808(55.0, 16 * beat, 1.6 * beat, 0.34);

          victorySongNodesRef.current = createdNodes;
          setIsVictorySongPlaying(true);
          victorySongTimerRef.current = window.setTimeout(() => {
            setIsVictorySongPlaying(false);
            victorySongNodesRef.current = [];
            victorySongTimerRef.current = null;
          }, Math.round(18.2 * beat * 1000));
        } else {
          // 2-bar Mellow Chill Rap Outro on Defeat
          scheduleChord([220.0, 261.63, 329.63, 392.0], 0, 3.8 * beat, 0.085);
          scheduleChord([174.61, 220.0, 261.63, 329.63], 4 * beat, 3.8 * beat, 0.08);
          schedule808(55.0, 0, 3.6 * beat, 0.34);
          schedule808(43.65, 4 * beat, 3.6 * beat, 0.3);
          scheduleKick(0, 0.55);
          scheduleSnare(1 * beat, 0.2);
          scheduleKick(2.5 * beat, 0.45);
          scheduleSnare(3 * beat, 0.2);
          scheduleKick(4 * beat, 0.5);
          scheduleSnare(5 * beat, 0.18);
          scheduleHookNote(523.25, 0.5 * beat, 1.1 * beat, 0.13);
          scheduleHookNote(440.0, 2.0 * beat, 1.4 * beat, 0.13);
          scheduleHookNote(392.0, 4.5 * beat, 1.2 * beat, 0.12);
          scheduleHookNote(329.63, 6.0 * beat, 1.8 * beat, 0.12);

          victorySongNodesRef.current = createdNodes;
          setIsVictorySongPlaying(true);
          victorySongTimerRef.current = window.setTimeout(() => {
            setIsVictorySongPlaying(false);
            victorySongNodesRef.current = [];
            victorySongTimerRef.current = null;
          }, Math.round(8.2 * beat * 1000));
        }
      } catch {
        setIsVictorySongPlaying(false);
      }
    },
    [stopVictorySong]
  );

  // Automatically play the Victory Song when Match Over triggers (and stop cleanly when leaving or muting)
  useEffect(() => {
    if (matchState === 'MATCH_OVER' && hud.matchWinner) {
      if (soundEnabled) {
        const isP2WinIn2P = mode === '2p' && hud.matchWinner === 'P2';
        const playerWon = hud.matchWinner === 'P1' || isP2WinIn2P;
        playVictorySong(playerWon);
      } else {
        stopVictorySong();
      }
    } else {
      stopVictorySong();
    }
  }, [matchState, hud.matchWinner, mode, soundEnabled, playVictorySong, stopVictorySong]);

  // Cleanup victory song on component unmount
  useEffect(() => {
    return () => {
      stopVictorySong();
    };
  }, [stopVictorySong]);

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
    (roundNum: number, keepEnergy = false, p1IdxOverride?: number, p2IdxOverride?: number) => {
      const prevP1Energy = keepEnergy ? Math.min(MAX_ENERGY, p1Ref.current.energy + 15) : 30;
      const prevP2Energy = keepEnergy ? Math.min(MAX_ENERGY, p2Ref.current.energy + 15) : 30;
      const resolvedP1 = FIGHTERS[p1IdxOverride ?? p1Choice] || FIGHTERS[0];
      const resolvedP2 = FIGHTERS[p2IdxOverride ?? p2Choice] || FIGHTERS[2];

      p1Ref.current = createFighter(resolvedP1, 185, 1);
      p2Ref.current = createFighter(resolvedP2, STAGE_W - 185, -1);
      p1Ref.current.energy = prevP1Energy;
      p2Ref.current.energy = prevP2Energy;

      projectilesRef.current = [];
      sparksRef.current = [];
      calloutsRef.current = [];
      comboWavesRef.current = [];
      stopVictorySong();
      timerRef.current = 99;
      roundRef.current = roundNum;
      hitStopRef.current = 0;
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
    [p1Choice, p2Choice, playSfx, stopVictorySong, syncHud]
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
        try {
          await orientation.lock('landscape');
          return true;
        } catch {
          await orientation.lock('landscape-primary');
          return true;
        }
      }
      const legacyScreen = screen as unknown as {
        lockOrientation?: (o: string | string[]) => boolean;
        mozLockOrientation?: (o: string | string[]) => boolean;
        msLockOrientation?: (o: string | string[]) => boolean;
      };
      const legacyLock =
        legacyScreen.lockOrientation ||
        legacyScreen.mozLockOrientation ||
        legacyScreen.msLockOrientation;
      if (typeof legacyLock === 'function') {
        const locked = legacyLock.call(screen, 'landscape');
        if (locked) return true;
      }
    } catch {
      // iOS Safari, iPadOS, or locked Android orientation falls back seamlessly to CSS auto-landscape
    }
    return false;
  }, []);

  const enterFullscreen = useCallback(
    async (autoRotateMobile = true) => {
      setIsFullscreen(true);
      setPreferPortraitMode(false);

      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      const el = cabinetRef.current as
        | (HTMLDivElement & {
            webkitRequestFullscreen?: () => Promise<void> | void;
          })
        | null;

      // Request fullscreen on documentElement so :not(:root):fullscreen UA !important rules never block CSS auto-landscape rotation
      const target = docEl || el;
      if (target) {
        try {
          if (typeof target.requestFullscreen === 'function') {
            try {
              await target.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
            } catch {
              await target.requestFullscreen();
            }
            nativeFsEnteredRef.current = true;
          } else if (typeof target.webkitRequestFullscreen === 'function') {
            await target.webkitRequestFullscreen();
            nativeFsEnteredRef.current = true;
          }
        } catch {
          // Fallback to full-viewport CSS fullscreen overlay cleanly
          nativeFsEnteredRef.current = false;
        }
      }

      if (autoRotateMobile && (isPhoneViewport || isMobileOrTablet || detectMobileOrTablet())) {
        await attemptLandscapeLock();
      }
    },
    [attemptLandscapeLock, isPhoneViewport, isMobileOrTablet]
  );

  const exitFullscreen = useCallback(async () => {
    clearTouchInputs();
    setTouchCursors([]);
    setIsFullscreen(false);
    setPreferPortraitMode(false);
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

  const cleanupPeerConnection = useCallback(() => {
    if (dcRef.current) {
      try {
        dcRef.current.onopen = null;
        dcRef.current.onmessage = null;
        dcRef.current.onclose = null;
        dcRef.current.onerror = null;
        dcRef.current.close();
      } catch {
        // ignore
      }
      dcRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.ondatachannel = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }
    signalingKeyRef.current = '';
    appliedRemoteAnswerKeyRef.current = '';
    setP2pStatus('idle');
    setPingMs(null);
  }, []);

  const pushChatToast = useCallback(
    (sender: string, text: string, nonce: number, kind: 'chat' | 'reaction' | 'rematch' = 'chat') => {
      setChatToast({ sender, text, kind, nonce });
      if (chatToastTimerRef.current !== null) {
        window.clearTimeout(chatToastTimerRef.current);
      }
      chatToastTimerRef.current = window.setTimeout(() => {
        setChatToast((prev) => (prev && prev.nonce === nonce ? null : prev));
        chatToastTimerRef.current = null;
      }, 3600);
    },
    []
  );

  const sendQuickChatOrReaction = useCallback(
    async (rawText: string, kind: 'chat' | 'reaction' = 'chat') => {
      const clean = rawText.trim().slice(0, 48);
      if (!clean) return;
      const nonce = Date.now();
      const room = duelRoomRef.current;
      const role = onlineRoleRef.current;

      if (versusSubModeRef.current === 'online' && room && role) {
        const sender =
          role === 'host' ? room.hostName || 'Player 1' : room.guestName || 'Player 2';
        setQuickChatInput('');
        setShowStageQuickChat(false);
        pushChatToast('You', clean, nonce, kind);

        const dc = dcRef.current;
        if (dc && dc.readyState === 'open') {
          try {
            const pkt: DuelControlPacket = {
              type: 'chat',
              kind,
              sender,
              text: clean,
              nonce,
            };
            dc.send(JSON.stringify(pkt));
          } catch {
            // fallback sync below covers delivery
          }
        }
        const uid = authUserRef.current?.uid || auth.currentUser?.uid;
        if (uid) {
          await writeQuickChatFallback(room.roomCode, uid, sender, kind, clean, nonce).catch(
            () => {}
          );
        }
        return;
      }

      // Same-Device 2P Versus local hype reactions & callouts
      setShowStageQuickChat(false);
      pushChatToast('2P Versus', clean, nonce, kind);
    },
    [pushChatToast]
  );

  const handleGuestRequestRematch = useCallback(async () => {
    const room = duelRoomRef.current;
    if (!room || onlineRoleRef.current !== 'guest') return;
    const nonce = Date.now();
    const sender = room.guestName || 'Player 2';
    setGuestRematchSent(true);
    pushChatToast('You', 'Rematch request sent!', nonce, 'rematch');

    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      try {
        const pkt: DuelControlPacket = {
          type: 'rematch',
          sender,
          nonce,
        };
        dc.send(JSON.stringify(pkt));
      } catch {
        // fallback delivery handles notification
      }
    }
    const uid = authUserRef.current?.uid || auth.currentUser?.uid;
    if (uid) {
      await writeQuickChatFallback(
        room.roomCode,
        uid,
        sender,
        'rematch',
        'Wants an instant rematch!',
        nonce
      ).catch(() => {});
    }
  }, [pushChatToast]);

  const ensureSignedInForRoom = useCallback(async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    try {
      const cred = await signInWithGoogle();
      authUserRef.current = cred.user;
      return cred.user;
    } catch {
      setRoomError('Sign in with Google to host or join an online 2P room.');
      return null;
    }
  }, []);

  const handleCreateDuelRoom = useCallback(async () => {
    if (roomBusy) return;
    setRoomError('');
    setRoomNotice('');
    setRoomBusy(true);
    try {
      const user = await ensureSignedInForRoom();
      if (!user) return;
      const prevRoom = duelRoomRef.current;
      const prevRole = onlineRoleRef.current;
      if (prevRoom && prevRole) {
        await leaveOrCloseDuelRoom(prevRoom.roomCode, prevRole);
      }
      cleanupPeerConnection();
      remoteGuestInputRef.current = {
        left: false,
        right: false,
        jump: false,
        crouch: false,
        guard: false,
        attackKind: '',
        attackSeq: 0,
        seq: 0,
      };
      lastConsumedGuestAttackSeqRef.current = 0;
      hostStateSeqRef.current = 0;
      lastHandledMatchNonceRef.current = 0;

      const currentArena = ARENAS.find((a) => a.id === arenaChoice) || ARENAS[0];
      const room = await createDuelRoom({
        user,
        hostFighter: FIGHTERS[p1Choice].name,
        guestFighter: FIGHTERS[p2Choice].name,
        arena: currentArena.name,
      });

      setMode('2p');
      setVersusSubMode('online');
      setOnlineRole('host');
      onlineRoleRef.current = 'host';
      setDuelRoom(room);
      duelRoomRef.current = room;
      setRoomNotice(`Room ${room.roomCode} ready! Share this code or link with your friend.`);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not create room.');
    } finally {
      setRoomBusy(false);
    }
  }, [arenaChoice, cleanupPeerConnection, ensureSignedInForRoom, p1Choice, p2Choice, roomBusy]);

  const handleJoinDuelRoom = useCallback(
    async (explicitCode?: string) => {
      if (roomBusy) return;
      const cleanCode = normalizeRoomCode(explicitCode ?? joinCodeInput);
      if (cleanCode.length !== 6) {
        setRoomError('Enter the 6-character room code from your friend.');
        return;
      }
      setRoomError('');
      setRoomNotice('');
      setRoomBusy(true);
      try {
        const user = await ensureSignedInForRoom();
        if (!user) return;
        const prevRoom = duelRoomRef.current;
        const prevRole = onlineRoleRef.current;
        if (prevRoom && prevRole) {
          await leaveOrCloseDuelRoom(prevRoom.roomCode, prevRole);
        }
        cleanupPeerConnection();
        remoteHostStateRef.current = null;
        lastAppliedHostSeqRef.current = 0;
        lastPlayedGuestSfxSeqRef.current = 0;
        localGuestAttackSeqRef.current = 0;
        localGuestAttackKindRef.current = '';
        localGuestSeqRef.current = 0;

        const room = await joinDuelRoom({
          roomCode: cleanCode,
          user,
          guestFighter: FIGHTERS[p2Choice].name,
        });

        lastHandledMatchNonceRef.current = room.matchNonce;
        const arenaMatch = ARENAS.find((a) => a.name === room.arena);
        if (arenaMatch) setArenaChoice(arenaMatch.id);
        const hostIdx = FIGHTERS.findIndex((f) => f.name === room.hostFighter);
        if (hostIdx >= 0) setP1Choice(hostIdx);
        const guestIdx = FIGHTERS.findIndex((f) => f.name === room.guestFighter);
        if (guestIdx >= 0) setP2Choice(guestIdx);

        setMode('2p');
        setVersusSubMode('online');
        setJoinCodeInput(cleanCode);
        setOnlineRole('guest');
        onlineRoleRef.current = 'guest';
        setDuelRoom(room);
        duelRoomRef.current = room;
        setRoomNotice(
          room.status === 'playing'
            ? 'Connected! Syncing live match...'
            : `Joined ${room.hostName}'s room! Pick your fighter — Host starts the fight.`
        );
      } catch (err) {
        setRoomError(err instanceof Error ? err.message : 'Could not join room.');
      } finally {
        setRoomBusy(false);
      }
    },
    [cleanupPeerConnection, ensureSignedInForRoom, joinCodeInput, p2Choice, roomBusy]
  );

  const handleLeaveDuelRoom = useCallback(async () => {
    const active = duelRoomRef.current;
    const role = onlineRoleRef.current;
    cleanupPeerConnection();
    setDuelRoom(null);
    duelRoomRef.current = null;
    setOnlineRole(null);
    onlineRoleRef.current = null;
    setRoomError('');
    setRoomNotice('');
    setRematchRequestedFromGuest(false);
    setGuestRematchSent(false);
    setChatToast(null);
    setShowStageQuickChat(false);
    remoteHostStateRef.current = null;
    if (matchStateRef.current !== 'TITLE_MENU') {
      matchStateRef.current = 'TITLE_MENU';
      setMatchState('TITLE_MENU');
      stopVictorySong();
    }
    if (active && role) {
      await leaveOrCloseDuelRoom(active.roomCode, role);
    }
  }, [cleanupPeerConnection, stopVictorySong]);

  const copyTextWithFallback = useCallback(async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to textarea copy fallback
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }, []);

  const handleCopyRoomCode = useCallback(async () => {
    const code = duelRoomRef.current?.roomCode;
    if (!code) return;
    const copied = await copyTextWithFallback(code);
    if (copied) {
      setCodeCopied('code');
      window.setTimeout(() => setCodeCopied((c) => (c === 'code' ? null : c)), 2000);
    } else {
      setRoomNotice(`Share code: ${code}`);
    }
  }, [copyTextWithFallback]);

  const handleCopyInviteLink = useCallback(async () => {
    const code = duelRoomRef.current?.roomCode;
    if (!code) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${code}`;
    const copied = await copyTextWithFallback(url);
    if (copied) {
      setCodeCopied('link');
      window.setTimeout(() => setCodeCopied((c) => (c === 'link' ? null : c)), 2000);
    } else {
      setRoomNotice(`Share code: ${code}`);
    }
  }, [copyTextWithFallback]);

  // Subscribe to active DuelRoom document + orchestrate WebRTC signaling & match launches
  const duelRoomCode = duelRoom?.roomCode || '';
  useEffect(() => {
    if (!duelRoomCode) return;

    const unsubscribe = subscribeDuelRoom(
      duelRoomCode,
      (room) => {
        if (!room || room.status === 'finished') {
          const role = onlineRoleRef.current;
          cleanupPeerConnection();
          setDuelRoom(null);
          duelRoomRef.current = null;
          setOnlineRole(null);
          onlineRoleRef.current = null;
          remoteHostStateRef.current = null;
          if (matchStateRef.current !== 'TITLE_MENU') {
            matchStateRef.current = 'TITLE_MENU';
            setMatchState('TITLE_MENU');
            stopVictorySong();
          }
          if (role === 'guest') {
            setRoomNotice('Host closed the room.');
          }
          return;
        }

        setDuelRoom(room);
        duelRoomRef.current = room;

        // Keep Stage & Fighter Roster synced cleanly
        const matchedArena = ARENAS.find((a) => a.name === room.arena);
        if (matchedArena && matchedArena.id !== arenaRef.current) {
          setArenaChoice(matchedArena.id);
        }
        const hostIdx = FIGHTERS.findIndex((f) => f.name === room.hostFighter);
        if (hostIdx >= 0) {
          setP1Choice((prev) => (prev === hostIdx ? prev : hostIdx));
        }
        const guestIdx = FIGHTERS.findIndex((f) => f.name === room.guestFighter);
        if (guestIdx >= 0) {
          setP2Choice((prev) => (prev === guestIdx ? prev : guestIdx));
        }

        const role = onlineRoleRef.current;

        if (role === 'host') {
          if (!room.guestUid) {
            if (signalingKeyRef.current) {
              cleanupPeerConnection();
              remoteGuestInputRef.current = {
                left: false,
                right: false,
                jump: false,
                crouch: false,
                guard: false,
                attackKind: '',
                attackSeq: 0,
                seq: 0,
              };
              lastConsumedGuestAttackSeqRef.current = 0;
            }
            if (matchStateRef.current !== 'TITLE_MENU' && matchStateRef.current !== 'MATCH_OVER') {
              matchStateRef.current = 'TITLE_MENU';
              setMatchState('TITLE_MENU');
              stopVictorySong();
              setRoomNotice('Friend left the room. Share the code to invite someone else.');
            }
            return;
          }

          // Friend joined -> start WebRTC Offer if not already started for this guest
          const key = `host:${room.roomCode}:${room.guestUid}`;
          if (signalingKeyRef.current !== key) {
            cleanupPeerConnection();
            signalingKeyRef.current = key;
            setP2pStatus('signaling');
            setRoomError('');
            setRoomNotice(`${room.guestName || 'Friend'} joined! Tap Start Fight whenever ready.`);

            try {
              const pc = new RTCPeerConnection(ICE_SERVERS);
              pcRef.current = pc;
              const dc = pc.createDataChannel('street-clash-2p', {
                ordered: false,
                maxRetransmits: 0,
              });
              dcRef.current = dc;
              dc.onopen = () => {
                setP2pStatus('p2p');
              };
              dc.onclose = () => {
                setP2pStatus((prev) => (prev === 'p2p' ? 'cloud' : prev));
              };
              dc.onmessage = (ev) => {
                try {
                  const raw = JSON.parse(String(ev.data)) as Partial<DuelControlPacket> &
                    Partial<GuestInputPacket>;
                  if (raw && typeof raw.type === 'string') {
                    if (raw.type === 'ping' && typeof raw.ts === 'number') {
                      if (dc.readyState === 'open') {
                        const pong: DuelControlPacket = { type: 'pong', ts: raw.ts };
                        dc.send(JSON.stringify(pong));
                      }
                      return;
                    }
                    if (raw.type === 'pong' && typeof raw.ts === 'number') {
                      setPingMs(Math.max(1, Math.round(performance.now() - raw.ts)));
                      return;
                    }
                    if (raw.type === 'chat' && typeof raw.text === 'string') {
                      const n = typeof raw.nonce === 'number' ? raw.nonce : Date.now();
                      if (n > lastQuickChatNonceRef.current) {
                        lastQuickChatNonceRef.current = n;
                        pushChatToast(
                          String(raw.sender || 'Friend'),
                          raw.text,
                          n,
                          raw.kind === 'reaction' ? 'reaction' : 'chat'
                        );
                      }
                      return;
                    }
                    if (raw.type === 'rematch') {
                      const n = typeof raw.nonce === 'number' ? raw.nonce : Date.now();
                      if (n > lastQuickChatNonceRef.current) {
                        lastQuickChatNonceRef.current = n;
                        setRematchRequestedFromGuest(true);
                        pushChatToast(
                          String(raw.sender || 'Friend'),
                          'Wants an instant rematch!',
                          n,
                          'rematch'
                        );
                      }
                      return;
                    }
                  }
                  const pkt = raw as GuestInputPacket;
                  if (pkt && typeof pkt.seq === 'number' && pkt.seq >= remoteGuestInputRef.current.seq) {
                    remoteGuestInputRef.current = pkt;
                  }
                } catch {
                  // ignore malformed UDP packet
                }
              };

              void (async () => {
                try {
                  const offer = await pc.createOffer();
                  await pc.setLocalDescription(offer);
                  const sdp = await waitForIceGathering(pc, 1200);
                  if (pcRef.current === pc && sdp) {
                    await updateHostDuelRoom(room.roomCode, { offerSdp: sdp });
                  }
                } catch {
                  // Cloud fallback engages automatically if WebRTC offer fails
                }
              })();
            } catch {
              setP2pStatus('cloud');
            }
          }

          // Apply incoming WebRTC Answer SDP from Guest
          if (room.answerSdp && pcRef.current) {
            const ansKey = `${room.guestUid}:${room.answerSdp.slice(0, 64)}`;
            if (appliedRemoteAnswerKeyRef.current !== ansKey) {
              appliedRemoteAnswerKeyRef.current = ansKey;
              void pcRef.current
                .setRemoteDescription({ type: 'answer', sdp: room.answerSdp })
                .catch(() => {
                  // fallback handles transport
                });
            }
          }
        } else if (role === 'guest') {
          // Guest creates WebRTC Answer when Host Offer arrives
          if (room.offerSdp && !room.answerSdp) {
            const key = `guest:${room.roomCode}:${room.offerSdp.slice(0, 48)}`;
            if (signalingKeyRef.current !== key) {
              cleanupPeerConnection();
              signalingKeyRef.current = key;
              setP2pStatus('signaling');

              try {
                const pc = new RTCPeerConnection(ICE_SERVERS);
                pcRef.current = pc;
                pc.ondatachannel = (ev) => {
                  const dc = ev.channel;
                  dcRef.current = dc;
                  dc.onopen = () => {
                    setP2pStatus('p2p');
                  };
                  dc.onclose = () => {
                    setP2pStatus((prev) => (prev === 'p2p' ? 'cloud' : prev));
                  };
                  dc.onmessage = (msg) => {
                    try {
                      const raw = JSON.parse(String(msg.data)) as Partial<DuelControlPacket> &
                        Partial<HostStatePacket>;
                      if (raw && typeof raw.type === 'string') {
                        if (raw.type === 'ping' && typeof raw.ts === 'number') {
                          if (dc.readyState === 'open') {
                            const pong: DuelControlPacket = { type: 'pong', ts: raw.ts };
                            dc.send(JSON.stringify(pong));
                          }
                          return;
                        }
                        if (raw.type === 'pong' && typeof raw.ts === 'number') {
                          setPingMs(Math.max(1, Math.round(performance.now() - raw.ts)));
                          return;
                        }
                        if (raw.type === 'chat' && typeof raw.text === 'string') {
                          const n = typeof raw.nonce === 'number' ? raw.nonce : Date.now();
                          if (n > lastQuickChatNonceRef.current) {
                            lastQuickChatNonceRef.current = n;
                            pushChatToast(
                              String(raw.sender || 'Host'),
                              raw.text,
                              n,
                              raw.kind === 'reaction' ? 'reaction' : 'chat'
                            );
                          }
                          return;
                        }
                      }
                      const pkt = raw as HostStatePacket;
                      if (pkt && typeof pkt.seq === 'number' && pkt.seq > lastAppliedHostSeqRef.current) {
                        remoteHostStateRef.current = pkt;
                      }
                    } catch {
                      // ignore malformed packet
                    }
                  };
                };

                void (async () => {
                  try {
                    await pc.setRemoteDescription({ type: 'offer', sdp: room.offerSdp });
                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    const sdp = await waitForIceGathering(pc, 1200);
                    if (pcRef.current === pc && sdp) {
                      await updateGuestDuelRoom(room.roomCode, { answerSdp: sdp });
                    }
                  } catch {
                    setP2pStatus('cloud');
                  }
                })();
              } catch {
                setP2pStatus('cloud');
              }
            }
          }

          // Launch Guest screen automatically when Host starts or restarts the match
          if (room.status === 'playing' && room.matchNonce > lastHandledMatchNonceRef.current) {
            lastHandledMatchNonceRef.current = room.matchNonce;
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
            setShowControlsModal(false);
            setShowLeaderboardModal(false);
            setListeningTarget(null);
            setRematchRequestedFromGuest(false);
            setGuestRematchSent(false);
            setShowStageQuickChat(false);
            stopVictorySong();

            const f1 = FIGHTERS.find((f) => f.name === room.hostFighter) || FIGHTERS[0];
            const f2 = FIGHTERS.find((f) => f.name === room.guestFighter) || FIGHTERS[2];
            p1Ref.current = createFighter(f1, 185, 1);
            p2Ref.current = createFighter(f2, STAGE_W - 185, -1);
            p1Ref.current.energy = 30;
            p2Ref.current.energy = 30;
            projectilesRef.current = [];
            sparksRef.current = [];
            calloutsRef.current = [];
            comboWavesRef.current = [];
            remoteHostStateRef.current = null;
            lastAppliedHostSeqRef.current = 0;
            lastPlayedGuestSfxSeqRef.current = 0;
            localGuestAttackSeqRef.current = 0;
            localGuestAttackKindRef.current = '';
            timerRef.current = 99;
            roundRef.current = 1;
            matchStateRef.current = 'ROUND_INTRO';
            setMatchState('ROUND_INTRO');
            void enterFullscreen(true);
            playSfx('bell');
            syncHud({
              bannerText: 'ROUND 1',
              bannerSub: 'ONLINE VERSUS',
              matchWinner: '',
            });
          }
        }
      },
      (err) => {
        setRoomError(err.message);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [duelRoomCode, cleanupPeerConnection, enterFullscreen, playSfx, pushChatToast, stopVictorySong, syncHud]);

  // Propagate local lobby Arena / Fighter selection changes to Firestore room
  useEffect(() => {
    const room = duelRoomRef.current;
    const role = onlineRoleRef.current;
    if (!room || !role || room.status === 'playing' || room.status === 'finished') return;

    if (role === 'host') {
      const hostFighterName = FIGHTERS[p1Choice].name;
      const arenaName = (ARENAS.find((a) => a.id === arenaChoice) || ARENAS[0]).name;
      if (room.hostFighter !== hostFighterName || room.arena !== arenaName) {
        void updateHostDuelRoom(room.roomCode, {
          hostFighter: hostFighterName,
          arena: arenaName,
        }).catch(() => {});
      }
    } else if (role === 'guest') {
      const guestFighterName = FIGHTERS[p2Choice].name;
      if (room.guestFighter !== guestFighterName) {
        void updateGuestDuelRoom(room.roomCode, {
          guestFighter: guestFighterName,
        }).catch(() => {});
      }
    }
  }, [arenaChoice, p1Choice, p2Choice]);

  // Automatic Cloud Fallback when P2P DataChannel doesn't open within 2.5s
  const duelGuestUid = duelRoom?.guestUid || '';
  const duelStatus = duelRoom?.status || '';
  useEffect(() => {
    if (!duelRoomCode || !duelGuestUid || (duelStatus !== 'ready' && duelStatus !== 'playing')) {
      return;
    }
    if (p2pStatus === 'p2p') return;

    const timer = window.setTimeout(() => {
      setP2pStatus((prev) => (prev === 'p2p' ? 'p2p' : 'cloud'));
    }, 2400);

    let unsubFallback: (() => void) | undefined;
    if (p2pStatus === 'cloud') {
      if (onlineRole === 'host') {
        unsubFallback = subscribeGuestInputFallback(duelRoomCode, (pkt) => {
          if (pkt.seq >= remoteGuestInputRef.current.seq) {
            remoteGuestInputRef.current = pkt;
          }
        });
      } else if (onlineRole === 'guest') {
        unsubFallback = subscribeHostStateFallback(duelRoomCode, (pkt) => {
          if (pkt.seq > lastAppliedHostSeqRef.current) {
            remoteHostStateRef.current = pkt;
          }
        });
      }
    }

    return () => {
      window.clearTimeout(timer);
      if (unsubFallback) unsubFallback();
    };
  }, [duelRoomCode, duelGuestUid, duelStatus, onlineRole, p2pStatus]);

  // Measure live WebRTC P2P round-trip latency every 1.5s
  useEffect(() => {
    if (!duelRoomCode || p2pStatus !== 'p2p') {
      setPingMs(null);
      return;
    }
    const sendPing = () => {
      const dc = dcRef.current;
      if (dc && dc.readyState === 'open') {
        try {
          const pkt: DuelControlPacket = { type: 'ping', ts: performance.now() };
          dc.send(JSON.stringify(pkt));
        } catch {
          // ignore
        }
      }
    };
    sendPing();
    const id = window.setInterval(sendPing, 1500);
    return () => window.clearInterval(id);
  }, [duelRoomCode, p2pStatus]);

  // Subscribe to Firestore Quick Chat & Rematch signaling fallback
  useEffect(() => {
    if (!duelRoomCode || !duelGuestUid) return;
    const unsubChat = subscribeQuickChatFallback(duelRoomCode, (pkt) => {
      if (pkt.senderUid && pkt.senderUid === authUserRef.current?.uid) return;
      if (pkt.nonce <= lastQuickChatNonceRef.current) return;
      lastQuickChatNonceRef.current = pkt.nonce;
      if (pkt.kind === 'rematch' && onlineRoleRef.current === 'host') {
        setRematchRequestedFromGuest(true);
        pushChatToast(
          pkt.senderName,
          pkt.text || 'Wants an instant rematch!',
          pkt.nonce,
          'rematch'
        );
      } else {
        pushChatToast(
          pkt.senderName,
          pkt.text,
          pkt.nonce,
          pkt.kind === 'reaction' ? 'reaction' : 'chat'
        );
      }
    });
    return () => {
      unsubChat();
    };
  }, [duelRoomCode, duelGuestUid, pushChatToast]);

  // Cleanup active room gracefully on unmount
  useEffect(() => {
    return () => {
      cleanupPeerConnection();
      if (chatToastTimerRef.current !== null) {
        window.clearTimeout(chatToastTimerRef.current);
      }
    };
  }, [cleanupPeerConnection]);

  const launchMatch = useCallback(
    (p1IdxOverride?: number, p2IdxOverride?: number) => {
      if (modeRef.current === '2p' && versusSubModeRef.current === 'online') {
        const activeRoom = duelRoomRef.current;
        const role = onlineRoleRef.current;
        if (!activeRoom || !role) {
          setRoomError('Create a room code or enter your friend’s code to play Online 2P.');
          document.getElementById('sf-online-room-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if (role === 'guest') {
          setRoomNotice(`Connected to ${activeRoom.hostName} — waiting for Host to start the fight!`);
          document.getElementById('sf-online-room-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if (!activeRoom.guestUid) {
          setRoomError(`Waiting for your friend to enter code ${activeRoom.roomCode}.`);
          document.getElementById('sf-online-room-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        const nextNonce = (activeRoom.matchNonce || 0) + 1;
        lastHandledMatchNonceRef.current = nextNonce;
        lastFallbackMatchOverSentRef.current = false;
        hostStateSeqRef.current = 0;
        void updateHostDuelRoom(activeRoom.roomCode, {
          status: 'playing',
          matchNonce: nextNonce,
          hostFighter: FIGHTERS[p1IdxOverride ?? p1Choice].name,
          arena: (ARENAS.find((a) => a.id === arenaRef.current) || ARENAS[0]).name,
        }).catch(() => {});
      }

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
      setRematchRequestedFromGuest(false);
      setGuestRematchSent(false);
      setShowStageQuickChat(false);
      void enterFullscreen(true);
      startRound(1, false, p1IdxOverride, p2IdxOverride);
    },
    [enterFullscreen, p1Choice, startRound]
  );

  const startMatch = useCallback(() => {
    launchMatch();
  }, [launchMatch]);

  const swapSidesAndRematch = useCallback(() => {
    const nextP1 = p2Choice;
    const nextP2 = p1Choice;
    setP1Choice(nextP1);
    setP2Choice(nextP2);
    launchMatch(nextP1, nextP2);
  }, [launchMatch, p1Choice, p2Choice]);

  const returnHostToLobby = useCallback(() => {
    const activeRoom = duelRoomRef.current;
    if (
      modeRef.current === '2p' &&
      versusSubModeRef.current === 'online' &&
      onlineRoleRef.current === 'host' &&
      activeRoom
    ) {
      void updateHostDuelRoom(activeRoom.roomCode, {
        status: activeRoom.guestUid ? 'ready' : 'waiting',
      }).catch(() => {});
    }
    setRematchRequestedFromGuest(false);
    setGuestRematchSent(false);
    setShowStageQuickChat(false);
    stopVictorySong();
    matchStateRef.current = 'TITLE_MENU';
    setMatchState('TITLE_MENU');
  }, [stopVictorySong]);

  const togglePause = useCallback(() => {
    if (
      modeRef.current === '2p' &&
      versusSubModeRef.current === 'online' &&
      onlineRoleRef.current === 'guest'
    ) {
      return;
    }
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

      const isP2Submitting =
        mode === '2p' &&
        (versusSubMode === 'online' ? onlineRole === 'guest' : winner === 'P2');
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
      const modeLabel =
        mode === 'cpu'
          ? `vs CPU (${diffLabel})`
          : versusSubMode === 'online'
          ? `2P Online (${isP2Submitting ? 'P2' : 'P1'})`
          : `2P (${isP2Submitting ? 'P2' : 'P1'})`;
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
      onlineRole,
      publishEntryToGlobal,
      savedEntryId,
      scoreSubmitted,
      versusSubMode,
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

      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTypingField = targetTag === 'INPUT' || targetTag === 'TEXTAREA';
      if (
        (code === 'Escape' || (code === 'KeyP' && !isTypingField)) &&
        (matchStateRef.current === 'FIGHTING' || matchStateRef.current === 'PAUSED')
      ) {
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
        playSfx('super');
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

      hitStopRef.current = isHeavy ? 6 : attacker.comboCount >= 3 ? 4 : 3;
      playSfx(isHeavy ? 'heavyHit' : 'hit');
      spawnSparks(hitX, hitY, isHeavy ? '#f59e0b' : '#f8fafc', isHeavy ? 16 : 10, isHeavy ? 6.5 : 4.5);

      if (attacker.comboCount >= 2) {
        const combo = attacker.comboCount;
        const waveColor =
          combo >= 5 ? '#f45577' : combo >= 3 ? '#facc15' : '#38bdf8';
        const comboLabel =
          combo >= 5
            ? `${combo}x OVERDRIVE!`
            : combo === 4
            ? '4x ULTRA COMBO!'
            : combo === 3
            ? '3x TRIPLE COMBO!'
            : '2x DOUBLE HIT!';

        playComboChime(combo);
        comboWavesRef.current.push({
          x: hitX,
          y: hitY,
          radius: 10,
          maxRadius: Math.min(110, 48 + combo * 10),
          color: waveColor,
          life: 20,
          maxLife: 20,
        });
        if (combo >= 3) {
          comboWavesRef.current.push({
            x: hitX,
            y: hitY,
            radius: 4,
            maxRadius: Math.min(145, 72 + combo * 11),
            color: combo >= 5 ? '#fde047' : '#f45577',
            life: 26,
            maxLife: 26,
          });
        }
        spawnSparks(hitX, hitY, waveColor, Math.min(24, 10 + combo * 3), 6.2);
        spawnCallout(comboLabel, attacker.x, attacker.y - 134, waveColor);
      } else {
        spawnCallout(`-${damage}`, defender.x, defender.y - 118, '#f87171');
      }

      // Immediately flush HUD so persistent Combo Counter increments & glows on every hit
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
          playSfx('jump');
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

      // Draw Expanding Combo Shockwave Rings
      for (const w of comboWavesRef.current) {
        const progress = 1 - w.life / w.maxLife;
        const currentR = w.radius + (w.maxRadius - w.radius) * progress;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (w.life / w.maxLife) * 0.9);
        ctx.strokeStyle = w.color;
        ctx.lineWidth = Math.max(1.5, 4.5 * (w.life / w.maxLife));
        ctx.shadowColor = w.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(w.x, w.y, currentR, 0, Math.PI * 2);
        ctx.stroke();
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
        const isComboCallout = c.text.includes('x ') || c.text.includes('OVERDRIVE');
        ctx.font = isComboCallout
          ? '900 16px "JetBrains Mono", monospace'
          : '700 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        if (isComboCallout) {
          ctx.shadowColor = c.color;
          ctx.shadowBlur = 10;
        }
        ctx.fillStyle = '#000000';
        ctx.fillText(c.text, c.x + 1.5, c.y + 1.5);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }

      ctx.restore();
    };

    const toFighterSnapshot = (f: FighterRuntime): FighterSyncSnapshot => ({
      x: f.x,
      y: f.y,
      vx: f.vx,
      vy: f.vy,
      facing: f.facing,
      hp: f.hp,
      displayHp: f.displayHp,
      energy: f.energy,
      action: f.action,
      actionTimer: f.actionTimer,
      actionDuration: f.actionDuration,
      comboCount: f.comboCount,
      isBlocking: f.isBlocking,
    });

    const applySnapshotToFighter = (target: FighterRuntime, snap: FighterSyncSnapshot) => {
      const prevHp = target.hp;
      target.x = snap.x;
      target.y = snap.y;
      target.vx = snap.vx;
      target.vy = snap.vy;
      target.facing = snap.facing;
      target.hp = snap.hp;
      target.displayHp = snap.displayHp;
      target.energy = snap.energy;
      target.action = snap.action as FighterAction;
      target.actionTimer = snap.actionTimer;
      target.actionDuration = snap.actionDuration;
      target.comboCount = snap.comboCount;
      target.isBlocking = snap.isBlocking;
      target.animTick += 1;
      if (snap.hp < prevHp) {
        spawnSparks(snap.x, snap.y - 64, '#f59e0b', 10, 5);
      }
    };

    const tick = (timestamp: number) => {
      frameCount += 1;

      if (superFlashRef.current > 0) superFlashRef.current -= 1;

      const isOnlineDuel =
        modeRef.current === '2p' &&
        versusSubModeRef.current === 'online' &&
        Boolean(duelRoomRef.current?.roomCode);
      const isOnlineGuest = isOnlineDuel && onlineRoleRef.current === 'guest';
      const isOnlineHost = isOnlineDuel && onlineRoleRef.current === 'host';

      // ONLINE GUEST BRANCH: Stream local P2 controls to Host & render authoritative Host snapshots
      if (isOnlineGuest && matchStateRef.current !== 'TITLE_MENU') {
        const p1Keys = keyBindingsRef.current.p1;
        const p2Keys = keyBindingsRef.current.p2;
        const gLeft =
          Boolean(keysRef.current[p1Keys.left]) ||
          Boolean(keysRef.current[p2Keys.left]) ||
          Boolean(keysRef.current['ArrowLeft']) ||
          Boolean(touchKeysRef.current['touch_p2_left']) ||
          Boolean(touchKeysRef.current['touch_p1_left']);
        const gRight =
          Boolean(keysRef.current[p1Keys.right]) ||
          Boolean(keysRef.current[p2Keys.right]) ||
          Boolean(keysRef.current['ArrowRight']) ||
          Boolean(touchKeysRef.current['touch_p2_right']) ||
          Boolean(touchKeysRef.current['touch_p1_right']);
        const gJump =
          Boolean(keysRef.current[p1Keys.jump]) ||
          Boolean(keysRef.current[p2Keys.jump]) ||
          Boolean(keysRef.current['ArrowUp']) ||
          Boolean(touchKeysRef.current['touch_p2_jump']) ||
          Boolean(touchKeysRef.current['touch_p1_jump']);
        const gCrouch =
          Boolean(keysRef.current[p1Keys.crouch]) ||
          Boolean(keysRef.current[p2Keys.crouch]) ||
          Boolean(keysRef.current['ArrowDown']) ||
          Boolean(touchKeysRef.current['touch_p2_crouch']) ||
          Boolean(touchKeysRef.current['touch_p1_crouch']);
        const gGuard =
          Boolean(keysRef.current[p1Keys.guard]) ||
          Boolean(keysRef.current[p2Keys.guard]) ||
          Boolean(touchKeysRef.current['touch_p2_guard']) ||
          Boolean(touchKeysRef.current['touch_p1_guard']);

        const punchDown = Boolean(keysRef.current[p1Keys.punch] || keysRef.current[p2Keys.punch]);
        const kickDown = Boolean(keysRef.current[p1Keys.kick] || keysRef.current[p2Keys.kick]);
        const specialDown = Boolean(keysRef.current[p1Keys.special] || keysRef.current[p2Keys.special]);
        const superDown = Boolean(keysRef.current[p1Keys.super] || keysRef.current[p2Keys.super]);

        const prevAtk = prevGuestAttackKeysRef.current;
        if (matchStateRef.current === 'FIGHTING') {
          if (superDown && !prevAtk.super) {
            localGuestAttackSeqRef.current += 1;
            localGuestAttackKindRef.current = 'super';
          } else if (specialDown && !prevAtk.special) {
            localGuestAttackSeqRef.current += 1;
            localGuestAttackKindRef.current = 'special';
          } else if (kickDown && !prevAtk.kick) {
            localGuestAttackSeqRef.current += 1;
            localGuestAttackKindRef.current = 'kick';
          } else if (punchDown && !prevAtk.punch) {
            localGuestAttackSeqRef.current += 1;
            localGuestAttackKindRef.current = 'punch';
          }
        }
        prevGuestAttackKeysRef.current = {
          punch: punchDown,
          kick: kickDown,
          special: specialDown,
          super: superDown,
        };

        localGuestSeqRef.current += 1;
        const guestPkt: GuestInputPacket = {
          left: gLeft,
          right: gRight,
          jump: gJump,
          crouch: gCrouch,
          guard: gGuard,
          attackKind: localGuestAttackKindRef.current,
          attackSeq: localGuestAttackSeqRef.current,
          seq: localGuestSeqRef.current,
        };

        const dc = dcRef.current;
        if (dc && dc.readyState === 'open') {
          if (matchStateRef.current === 'FIGHTING' || frameCount % 6 === 0) {
            try {
              dc.send(JSON.stringify(guestPkt));
            } catch {
              // ignore transient DataChannel drop
            }
          }
        } else if (
          p2pStatusRef.current === 'cloud' &&
          matchStateRef.current === 'FIGHTING' &&
          duelRoomRef.current &&
          authUserRef.current
        ) {
          const sig = `${gLeft ? 1 : 0}${gRight ? 1 : 0}${gJump ? 1 : 0}${gCrouch ? 1 : 0}${
            gGuard ? 1 : 0
          }:${guestPkt.attackSeq}`;
          const nowMs = performance.now();
          if (
            (sig !== lastFallbackInputSigRef.current &&
              nowMs - lastFallbackInputMsRef.current >= 95) ||
            nowMs - lastFallbackInputMsRef.current >= 140
          ) {
            lastFallbackInputSigRef.current = sig;
            lastFallbackInputMsRef.current = nowMs;
            void writeGuestInputFallback(
              duelRoomRef.current.roomCode,
              authUserRef.current.uid,
              guestPkt
            ).catch(() => {});
          }
        }

        const hostPkt = remoteHostStateRef.current;
        if (hostPkt && hostPkt.seq > lastAppliedHostSeqRef.current) {
          lastAppliedHostSeqRef.current = hostPkt.seq;
          applySnapshotToFighter(p1Ref.current, hostPkt.p1);
          applySnapshotToFighter(p2Ref.current, hostPkt.p2);
          timerRef.current = hostPkt.timer;
          roundRef.current = hostPkt.round;
          p1WinsRef.current = hostPkt.p1Wins;
          p2WinsRef.current = hostPkt.p2Wins;
          p1ScoreRef.current = hostPkt.p1Score;
          p2ScoreRef.current = hostPkt.p2Score;
          if (hostPkt.p1.comboCount > p1MaxComboRef.current) {
            p1MaxComboRef.current = hostPkt.p1.comboCount;
          }
          if (hostPkt.p2.comboCount > p2MaxComboRef.current) {
            p2MaxComboRef.current = hostPkt.p2.comboCount;
          }

          if (hostPkt.projectiles) {
            projectilesRef.current = hostPkt.projectiles.map((pr) => ({
              owner: pr.owner,
              x: pr.x,
              y: pr.y,
              vx: pr.vx,
              radius: pr.radius,
              damage: pr.damage,
              color: pr.color,
              glow: pr.glow,
              style: pr.style as ProjectileStyle,
              isSuper: pr.isSuper,
              life: pr.life,
            }));
          } else if (hostPkt.matchState === 'ROUND_OVER' || hostPkt.matchState === 'MATCH_OVER') {
            projectilesRef.current = [];
          }

          if (hostPkt.sfxSeq > lastPlayedGuestSfxSeqRef.current && hostPkt.sfxType) {
            lastPlayedGuestSfxSeqRef.current = hostPkt.sfxSeq;
            playSfx(
              hostPkt.sfxType as
                | 'punch'
                | 'kick'
                | 'hit'
                | 'heavyHit'
                | 'block'
                | 'special'
                | 'super'
                | 'ko'
                | 'bell'
                | 'jump'
            );
          }

          const nextState = hostPkt.matchState as MatchState;
          if (nextState && nextState !== matchStateRef.current) {
            if (nextState === 'MATCH_OVER') {
              setScoreSubmitted(false);
              setSavedRank(null);
              setSavedEntryId(null);
            }
            matchStateRef.current = nextState;
            setMatchState(nextState);
          }

          syncHud({
            bannerText: hostPkt.bannerText,
            bannerSub: hostPkt.bannerSub,
            matchWinner: hostPkt.matchWinner,
            ...(nextState === 'MATCH_OVER'
              ? {
                  winnerScore:
                    hostPkt.matchWinner === 'P2' ? hostPkt.p2Score : hostPkt.p1Score,
                  winnerMaxCombo:
                    hostPkt.matchWinner === 'P2' ? p2MaxComboRef.current : p1MaxComboRef.current,
                  winnerPerfectRounds: 0,
                }
              : {}),
          });
        } else {
          p1Ref.current.animTick += 1;
          p2Ref.current.animTick += 1;
        }

        comboWavesRef.current = comboWavesRef.current.filter((w) => {
          w.life -= 1;
          return w.life > 0;
        });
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
        return;
      }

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
        const settleFighter = (f: FighterRuntime) => {
          f.animTick += 1;
          if (f.displayHp > f.hp) {
            f.displayHp = Math.max(f.hp, f.displayHp - 1.4);
          }
          if (f.y < GROUND_Y || f.vy !== 0) {
            f.vy += GRAVITY;
            f.y += f.vy;
            if (f.y >= GROUND_Y) {
              f.y = GROUND_Y;
              f.vy = 0;
              if (f.action === 'jump') {
                f.action = f.hp <= 0 ? 'ko' : 'idle';
              }
            }
          }
          if (Math.abs(f.vx) > 0.1) {
            f.x = Math.max(46, Math.min(STAGE_W - 46, f.x + f.vx));
            f.vx *= f.y >= GROUND_Y ? 0.72 : 0.94;
          } else {
            f.vx = 0;
          }
        };
        settleFighter(p1Ref.current);
        settleFighter(p2Ref.current);
        projectilesRef.current = [];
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
          const allowArrowP1Fallback = modeRef.current === 'cpu' || isOnlineHost;
          const p1Left =
            Boolean(keysRef.current[p1Keys.left]) ||
            Boolean(touchKeysRef.current['touch_p1_left']) ||
            (allowArrowP1Fallback && !p1BoundSet.has('ArrowLeft') && Boolean(keysRef.current['ArrowLeft']));
          const p1Right =
            Boolean(keysRef.current[p1Keys.right]) ||
            Boolean(touchKeysRef.current['touch_p1_right']) ||
            (allowArrowP1Fallback && !p1BoundSet.has('ArrowRight') && Boolean(keysRef.current['ArrowRight']));
          const p1Jump =
            Boolean(keysRef.current[p1Keys.jump]) ||
            Boolean(touchKeysRef.current['touch_p1_jump']) ||
            (allowArrowP1Fallback && !p1BoundSet.has('ArrowUp') && Boolean(keysRef.current['ArrowUp']));
          const p1Crouch =
            Boolean(keysRef.current[p1Keys.crouch]) ||
            Boolean(touchKeysRef.current['touch_p1_crouch']) ||
            (allowArrowP1Fallback && !p1BoundSet.has('ArrowDown') && Boolean(keysRef.current['ArrowDown']));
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

          // P2 Controls: CPU AI, Online Friend (Remote Guest Input), or Local 2P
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
          } else if (isOnlineHost) {
            const remoteIn = remoteGuestInputRef.current;
            if (remoteIn.attackSeq > lastConsumedGuestAttackSeqRef.current && remoteIn.attackKind) {
              lastConsumedGuestAttackSeqRef.current = remoteIn.attackSeq;
              triggerAttack(p2Ref.current, 2, remoteIn.attackKind);
            }
            updateFighterPhysics(
              p2Ref.current,
              p1Ref.current,
              remoteIn.left,
              remoteIn.right,
              remoteIn.jump,
              remoteIn.crouch,
              remoteIn.guard,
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
      } else if (matchStateRef.current === 'MATCH_OVER') {
        const settleFighter = (f: FighterRuntime) => {
          f.animTick += 1;
          if (f.displayHp > f.hp) {
            f.displayHp = Math.max(f.hp, f.displayHp - 1.4);
          }
          if (f.y < GROUND_Y || f.vy !== 0) {
            f.vy += GRAVITY;
            f.y += f.vy;
            if (f.y >= GROUND_Y) {
              f.y = GROUND_Y;
              f.vy = 0;
              if (f.action === 'jump') {
                f.action = f.hp <= 0 ? 'ko' : 'idle';
              }
            }
          }
          if (Math.abs(f.vx) > 0.1) {
            f.x = Math.max(46, Math.min(STAGE_W - 46, f.x + f.vx));
            f.vx *= f.y >= GROUND_Y ? 0.72 : 0.94;
          } else {
            f.vx = 0;
          }
        };
        settleFighter(p1Ref.current);
        settleFighter(p2Ref.current);
        projectilesRef.current = [];
      } else if (matchStateRef.current === 'TITLE_MENU') {
        p1Ref.current.preset = FIGHTERS[p1Choice];
        p2Ref.current.preset = FIGHTERS[p2Choice];
        p1Ref.current.animTick += 1;
        p2Ref.current.animTick += 1;
      }

      // ONLINE HOST BROADCAST: Stream authoritative snapshots to Guest via WebRTC or Cloud Fallback
      if (isOnlineHost && matchStateRef.current !== 'TITLE_MENU' && duelRoomRef.current) {
        const dc = dcRef.current;
        const dcOpen = Boolean(dc && dc.readyState === 'open');
        const stateChanged = matchStateRef.current !== lastBroadcastMatchStateRef.current;
        const nowMs = performance.now();
        const shouldSendCloud =
          !dcOpen &&
          p2pStatusRef.current === 'cloud' &&
          Boolean(authUserRef.current) &&
          (matchStateRef.current === 'MATCH_OVER'
            ? !lastFallbackMatchOverSentRef.current
            : (stateChanged && nowMs - lastFallbackWriteMsRef.current >= 80) ||
              nowMs - lastFallbackWriteMsRef.current >= 160);
        const shouldSendP2P = dcOpen && (frameCount % 2 === 0 || stateChanged);

        if (shouldSendP2P || shouldSendCloud) {
          hostStateSeqRef.current += 1;
          lastBroadcastMatchStateRef.current = matchStateRef.current;

          const curBannerText =
            matchStateRef.current === 'ROUND_INTRO'
              ? phaseTimerRef.current <= 25
                ? 'FIGHT!'
                : `ROUND ${roundRef.current}`
              : matchStateRef.current === 'MATCH_OVER'
              ? p1WinsRef.current > p2WinsRef.current
                ? `${p1Ref.current.preset.name} WINS!`
                : p2WinsRef.current > p1WinsRef.current
                ? `${p2Ref.current.preset.name} WINS!`
                : 'DOUBLE K.O.'
              : '';
          const curBannerSub =
            matchStateRef.current === 'ROUND_INTRO' && phaseTimerRef.current > 25 ? 'GET READY' : '';
          const curWinner: '' | 'P1' | 'P2' | 'DRAW' =
            matchStateRef.current === 'MATCH_OVER'
              ? p1WinsRef.current > p2WinsRef.current
                ? 'P1'
                : p2WinsRef.current > p1WinsRef.current
                ? 'P2'
                : 'DRAW'
              : '';

          const hostPkt: HostStatePacket = {
            matchState: matchStateRef.current,
            round: roundRef.current,
            timer: timerRef.current,
            p1Wins: p1WinsRef.current,
            p2Wins: p2WinsRef.current,
            p1Score: p1ScoreRef.current,
            p2Score: p2ScoreRef.current,
            bannerText: curBannerText,
            bannerSub: curBannerSub,
            matchWinner: curWinner,
            sfxSeq: hostSfxSeqRef.current,
            sfxType: hostSfxTypeRef.current,
            seq: hostStateSeqRef.current,
            p1: toFighterSnapshot(p1Ref.current),
            p2: toFighterSnapshot(p2Ref.current),
            ...(dcOpen
              ? {
                  projectiles: projectilesRef.current.map(
                    (pr): ProjectileSyncSnapshot => ({
                      owner: pr.owner,
                      x: pr.x,
                      y: pr.y,
                      vx: pr.vx,
                      radius: pr.radius,
                      damage: pr.damage,
                      color: pr.color,
                      glow: pr.glow,
                      style: pr.style,
                      isSuper: pr.isSuper,
                      life: pr.life,
                    })
                  ),
                }
              : {}),
          };

          if (shouldSendP2P && dc) {
            try {
              dc.send(JSON.stringify(hostPkt));
            } catch {
              // ignore transient DataChannel drop
            }
          } else if (shouldSendCloud && authUserRef.current) {
            lastFallbackWriteMsRef.current = nowMs;
            if (matchStateRef.current === 'MATCH_OVER') {
              lastFallbackMatchOverSentRef.current = true;
            }
            void writeHostStateFallback(
              duelRoomRef.current.roomCode,
              authUserRef.current.uid,
              hostPkt
            ).catch(() => {});
          }
        }
      }

      // Update Sparks, Combo Shockwaves & Callouts
      comboWavesRef.current = comboWavesRef.current.filter((w) => {
        w.life -= 1;
        return w.life > 0;
      });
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

    // Capture authentic real-time screenshots of all 3 original in-game map backgrounds once
    if (!snapshotsCapturedRef.current) {
      try {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = STAGE_W * 2;
        offCanvas.height = STAGE_H * 2;
        const offCtx = offCanvas.getContext('2d');
        if (offCtx) {
          const prevFrame = frameCount;
          frameCount = 24;

          offCtx.setTransform(2, 0, 0, 2, 0, 0);
          offCtx.clearRect(0, 0, STAGE_W, STAGE_H);
          drawChineseNewYearArena(offCtx);
          const cnyShot = offCanvas.toDataURL('image/png');

          offCtx.setTransform(2, 0, 0, 2, 0, 0);
          offCtx.clearRect(0, 0, STAGE_W, STAGE_H);
          drawMahabharataArena(offCtx);
          const mahaShot = offCanvas.toDataURL('image/png');

          offCtx.setTransform(2, 0, 0, 2, 0, 0);
          offCtx.clearRect(0, 0, STAGE_W, STAGE_H);
          drawNeonDojoArena(offCtx);
          const neonShot = offCanvas.toDataURL('image/png');

          frameCount = prevFrame;
          snapshotsCapturedRef.current = true;
          setArenaSnapshots({
            cny_festival: cnyShot,
            mahabharata: mahaShot,
            neon_dojo: neonShot,
          });
        }
      } catch {
        // ignore offscreen capture failure
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [p1Choice, p2Choice, playComboChime, playSfx, startRound, syncHud, triggerAttack]);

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

  const isTabletOrPhone = isMobileOrTablet || isPhoneViewport;
  const isCssAutoLandscape = isFullscreen && isPortrait && isTabletOrPhone && !preferPortraitMode;
  const isEffectiveLandscape = isFullscreen && (!isPortrait || isCssAutoLandscape);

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
          x: isCssAutoLandscape ? t.clientY - rect.top : t.clientX - rect.left,
          y: isCssAutoLandscape ? rect.right - t.clientX : t.clientY - rect.top,
        });
      }
      setTouchCursors(points);
    },
    [isMobileOrTablet, touchPrefs.showCursor, isCssAutoLandscape]
  );

  const fireTouchAttack = useCallback(
    (player: 1 | 2, kind: 'punch' | 'kick' | 'special' | 'super') => {
      if (matchStateRef.current !== 'FIGHTING') return;
      if (
        modeRef.current === '2p' &&
        versusSubModeRef.current === 'online' &&
        onlineRoleRef.current === 'guest'
      ) {
        localGuestAttackSeqRef.current += 1;
        localGuestAttackKindRef.current = kind;
        localGuestSeqRef.current += 1;
        const pkt: GuestInputPacket = {
          left: Boolean(touchKeysRef.current['touch_p2_left'] || touchKeysRef.current['touch_p1_left']),
          right: Boolean(touchKeysRef.current['touch_p2_right'] || touchKeysRef.current['touch_p1_right']),
          jump: Boolean(touchKeysRef.current['touch_p2_jump'] || touchKeysRef.current['touch_p1_jump']),
          crouch: Boolean(touchKeysRef.current['touch_p2_crouch'] || touchKeysRef.current['touch_p1_crouch']),
          guard: Boolean(touchKeysRef.current['touch_p2_guard'] || touchKeysRef.current['touch_p1_guard']),
          attackKind: kind,
          attackSeq: localGuestAttackSeqRef.current,
          seq: localGuestSeqRef.current,
        };
        if (dcRef.current && dcRef.current.readyState === 'open') {
          try {
            dcRef.current.send(JSON.stringify(pkt));
          } catch {
            // ignore
          }
        } else if (duelRoomRef.current && authUserRef.current) {
          void writeGuestInputFallback(
            duelRoomRef.current.roomCode,
            authUserRef.current.uid,
            pkt
          ).catch(() => {});
        }
        triggerHaptic(kind === 'super' ? 24 : kind === 'kick' || kind === 'special' ? 16 : 10);
        return;
      }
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

  // Responsive touch pad sizing for Android, iOS & Tablet
  const joystickScale =
    touchPrefs.scale === 'compact' ? 0.86 : touchPrefs.scale === 'large' ? 1.14 : 1;
  const actionBtnSizeClass =
    touchPrefs.scale === 'compact'
      ? 'w-[50px] h-[50px] sm:w-[58px] sm:h-[58px] text-[10px]'
      : touchPrefs.scale === 'large'
      ? 'w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] text-xs'
      : 'w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] text-[11px]';

  const getFighterBadgeTone = (fighterName: string) => {
    const upper = fighterName.toUpperCase();
    if (upper.includes('THOR')) return 'bg-[#7c4dff] text-white';
    if (upper.includes('KAI')) return 'bg-[#f59e0b] text-[#131316]';
    if (upper.includes('SORA')) return 'bg-[#2dd48f] text-[#091c14]';
    return 'bg-[#f45577] text-white';
  };

  const getFighterAvatarBg = (fighterName: string) => {
    const upper = fighterName.toUpperCase();
    if (upper.includes('THOR')) return '#7c4dff';
    if (upper.includes('KAI')) return '#f59e0b';
    if (upper.includes('SORA')) return '#10b981';
    return '#f45577';
  };

  const isInlineTitle = !isFullscreen && matchState === 'TITLE_MENU';
  const isOnline2P = mode === '2p' && versusSubMode === 'online';
  const isOnlineGuestClient = isOnline2P && onlineRole === 'guest' && Boolean(duelRoom);
  const myTouchPlayer: 1 | 2 = isOnlineGuestClient ? 2 : 1;
  const myTouchEnergy = myTouchPlayer === 2 ? hud.p2Energy : hud.p1Energy;
  const useSingleTouchPad = mode === 'cpu' || isOnline2P;

  const renderOnlineRoomPanel = (compact = false) => {
    if (mode !== '2p') return null;
    return (
      <div
        id={compact ? 'sf-online-room-panel-fs' : 'sf-online-room-panel'}
        className={`rounded-2xl bg-[#181920]/95 border border-[#2b2d3b] text-left ${
          compact ? 'p-3 space-y-2.5' : 'p-4 sm:p-5 space-y-3.5'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#f45577] shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold text-white">
              2P Versus Matchmaking
            </span>
          </div>

          <div className="inline-flex bg-[#121318] p-0.5 rounded-xl border border-[#272834] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setVersusSubMode('online')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                versusSubMode === 'online'
                  ? 'bg-[#f45577] text-white'
                  : 'text-[#8a8b99] hover:text-white'
              }`}
            >
              Online Room Code
            </button>
            <button
              type="button"
              onClick={() => {
                setVersusSubMode('local');
                if (duelRoom) {
                  void handleLeaveDuelRoom();
                }
              }}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                versusSubMode === 'local'
                  ? 'bg-[#2a2c38] text-white'
                  : 'text-[#8a8b99] hover:text-white'
              }`}
            >
              Same Device
            </button>
          </div>
        </div>

        {versusSubMode === 'local' ? (
          <p className="text-xs text-[#9b9ca6]">
            Local 2-Player mode active — both fighters play together on this same keyboard or tablet.
          </p>
        ) : !duelRoom ? (
          <div className="space-y-3">
            <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-2'} gap-3`}>
              {/* Host / Create Code */}
              <div className="p-3 rounded-xl bg-[#13141a] border border-[#262734] flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5 text-[#f45577]" />
                    <span>Create Room Code</span>
                  </div>
                  <p className="text-[11px] text-[#8a8b99]">
                    Generate a 6-character code &amp; send it to your friend to join your 1v1 arena.
                  </p>
                </div>
                <button
                  type="button"
                  id={compact ? 'sf-create-room-fs-btn' : 'sf-create-room-btn'}
                  onClick={() => void handleCreateDuelRoom()}
                  disabled={roomBusy}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[#f45577] hover:bg-[#ff6687] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>
                    {roomBusy
                      ? 'Creating...'
                      : authUser
                      ? 'Create Code'
                      : 'Sign In & Create Code'}
                  </span>
                </button>
              </div>

              {/* Join Friend's Code */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleJoinDuelRoom();
                }}
                className="p-3 rounded-xl bg-[#13141a] border border-[#262734] flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-[#7c4dff]" />
                    <span>Join with Friend&apos;s Code</span>
                  </div>
                  <p className="text-[11px] text-[#8a8b99]">
                    Enter the 6-character code your friend shared with you.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id={compact ? 'sf-join-code-fs-input' : 'sf-join-code-input'}
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                    maxLength={6}
                    placeholder="ABC123"
                    aria-label="Enter 6-character room code"
                    className="sf-dark-input flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1b1c24] border border-[#323446] text-white placeholder-zinc-600 font-mono font-extrabold tracking-[0.22em] text-center uppercase text-sm focus:outline-none focus:border-[#7c4dff]"
                  />
                  <button
                    type="submit"
                    id={compact ? 'sf-join-room-fs-btn' : 'sf-join-room-btn'}
                    disabled={roomBusy || joinCodeInput.length !== 6}
                    className="min-h-[38px] px-4 py-2 rounded-xl bg-[#7c4dff] hover:bg-[#8d64ff] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <span>{roomBusy ? 'Joining...' : 'Join'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Active Room Code + Quick-Copy Clipboard Button & Ping Indicator */}
            <div className="p-3 rounded-xl bg-[#13141a] border border-[#2d2f3f] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8a8b99]">
                    Room Code
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      id={compact ? 'sf-room-code-fs' : 'sf-room-code'}
                      className="text-xl sm:text-2xl font-black font-mono tracking-[0.24em] text-white leading-tight select-all"
                    >
                      {duelRoom.roomCode}
                    </span>
                    <button
                      type="button"
                      id={compact ? 'sf-room-code-copy-fs-btn' : 'sf-room-code-copy-btn'}
                      onClick={() => void handleCopyRoomCode()}
                      title={codeCopied === 'code' ? 'Room code copied!' : 'Quick copy room code'}
                      aria-label={codeCopied === 'code' ? 'Room code copied' : 'Quick copy room code'}
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                        codeCopied === 'code'
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                          : 'bg-[#222430] hover:bg-[#2e3142] border-[#3a3d52] text-white'
                      }`}
                    >
                      {codeCopied === 'code' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#f45577]" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border tabular-nums ${
                    !duelRoom.guestUid
                      ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                      : p2pStatus === 'p2p'
                      ? pingMs !== null && pingMs >= 120
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                        : pingMs !== null && pingMs >= 60
                        ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      !duelRoom.guestUid
                        ? 'bg-amber-400 animate-pulse'
                        : p2pStatus === 'p2p'
                        ? pingMs !== null && pingMs >= 120
                          ? 'bg-rose-400'
                          : pingMs !== null && pingMs >= 60
                          ? 'bg-amber-400'
                          : 'bg-emerald-400 animate-pulse'
                        : 'bg-sky-400'
                    }`}
                  />
                  <Wifi className="w-3 h-3" />
                  <span>
                    {!duelRoom.guestUid
                      ? 'Waiting for Friend'
                      : p2pStatus === 'p2p'
                      ? `P2P Live · ${pingMs !== null ? `${pingMs}ms` : '--ms'}`
                      : p2pStatus === 'cloud'
                      ? 'Cloud Relay'
                      : 'Connecting...'}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyInviteLink()}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#222430] hover:bg-[#2c2f3f] border border-[#35384a] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {codeCopied === 'link' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Copy Invite Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleLeaveDuelRoom()}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#26181e] hover:bg-[#381f29] border border-[#f45577]/35 text-[#ff8aa3] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                >
                  {onlineRole === 'host' ? 'Close Room' : 'Leave'}
                </button>
              </div>
            </div>

            {/* Connected Fighters Strip & Launch Action */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#13141a] border border-[#f45577]/45 text-white font-semibold">
                  P1 Host: {duelRoom.hostName} ({p1Preset.name})
                  {onlineRole === 'host' ? ' · You' : ''}
                </span>
                <span className="text-[#7c7e8c] font-bold">vs</span>
                <span
                  className={`px-2.5 py-1 rounded-lg bg-[#13141a] border font-semibold ${
                    duelRoom.guestUid
                      ? 'border-[#7c4dff]/55 text-white'
                      : 'border-[#272834] text-[#8a8b99]'
                  }`}
                >
                  {duelRoom.guestUid
                    ? `P2: ${duelRoom.guestName} (${p2Preset.name})${
                        onlineRole === 'guest' ? ' · You' : ''
                      }`
                    : 'P2: Waiting for friend to join...'}
                </span>
              </div>

              {onlineRole === 'host' ? (
                <button
                  type="button"
                  onClick={startMatch}
                  disabled={!duelRoom.guestUid}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Swords className="w-3.5 h-3.5 text-[#f45577]" />
                  <span>{duelRoom.guestUid ? 'Start Online Fight' : 'Waiting for Friend...'}</span>
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-xl bg-[#1d192b] border border-[#7c4dff]/45 text-[#c4b5fd] text-[11px] font-bold">
                  Ready · Host starts the fight
                </span>
              )}
            </div>

            {/* Instant Quick Chat Presets & Emoji Reactions when Connected */}
            {duelRoom.guestUid && (
              <div className="p-2.5 rounded-xl bg-[#121318] border border-[#252736] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5 text-[#7c4dff]" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9b9ca6]">
                      Quick Reactions &amp; Chat
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {QUICK_REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => void sendQuickChatOrReaction(emoji, 'reaction')}
                        className="w-7 h-7 rounded-lg bg-[#1d1f2a] hover:bg-[#2a2d3e] hover:scale-110 border border-[#323549] text-sm inline-flex items-center justify-center transition-transform cursor-pointer"
                        title={`Send reaction ${emoji}`}
                        aria-label={`Send reaction ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_CHAT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => void sendQuickChatOrReaction(preset, 'chat')}
                      className="px-2.5 py-1 rounded-lg bg-[#1b1d28] hover:bg-[#2a2d3e] border border-[#303347] text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {preset}
                    </button>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendQuickChatOrReaction(quickChatInput, 'chat');
                    }}
                    className="flex items-center gap-1.5 flex-1 min-w-[160px]"
                  >
                    <input
                      type="text"
                      value={quickChatInput}
                      onChange={(e) => setQuickChatInput(e.target.value.slice(0, 48))}
                      maxLength={48}
                      placeholder="Send message..."
                      aria-label="Send quick chat message"
                      className="sf-dark-input flex-1 min-w-0 min-h-[30px] px-2.5 py-1 rounded-lg bg-[#1a1b23] border border-[#303244] text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-[#7c4dff]"
                    />
                    <button
                      type="submit"
                      disabled={!quickChatInput.trim()}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#7c4dff] hover:bg-[#8d64ff] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 whitespace-nowrap"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send</span>
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {roomError && (
          <div className="text-xs font-medium text-rose-300 bg-rose-950/40 border border-rose-500/35 rounded-xl px-3 py-2">
            {roomError}
          </div>
        )}
        {roomNotice && !roomError && (
          <div className="text-xs font-medium text-emerald-300 bg-emerald-950/35 border border-emerald-500/30 rounded-xl px-3 py-2">
            {roomNotice}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Reference 2-Column Hero Row: Live Arena Stage (Left) + Top Fighters Leaderboard (Right) */}
      <div className={isFullscreen ? '' : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch'}>
        {/* Arcade Cabinet Container (Transitions smoothly to Fullscreen Theater + Auto-Landscape on Phone/Tablet) */}
        <div
          id="street-fighter-cabinet"
          ref={cabinetRef}
          onTouchStart={isMobileOrTablet ? syncTouchCursors : undefined}
          onTouchMove={isMobileOrTablet ? syncTouchCursors : undefined}
          onTouchEnd={isMobileOrTablet ? syncTouchCursors : undefined}
          onTouchCancel={isMobileOrTablet ? () => setTouchCursors([]) : undefined}
          style={
            isCssAutoLandscape
              ? {
                  width: '100dvh',
                  height: '100vw',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%) rotate(90deg)',
                  transformOrigin: 'center center',
                }
              : undefined
          }
          className={
            isFullscreen
              ? isCssAutoLandscape
                ? 'sf-fullscreen fixed z-[9999] bg-black flex flex-col justify-between overflow-hidden touch-none select-none'
                : 'sf-fullscreen fixed inset-0 z-[9999] w-screen h-[100dvh] bg-black flex flex-col justify-between overflow-hidden touch-none select-none'
              : 'lg:col-span-8 relative w-full rounded-[24px] bg-[#181920] border border-[#272834] overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.55)] flex flex-col'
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
          className={`bg-[#171820]/95 border-b border-[#252632] shrink-0 ${
            isFullscreen ? 'px-3 py-2 sm:px-5 sm:py-2.5' : 'px-3.5 sm:px-4 py-2.5'
          }`}
        >
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            {/* P1 Info & Health */}
            <div className="flex-1 min-w-0 flex items-center gap-2 sm:gap-2.5">
              <FighterFaceLogo
                fighter={p1Preset.name}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 border-[#f45577]/75 shadow-md hidden sm:flex"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span className="font-bold text-white truncate">
                      {isOnline2P && duelRoom
                        ? `P1 · ${duelRoom.hostName} (${p1Preset.name})`
                        : `P1 · ${p1Preset.name}`}
                    </span>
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
            </div>

            {/* Center Round Timer, Live Ping Indicator & Quick Actions */}
            <div className="flex flex-col items-center px-1.5 sm:px-3 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-zinc-400">R{hud.round}</span>
                {isOnline2P && duelRoom?.guestUid && (
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-mono tabular-nums font-bold border ${
                      p2pStatus === 'p2p'
                        ? pingMs !== null && pingMs >= 120
                          ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                          : pingMs !== null && pingMs >= 60
                          ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                          : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                        : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                    }`}
                    title="Online 2P connection latency"
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        p2pStatus === 'p2p'
                          ? pingMs !== null && pingMs >= 120
                            ? 'bg-rose-400'
                            : pingMs !== null && pingMs >= 60
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                          : 'bg-sky-400'
                      }`}
                    />
                    <span>{p2pStatus === 'p2p' ? `${pingMs ?? '--'}ms` : 'RELAY'}</span>
                  </span>
                )}
              </div>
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
                <button
                  type="button"
                  id="street-clash-pause-btn"
                  onClick={togglePause}
                  disabled={(matchState !== 'FIGHTING' && matchState !== 'PAUSED') || isOnlineGuestClient}
                  className={`px-2 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 transition-all whitespace-nowrap ${
                    matchState === 'PAUSED'
                      ? 'bg-[#f45577] text-white shadow-[0_0_14px_rgba(244,85,119,0.45)] cursor-pointer'
                      : matchState === 'FIGHTING' && !isOnlineGuestClient
                      ? 'bg-[#262836] hover:bg-[#f45577] text-white border border-[#3a3d52] cursor-pointer'
                      : 'bg-[#1e202b]/70 text-zinc-500 border border-[#2a2c38] cursor-not-allowed opacity-60'
                  }`}
                  title={
                    isOnlineGuestClient
                      ? 'Host controls Pause'
                      : matchState === 'PAUSED'
                      ? 'Resume fight (P / Esc)'
                      : 'Pause fight (P / Esc)'
                  }
                  aria-label={matchState === 'PAUSED' ? 'Resume fight' : 'Pause fight'}
                >
                  {matchState === 'PAUSED' ? (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span className="hidden sm:inline">Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3" />
                      <span className="hidden sm:inline">Pause</span>
                    </>
                  )}
                </button>
                {isMobileOrTablet && isEffectiveLandscape && (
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
                {isTabletOrPhone && isFullscreen && isPortrait && (
                  <button
                    type="button"
                    onClick={() => {
                      if (preferPortraitMode) {
                        setPreferPortraitMode(false);
                        void attemptLandscapeLock();
                      } else {
                        setPreferPortraitMode(true);
                      }
                    }}
                    className={`p-1.5 rounded hover:bg-zinc-800 transition-colors cursor-pointer ${
                      isCssAutoLandscape ? 'text-amber-400' : 'text-zinc-400 hover:text-white'
                    }`}
                    title={isCssAutoLandscape ? 'Switch to Portrait View' : 'Rotate to Landscape'}
                    aria-label={isCssAutoLandscape ? 'Switch to Portrait View' : 'Rotate to Landscape'}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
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
            <div className="flex-1 min-w-0 flex items-center gap-2 sm:gap-2.5">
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
                      {mode === 'cpu'
                        ? `CPU · ${p2Preset.name}`
                        : isOnline2P && duelRoom?.guestName
                        ? `P2 · ${duelRoom.guestName} (${p2Preset.name})`
                        : `P2 · ${p2Preset.name}`}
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
              <FighterFaceLogo
                fighter={p2Preset.name}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 border-[#7c4dff]/75 shadow-md hidden sm:flex"
              />
            </div>
          </div>
        </div>

        {/* 2D Widescreen Arena Canvas Stage */}
        <div
          className={
            isFullscreen
              ? !isEffectiveLandscape
                ? 'sf-stage-screen relative w-full aspect-[16/10] sm:aspect-[2/1] bg-black select-none overflow-hidden shrink-0 my-auto'
                : 'sf-stage-screen relative flex-1 min-h-0 w-full bg-black select-none overflow-hidden flex items-center justify-center'
              : matchState === 'MATCH_OVER'
              ? 'sf-stage-screen relative w-full min-h-[410px] sm:min-h-[430px] aspect-[16/10] sm:aspect-[16/9] lg:aspect-[2/1] bg-black select-none overflow-hidden'
              : 'sf-stage-screen relative w-full min-h-[240px] sm:min-h-[320px] aspect-[16/10] sm:aspect-[16/9] lg:aspect-[2/1] bg-black select-none overflow-hidden'
          }
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain block"
          />

          {/* Floating Quick Chat & Reaction Toast Overlay */}
          {chatToast && (
            <div className="pointer-events-none absolute inset-x-0 top-11 flex justify-center z-40 px-3">
              <div
                className={`animate-victory-popup inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.6)] border text-xs ${
                  chatToast.kind === 'rematch'
                    ? 'bg-amber-950/90 border-amber-400/65 text-amber-200'
                    : 'bg-[#181924]/92 border-[#7c4dff]/65 text-white'
                }`}
              >
                <span className="font-bold text-[#c4b5fd]">{chatToast.sender}:</span>
                <span className={chatToast.kind === 'reaction' ? 'text-base leading-none' : 'font-semibold'}>
                  {chatToast.text}
                </span>
              </div>
            </div>
          )}

          {/* On-Stage Quick Pause & 2P Quick-React Controls During Active Match */}
          {(matchState === 'FIGHTING' || matchState === 'PAUSED' || matchState === 'ROUND_INTRO' || matchState === 'ROUND_OVER') && (
            <div className="pointer-events-none absolute inset-x-0 top-2.5 flex flex-col items-center gap-1.5 z-20 px-3">
              <div className="flex items-center justify-center gap-1.5">
                {(matchState === 'FIGHTING' || matchState === 'PAUSED') && !isOnlineGuestClient && (
                  <button
                    type="button"
                    onClick={togglePause}
                    className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#131316]/75 hover:bg-[#f45577] border border-white/20 text-white text-[11px] font-bold backdrop-blur-md transition-colors cursor-pointer shadow-lg"
                    title={matchState === 'PAUSED' ? 'Resume Fight' : 'Pause Fight'}
                  >
                    {matchState === 'PAUSED' ? (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                )}
                {mode === '2p' && (versusSubMode === 'local' || Boolean(duelRoom?.guestUid)) && (
                  <button
                    type="button"
                    id="sf-stage-quick-chat-toggle"
                    onClick={() => setShowStageQuickChat((v) => !v)}
                    className={`pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold backdrop-blur-md transition-colors cursor-pointer shadow-lg ${
                      showStageQuickChat
                        ? 'bg-[#7c4dff] border-[#a78bfa] text-white'
                        : 'bg-[#131316]/75 hover:bg-[#7c4dff] border-white/20 text-white'
                    }`}
                    title="Quick Chat & Reactions"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>React</span>
                  </button>
                )}
              </div>

              {mode === '2p' && showStageQuickChat && (
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 px-2.5 py-1.5 rounded-2xl bg-[#15161f]/92 border border-[#34374a] backdrop-blur-md shadow-2xl max-w-full">
                  {QUICK_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => void sendQuickChatOrReaction(emoji, 'reaction')}
                      className="w-7 h-7 rounded-lg bg-[#222434] hover:bg-[#31344a] text-sm inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                    >
                      {emoji}
                    </button>
                  ))}
                  {(['GG!', 'Nice combo!', 'Rematch?'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => void sendQuickChatOrReaction(preset, 'chat')}
                      className="px-2 py-1 rounded-lg bg-[#222434] hover:bg-[#7c4dff] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Small Bottom-Right Signature */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-1.5 right-3 z-10 font-signature text-lg sm:text-xl leading-none text-white/75 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]"
          >
            Aman
          </div>

          {/* Ultra-Compact & Transparent Hero Card on Inline Title Menu */}
          {isInlineTitle && (
            <div className="absolute inset-0 p-2 sm:p-2.5 flex items-end justify-start z-10 pointer-events-none">
              <div className="pointer-events-auto max-w-[152px] sm:max-w-[168px] rounded-[13px] bg-[#f45577]/20 backdrop-blur-[2px] border border-white/25 p-2 shadow-[0_8px_22px_rgba(0,0,0,0.3)] text-left space-y-1">
                <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-white/90 leading-none">
                  #LIVE STAGE
                </div>
                <h3 className="text-[11px] font-extrabold text-white leading-[1.2] tracking-tight drop-shadow">
                  Fight live 1v1 arena battles anywhere
                </h3>
                <div className="pt-0.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={startMatch}
                    id="start-street-fighter-btn"
                    className="min-h-[26px] px-2.5 py-0.5 rounded-full bg-white/95 hover:bg-white text-[#131316] font-extrabold text-[10px] inline-flex items-center gap-1 transition-transform hover:scale-105 cursor-pointer shadow whitespace-nowrap"
                  >
                    <Swords className="w-2.5 h-2.5 text-[#f45577]" />
                    <span>Fight Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={openControlsCustomizer}
                    className="min-h-[26px] px-2 py-0.5 rounded-full bg-black/30 hover:bg-black/50 border border-white/25 text-white font-semibold text-[10px] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isMobileOrTablet ? (
                      <SlidersHorizontal className="w-2.5 h-2.5" />
                    ) : (
                      <Keyboard className="w-2.5 h-2.5" />
                    )}
                    <span>Keys</span>
                  </button>
                </div>
              </div>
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
          {isMobileOrTablet && isEffectiveLandscape && isActiveCombat && showTouchOverlay && (
            <div
              className={`absolute inset-x-0 bottom-0 p-3 sm:p-5 flex items-end justify-between pointer-events-none z-20 ${
                useSingleTouchPad && touchPrefs.swapSides ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {useSingleTouchPad ? (
                <>
                  {/* Movement Thumb Zone: Virtual Joystick + Guard */}
                  <div className="flex items-end gap-2.5 sm:gap-4 pointer-events-auto">
                    <VirtualJoystick
                      size={Math.round((isPhoneViewport ? 104 : 124) * joystickScale)}
                      label={isOnline2P ? `P${myTouchPlayer}` : 'MOVE'}
                      accentClass={isOnlineGuestClient ? 'border-amber-400/80' : 'border-zinc-500/80'}
                      rotated90={isCssAutoLandscape}
                      onDirectionChange={(dirs) => handleJoystick(myTouchPlayer, dirs)}
                    />
                    <button
                      type="button"
                      {...bindHold(myTouchPlayer === 2 ? 'touch_p2_guard' : 'touch_p1_guard')}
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
                        fireTouchAttack(myTouchPlayer, 'special');
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      className={`${actionBtnSizeClass} rounded-full border-2 font-mono font-bold flex flex-col items-center justify-center backdrop-blur-sm touch-none select-none active:scale-90 transition-transform shadow-lg ${
                        myTouchEnergy >= 25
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
                        fireTouchAttack(myTouchPlayer, 'super');
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      disabled={myTouchEnergy < MAX_ENERGY}
                      className={`${actionBtnSizeClass} rounded-full border-2 font-mono font-extrabold flex flex-col items-center justify-center backdrop-blur-sm touch-none select-none active:scale-90 transition-transform shadow-lg ${
                        myTouchEnergy >= MAX_ENERGY
                          ? 'bg-white/95 border-amber-400 text-black shadow-amber-400/40'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-600'
                      }`}
                      aria-label="Super Finisher"
                    >
                      <Flame className="w-4 h-4" />
                      <span>{myTouchEnergy >= MAX_ENERGY ? 'SUPER' : `${myTouchEnergy}%`}</span>
                    </button>

                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        fireTouchAttack(myTouchPlayer, 'punch');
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
                        fireTouchAttack(myTouchPlayer, 'kick');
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
                      rotated90={isCssAutoLandscape}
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
                      rotated90={isCssAutoLandscape}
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
                  {mode === '2p' && renderOnlineRoomPanel(true)}
                </div>

                {/* Fighter Selection Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  <div className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-2">
                    <div className="text-[11px] font-mono text-zinc-400 truncate">
                      Player 1: <span className="text-white font-semibold">{p1Preset.name}</span> · {p1Preset.style}
                      {isOnlineGuestClient ? ' (Host)' : ''}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {FIGHTERS.map((f, idx) => (
                        <button
                          key={f.id}
                          type="button"
                          disabled={isOnlineGuestClient}
                          onClick={() => setP1Choice(idx)}
                          className={`min-h-[68px] py-1.5 px-1 rounded-xl text-[11px] font-mono border transition-colors flex flex-col items-center gap-1 ${
                            p1Choice === idx
                              ? 'bg-[#251822] text-white border-[#f45577] font-bold ring-1 ring-[#f45577]/50'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                          } ${isOnlineGuestClient ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <FighterFaceLogo fighter={f.name} className="w-11 h-11 rounded-xl" />
                          <span>{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-2">
                    <div className="text-[11px] font-mono text-zinc-400 truncate">
                      {mode === 'cpu' ? 'CPU' : 'Player 2'}:{' '}
                      <span className="text-white font-semibold">{p2Preset.name}</span> · {p2Preset.style}
                      {isOnline2P && onlineRole === 'host' && duelRoom ? ' (Friend)' : ''}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {FIGHTERS.map((f, idx) => (
                        <button
                          key={f.id}
                          type="button"
                          disabled={isOnline2P && onlineRole === 'host' && Boolean(duelRoom)}
                          onClick={() => setP2Choice(idx)}
                          className={`min-h-[68px] py-1.5 px-1 rounded-xl text-[11px] font-mono border transition-colors flex flex-col items-center gap-1 ${
                            p2Choice === idx
                              ? 'bg-[#1d192b] text-white border-[#7c4dff] font-bold ring-1 ring-[#7c4dff]/50'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                          } ${
                            isOnline2P && onlineRole === 'host' && Boolean(duelRoom)
                              ? 'opacity-65 cursor-not-allowed'
                              : 'cursor-pointer'
                          }`}
                        >
                          <FighterFaceLogo fighter={f.name} className="w-11 h-11 rounded-xl" />
                          <span>{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Start Fight CTA + Leaderboard + Customize Keys */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {!isOnlineGuestClient && (
                    <button
                      type="button"
                      onClick={startMatch}
                      disabled={isOnline2P && (!duelRoom || !duelRoom.guestUid)}
                      className="min-h-[44px] px-6 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-bold text-xs font-mono inline-flex items-center gap-2 transition-colors cursor-pointer shadow-lg whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Swords className="w-4 h-4" />
                      <span>
                        {isOnline2P
                          ? duelRoom?.guestUid
                            ? 'Start Online Fight'
                            : 'Need Friend Code First'
                          : 'Start Fight'}
                      </span>
                    </button>
                  )}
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
            <div
              id="street-clash-paused-overlay"
              className="absolute inset-0 bg-black/78 backdrop-blur-sm flex items-center justify-center z-30 p-4"
            >
              <div className="animate-victory-popup w-full max-w-sm rounded-[24px] bg-[#181920]/96 border border-[#2d3040] p-5 text-center space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.75)]">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f45577]/15 border border-[#f45577]/40 text-[#ff7d99] text-[10px] font-bold uppercase tracking-[0.18em]">
                    <Pause className="w-3 h-3" />
                    <span>Match Paused</span>
                  </div>
                  <h4 className="text-2xl font-extrabold text-white tracking-tight">Game Paused</h4>
                  <p className="text-xs text-[#9b9ca6]">
                    {p1Preset.name} vs {p2Preset.name} · Round {hud.round}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {isOnlineGuestClient ? (
                    <>
                      <span className="px-4 py-2 rounded-full bg-[#242632] border border-[#34374a] text-amber-300 font-bold text-xs">
                        Host Paused the Match
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleLeaveDuelRoom()}
                        className="min-h-[42px] px-4 py-2 rounded-full bg-[#26181e] hover:bg-[#381f29] border border-[#f45577]/40 text-[#ff8aa3] font-semibold text-xs cursor-pointer"
                      >
                        Leave Room
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={togglePause}
                        className="min-h-[42px] px-5 py-2 rounded-full bg-[#f45577] hover:bg-[#ff6687] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-[0_8px_24px_rgba(244,85,119,0.38)]"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Resume Fight</span>
                      </button>
                      <button
                        type="button"
                        onClick={startMatch}
                        className="min-h-[42px] px-4 py-2 rounded-full bg-[#242632] hover:bg-[#2f3242] border border-[#34374a] text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restart</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 border-t border-[#262836]">
                  <button
                    type="button"
                    onClick={openLeaderboard}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#131316] border border-[#282a36] text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Leaderboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={openControlsCustomizer}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#131316] border border-[#282a36] text-[#d2d4df] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    <span>Keys</span>
                  </button>
                  {!isOnlineGuestClient && (
                    <button
                      type="button"
                      onClick={returnHostToLobby}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#131316] border border-[#282a36] text-[#d2d4df] text-xs font-semibold cursor-pointer"
                    >
                      {isOnline2P ? 'Room Lobby' : 'Arena Menu'}
                    </button>
                  )}
                  {isFullscreen && (
                    <button
                      type="button"
                      onClick={() => void exitFullscreen()}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#131316] border border-[#282a36] text-[#d2d4df] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Exit Fullscreen</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Animated Victory / Match Over Popup */}
          {matchState === 'MATCH_OVER' && !showLeaderboardModal && (
            <div
              id="street-clash-victory-popup"
              className="absolute inset-0 bg-black/82 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-5 text-center z-30 overflow-y-auto"
            >
              {(() => {
                const isP2WinIn2P = mode === '2p' && hud.matchWinner === 'P2';
                const playerWon = isOnline2P
                  ? (onlineRole === 'guest' ? hud.matchWinner === 'P2' : hud.matchWinner === 'P1')
                  : hud.matchWinner === 'P1' || isP2WinIn2P;
                const winnerTag =
                  isOnline2P && duelRoom
                    ? hud.matchWinner === 'P2'
                      ? duelRoom.guestName || 'Player 2'
                      : duelRoom.hostName || 'Player 1'
                    : isP2WinIn2P
                    ? 'Player 2'
                    : 'Player 1';
                const winningFighter = hud.matchWinner === 'P2' ? p2Preset : p1Preset;
                const popupBadgeText =
                  mode === '2p'
                    ? `${winnerTag.toUpperCase()} VICTORY!`
                    : playerWon
                    ? 'VICTORY!'
                    : 'DEFEAT · CPU WINS';
                return (
                  <div
                    className={`animate-victory-popup w-full max-w-md rounded-[24px] bg-[#181920]/96 border p-4 sm:p-5 space-y-3.5 my-auto shadow-[0_24px_70px_rgba(0,0,0,0.8)] ${
                      playerWon
                        ? 'border-[#f59e0b]/65 shadow-[0_0_50px_rgba(245,158,11,0.22)]'
                        : 'border-[#f45577]/55 shadow-[0_0_45px_rgba(244,85,119,0.2)]'
                    }`}
                  >
                    {/* Victory / Defeat Header with Big Winner Character Face Logo */}
                    <div className="flex flex-col items-center space-y-2">
                      <div
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.2em] ${
                          playerWon
                            ? 'bg-gradient-to-r from-[#f59e0b] to-[#f45577] text-white shadow-[0_6px_20px_rgba(245,158,11,0.35)]'
                            : 'bg-[#f45577]/20 border border-[#f45577]/60 text-[#ff8aa3]'
                        }`}
                      >
                        {playerWon ? <Crown className="w-3.5 h-3.5" /> : <Trophy className="w-3.5 h-3.5" />}
                        <span>{popupBadgeText}</span>
                      </div>

                      <div className="relative">
                        <FighterFaceLogo
                          fighter={winningFighter.name}
                          className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 shadow-xl ${
                            playerWon ? 'border-[#f59e0b]' : 'border-[#f45577]'
                          }`}
                        />
                        <span
                          className={`absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center shadow-md ${
                            playerWon ? 'bg-[#f59e0b] text-[#131316]' : 'bg-[#f45577] text-white'
                          }`}
                        >
                          <Trophy className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      <div>
                        <div className="text-xl sm:text-2xl font-extrabold text-white leading-tight tracking-tight">
                          {hud.bannerText}
                        </div>
                        <div className="mt-1 flex items-center justify-center gap-2 flex-wrap">
                          <span className="text-[11px] text-[#9b9ca6]">
                            Stage: {selectedArena.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (!soundEnabled) {
                                onToggleSound();
                              } else if (isVictorySongPlaying) {
                                stopVictorySong();
                              } else {
                                playVictorySong(playerWon);
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                              isVictorySongPlaying
                                ? 'bg-[#f45577]/20 border-[#f45577]/60 text-[#ff8aa3]'
                                : 'bg-[#242632] border-[#34374a] text-[#d2d4df] hover:text-white'
                            }`}
                          >
                            <Music className="w-3 h-3" />
                            <span>
                              {!soundEnabled
                                ? 'Unmute Song'
                                : isVictorySongPlaying
                                ? 'Victory Song Playing'
                                : 'Replay Victory Song'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Match Stats Summary Pills */}
                      <div className="grid grid-cols-3 gap-2 w-full pt-0.5 tabular-nums">
                        <div className="rounded-xl bg-[#131316] border border-[#272834] px-2.5 py-1.5">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-[#7c7e8c]">
                            Rounds
                          </div>
                          <div className="text-xs sm:text-sm font-extrabold text-white">
                            {hud.p1Wins} – {hud.p2Wins}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#131316] border border-[#272834] px-2.5 py-1.5">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-[#7c7e8c]">
                            Score
                          </div>
                          <div className="text-xs sm:text-sm font-extrabold text-amber-400">
                            {hud.winnerScore.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#131316] border border-[#272834] px-2.5 py-1.5">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-[#7c7e8c]">
                            Max Combo
                          </div>
                          <div className="text-xs sm:text-sm font-extrabold text-[#f45577]">
                            {hud.winnerMaxCombo}x
                          </div>
                        </div>
                      </div>
                    </div>

                    {scoreSubmitted ? (
                      <div
                        className={`p-3 rounded-xl bg-[#131316] border text-xs font-mono space-y-2 ${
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
                        className="p-3 rounded-xl bg-[#131316] border border-[#272834] space-y-2 text-left"
                      >
                        <label
                          htmlFor="sf-leaderboard-name-input"
                          className="block text-[11px] font-semibold text-[#d2d4df]"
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
                            className="sf-dark-input flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1b1c22] border border-[#323444] text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-[#f45577]"
                          />
                          <button
                            type="submit"
                            disabled={isPublishingGlobal}
                            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            <span>{isPublishingGlobal ? 'Saving...' : 'Save Score'}</span>
                          </button>
                        </div>
                      </form>
                    )}

                    {mode === '2p' && (versusSubMode === 'local' || Boolean(duelRoom?.guestUid)) && (
                      <div className="p-2.5 rounded-xl bg-[#131316] border border-[#272834] space-y-2 text-left">
                        {isOnline2P && !isOnlineGuestClient && rematchRequestedFromGuest && (
                          <div className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 animate-pulse">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Friend wants an instant rematch!</span>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => void sendQuickChatOrReaction(emoji, 'reaction')}
                                className="w-7 h-7 rounded-lg bg-[#1d1f2a] hover:bg-[#2a2d3e] hover:scale-110 border border-[#323549] text-sm inline-flex items-center justify-center transition-transform cursor-pointer"
                                title={`Send ${emoji}`}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {(['GG!', 'Nice combo!', 'Rematch?', 'One more!'] as const).map(
                              (phrase) => (
                                <button
                                  key={phrase}
                                  type="button"
                                  onClick={() => void sendQuickChatOrReaction(phrase, 'chat')}
                                  className="px-2 py-1 rounded-lg bg-[#1d1f2a] hover:bg-[#2a2d3e] border border-[#323549] text-[10px] font-semibold text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  {phrase}
                                </button>
                              )
                            )}
                          </div>
                        </div>
                        {isOnline2P && duelRoom?.guestUid && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void sendQuickChatOrReaction(quickChatInput, 'chat');
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={quickChatInput}
                              onChange={(e) => setQuickChatInput(e.target.value.slice(0, 48))}
                              maxLength={48}
                              placeholder="Quick message..."
                              aria-label="Send post-match quick message"
                              className="sf-dark-input flex-1 min-w-0 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#1b1c24] border border-[#303244] text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-[#7c4dff]"
                            />
                            <button
                              type="submit"
                              disabled={!quickChatInput.trim()}
                              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#7c4dff] hover:bg-[#8d64ff] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 whitespace-nowrap"
                            >
                              <Send className="w-3 h-3" />
                              <span>Send</span>
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {isOnlineGuestClient ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleGuestRequestRematch()}
                            disabled={guestRematchSent}
                            className={`min-h-[40px] px-4 py-2 rounded-full font-bold text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                              guestRematchSent
                                ? 'bg-amber-500/20 border border-amber-400/50 text-amber-300 cursor-default'
                                : 'bg-[#7c4dff] hover:bg-[#8d64ff] text-white cursor-pointer shadow-[0_8px_24px_rgba(124,77,255,0.35)]'
                            }`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>
                              {guestRematchSent ? 'Rematch Requested ✓' : 'Request Instant Rematch'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleLeaveDuelRoom()}
                            className="min-h-[40px] px-4 py-2 rounded-full bg-[#26181e] hover:bg-[#381f29] border border-[#f45577]/40 text-[#ff8aa3] font-semibold text-xs cursor-pointer"
                          >
                            Leave Room
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={startMatch}
                            className={`min-h-[40px] px-5 py-2 rounded-full text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-all ${
                              isOnline2P && rematchRequestedFromGuest
                                ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-[0_0_26px_rgba(245,158,11,0.5)] animate-pulse'
                                : 'bg-[#f45577] hover:bg-[#ff6687] shadow-[0_8px_24px_rgba(244,85,119,0.35)]'
                            }`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>
                              {isOnline2P
                                ? rematchRequestedFromGuest
                                  ? 'Accept Instant Rematch'
                                  : 'Instant Rematch'
                                : mode === '2p'
                                ? 'Instant Rematch'
                                : 'Play Again'}
                            </span>
                          </button>
                          {mode === '2p' && versusSubMode === 'local' && (
                            <button
                              type="button"
                              onClick={swapSidesAndRematch}
                              className="min-h-[40px] px-3.5 py-2 rounded-full bg-[#242632] hover:bg-[#2f3242] border border-[#323446] text-sky-300 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              title="Swap Player 1 and Player 2 fighters and start an instant rematch"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              <span>Swap &amp; Rematch</span>
                            </button>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={openLeaderboard}
                        className="min-h-[40px] px-4 py-2 rounded-full bg-[#242632] hover:bg-[#2f3242] border border-[#323446] text-amber-300 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Leaderboard</span>
                      </button>
                      {!isOnlineGuestClient && (
                        <button
                          type="button"
                          onClick={returnHostToLobby}
                          className="min-h-[40px] px-4 py-2 rounded-full bg-[#242632] hover:bg-[#2f3242] border border-[#323446] text-[#d2d4df] font-semibold text-xs cursor-pointer"
                        >
                          {isOnline2P ? 'Room Lobby' : 'Arena Menu'}
                        </button>
                      )}
                      {isFullscreen && (
                        <button
                          type="button"
                          onClick={() => void exitFullscreen()}
                          className="min-h-[40px] px-3.5 py-2 rounded-full bg-[#242632] hover:bg-[#2f3242] border border-[#323446] text-zinc-300 text-xs inline-flex items-center gap-1.5 cursor-pointer"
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

        {/* Inline Match Setup moved below Top Hero Row to match Reference Dashboard Layout */}

        {/* Fullscreen Portrait Handheld Controller Deck (only shown if player manually exits auto-landscape) */}
        {isMobileOrTablet && isFullscreen && !isEffectiveLandscape && (
          <div className="px-4 py-4 pb-6 bg-zinc-950 border-t border-zinc-900 shrink-0 space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
              <span>Handheld Touch Deck</span>
              <button
                type="button"
                onClick={() => {
                  setPreferPortraitMode(false);
                  void attemptLandscapeLock();
                }}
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
                  label={isOnline2P ? `P${myTouchPlayer}` : 'MOVE'}
                  accentClass={isOnlineGuestClient ? 'border-amber-400' : 'border-zinc-600'}
                  onDirectionChange={(dirs) => handleJoystick(myTouchPlayer, dirs)}
                />
                <button
                  type="button"
                  {...bindHold(myTouchPlayer === 2 ? 'touch_p2_guard' : 'touch_p1_guard')}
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
                    fireTouchAttack(myTouchPlayer, 'special');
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
                    fireTouchAttack(myTouchPlayer, 'super');
                  }}
                  disabled={myTouchEnergy < MAX_ENERGY}
                  className={`w-[64px] h-[64px] rounded-full border-2 font-mono text-xs font-extrabold flex flex-col items-center justify-center touch-none select-none active:scale-90 transition-transform ${
                    myTouchEnergy >= MAX_ENERGY
                      ? 'bg-white border-amber-400 text-black'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-600'
                  }`}
                >
                  <Flame className="w-4 h-4" />
                  <span>{myTouchEnergy >= MAX_ENERGY ? 'SUPER' : `${myTouchEnergy}%`}</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    fireTouchAttack(myTouchPlayer, 'punch');
                  }}
                  className="w-[64px] h-[64px] rounded-full bg-zinc-900 active:bg-white active:text-black border-2 border-zinc-300 text-white font-mono text-xs font-extrabold flex items-center justify-center touch-none select-none active:scale-90 transition-transform"
                >
                  PUNCH
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    fireTouchAttack(myTouchPlayer, 'kick');
                  }}
                  className="w-[64px] h-[64px] rounded-full bg-amber-950/90 active:bg-amber-400 active:text-black border-2 border-amber-400 text-amber-200 font-mono text-xs font-extrabold flex items-center justify-center touch-none select-none active:scale-90 transition-transform"
                >
                  KICK
                </button>
              </div>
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
                {(matchState === 'FIGHTING' || matchState === 'PAUSED') && (
                  <button
                    type="button"
                    onClick={togglePause}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#f45577] hover:bg-[#ff6687] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {matchState === 'PAUSED' ? (
                      <>
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={openControlsCustomizer}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-mono font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Keyboard className="w-3.5 h-3.5 text-amber-400" />
                  <span>Customize Keys</span>
                </button>
                <span className="text-[11px] font-mono text-zinc-400">
                  P / Esc Pause · Hold away to auto-block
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

        {/* Right Column: Reference "Top Streamer" Style Top Fighters Leaderboard Panel */}
        {!isFullscreen && (
          <div
            id="street-fighter-leaderboard-card"
            className="lg:col-span-4 rounded-[24px] bg-[#1b1c22] border border-[#272832] p-4 sm:p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3.5">
              {/* Top Fighters Header + Compact Global/Device Toggle */}
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  Top Fighters
                </h4>
                <div className="inline-flex bg-[#131316] p-0.5 rounded-full border border-[#272832] text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setLeaderboardScope('global')}
                    className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                      leaderboardScope === 'global'
                        ? 'bg-[#f45577] text-white'
                        : 'text-[#8a8b99] hover:text-white'
                    }`}
                  >
                    Global
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderboardScope('local')}
                    className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                      leaderboardScope === 'local'
                        ? 'bg-[#f45577] text-white'
                        : 'text-[#8a8b99] hover:text-white'
                    }`}
                  >
                    Device
                  </button>
                </div>
              </div>

              {/* Ranked Top Fighters Rows (Mirrors Top Streamer Card Anatomy) */}
              {leaderboardScope === 'global' && globalLoading ? (
                <p className="text-xs text-[#8a8b99] py-6 text-center">
                  Syncing live fighter rankings...
                </p>
              ) : activeLeaderboard.length === 0 ? (
                <div className="py-6 text-center space-y-2 rounded-2xl bg-[#15151a] border border-[#24252f] px-3">
                  <Crown className="w-6 h-6 text-[#f59e0b] mx-auto" />
                  <p className="text-xs text-[#c5c7d2] font-semibold">
                    Claim the #1 Fighter Crown
                  </p>
                  <p className="text-[11px] text-[#7c7e8c]">
                    Finish a 1v1 match and save your score to appear on the board.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                  {activeLeaderboard.slice(0, 5).map((entry, idx) => {
                    const rank = idx + 1;
                    const isCurrentUser =
                      Boolean(authUser?.uid) && entry.authorId === authUser?.uid;
                    const avatarColor = getFighterAvatarBg(entry.fighter);
                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl transition-colors ${
                          savedEntryId === entry.id || isCurrentUser
                            ? 'bg-[#f45577]/12 border border-[#f45577]/35'
                            : 'bg-[#15151a] border border-transparent hover:border-[#2a2c38]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-6 flex items-center justify-center shrink-0 tabular-nums">
                            {rank === 1 ? (
                              <Crown className="w-4 h-4 text-[#f59e0b]" />
                            ) : (
                              <span
                                className={`text-xs font-bold ${
                                  rank <= 3 ? 'text-[#c8c9d4]' : 'text-[#6c6d7a]'
                                }`}
                              >
                                {String(rank).padStart(2, '0')}
                              </span>
                            )}
                          </div>

                          {isCurrentUser && authUser?.photoURL ? (
                            <div
                              className="w-11 h-11 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 border-2 border-[#313344]"
                              style={{ backgroundColor: avatarColor }}
                            >
                              <img
                                src={authUser.photoURL}
                                alt={entry.playerName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <FighterFaceLogo
                              fighter={entry.fighter}
                              className="w-11 h-11 rounded-2xl border-2 border-[#313344]"
                            />
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                {entry.playerName}
                              </span>
                              <BadgeCheck className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
                            </div>
                            <div className="text-[11px] text-[#8a8b99] tabular-nums truncate">
                              {entry.score.toLocaleString()} PTS · {entry.roundsRecord}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap ${getFighterBadgeTone(
                            entry.fighter
                          )}`}
                        >
                          {entry.fighter}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Personal High Score Strip */}
            <div className="pt-3 border-t border-[#262732] flex items-center justify-between gap-2.5 text-[11px] text-[#9b9ca6] tabular-nums">
              <div className="flex items-center gap-2.5 min-w-0">
                {authUser?.photoURL ? (
                  <div className="w-10 h-10 rounded-2xl overflow-hidden border border-[#f45577]/70 bg-[#242530] shrink-0">
                    <img
                      src={authUser.photoURL}
                      alt="Personal High Score Avatar"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <FighterFaceLogo
                    fighter={p1Preset.name}
                    className="w-10 h-10 rounded-2xl border border-[#f45577]/70"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#f45577] leading-none">
                    Your Best
                  </div>
                  <div className="text-xs font-extrabold text-white truncate mt-0.5">
                    {matchRecord.bestScore.toLocaleString()} PTS
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div>
                  <strong className="text-[#2dd48f]">{matchRecord.wins}W</strong>
                  {' · '}
                  <strong className="text-[#f45577]">{matchRecord.losses}L</strong>
                </div>
                <div className="text-[10px] text-[#8a8b99]">
                  Max Combo <strong className="text-white">{matchRecord.bestCombo}x</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reference-Style "TRENDING / #Battle Arena Stages" + "Pick Your Fighters" Sections */}
      {isInlineTitle && (
        <div className="space-y-6">
          {/* Battle Arena Stages Section (Mirrors TRENDING / #Play With Valorant + 3 Streaming Cards) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7c7e8c]">
                  TRENDING
                </div>
                <h4 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5">
                  #Battle Arena Stages
                </h4>
              </div>

              <button
                type="button"
                onClick={openLeaderboard}
                className="text-xs font-bold text-[#f45577] hover:text-[#ff7d99] transition-colors cursor-pointer"
              >
                View All
              </button>
            </div>

            {/* Coral-Underlined Mode Tabs (Left) + Dark Filter-Style Difficulty Switcher (Right) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#24252f] pb-3">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setMode('cpu')}
                  className={`relative pb-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'cpu' ? 'text-[#f45577]' : 'text-[#7c7e8c] hover:text-white'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>1P vs CPU</span>
                  {mode === 'cpu' && (
                    <span className="absolute inset-x-0 -bottom-[13px] h-[2px] rounded-full bg-[#f45577]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('2p')}
                  className={`relative pb-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    mode === '2p' ? 'text-[#f45577]' : 'text-[#7c7e8c] hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>2P Versus</span>
                  {mode === '2p' && (
                    <span className="absolute inset-x-0 -bottom-[13px] h-[2px] rounded-full bg-[#f45577]" />
                  )}
                </button>
              </div>

              {mode === 'cpu' && (
                <div className="inline-flex items-center gap-1 bg-[#1b1c22] p-1 rounded-xl border border-[#272832] text-xs">
                  {(['rookie', 'fighter', 'master'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`px-3 py-1.5 rounded-lg capitalize font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        difficulty === lvl
                          ? 'bg-[#2a2c38] text-white'
                          : 'text-[#8a8b99] hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {mode === '2p' && renderOnlineRoomPanel(false)}

            {/* 3-Column Original In-Game Map Background Screenshot Cards + Simple Theme Logo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {ARENAS.map((arena, idx) => {
                const isSelected = arenaChoice === arena.id;
                const snapshotUrl = arenaSnapshots[arena.id];
                return (
                  <button
                    key={arena.id}
                    type="button"
                    disabled={isOnlineGuestClient}
                    onClick={() => setArenaChoice(arena.id)}
                    className={`group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f45577] rounded-2xl transition-all ${
                      isOnlineGuestClient ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    {/* Live-Captured Screenshot of the Original In-Game Map Background */}
                    <div
                      className={`relative aspect-[16/10] w-full rounded-2xl bg-gradient-to-br ${arena.swatch} overflow-hidden transition-all duration-200 ${
                        isSelected
                          ? 'ring-2 ring-[#f45577] shadow-[0_14px_32px_rgba(244,85,119,0.24)]'
                          : 'ring-1 ring-[#272832] group-hover:ring-[#43465c]'
                      }`}
                    >
                      {snapshotUrl && (
                        <img
                          src={snapshotUrl}
                          alt={`${arena.name} in-game stage background`}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <span
                        className={`absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold text-white shadow-md ${
                          isSelected ? 'bg-[#f45577]' : 'bg-[#131316]/80 border border-white/15'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Active</span>
                          </>
                        ) : (
                          <span>Stage 0{idx + 1}</span>
                        )}
                      </span>
                    </div>

                    {/* Clean Simple Row: Original Background Theme Logo + Map Details (No Character Logo) */}
                    <div className="mt-3 flex items-center gap-3 px-0.5">
                      <ArenaThemeLogo
                        arenaId={arena.id}
                        className={`w-10 h-10 rounded-xl border-2 shadow-sm ${
                          isSelected ? 'border-[#f45577]' : 'border-[#2c2e3d]'
                        }`}
                      />

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f45577] text-white text-[10px] font-bold leading-none shrink-0 whitespace-nowrap">
                            {arena.stageTag}
                          </span>
                          <span className="text-[10px] font-semibold text-[#8a8b99]">
                            Stage 0{idx + 1}
                          </span>
                        </div>
                        <div
                          className={`text-sm font-extrabold leading-snug truncate transition-colors ${
                            isSelected
                              ? 'text-white'
                              : 'text-[#f1f2f7] group-hover:text-[#ff859f]'
                          }`}
                        >
                          {arena.name}
                        </div>
                        <div className="text-[11px] font-medium text-[#7c7e8c] truncate">
                          {arena.subtitle}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fighter Roster Section with Enlarged Character Face Logos */}
          <div className="space-y-3.5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7c7e8c]">
                FIGHTER ROSTER
              </div>
              <h4 className="text-lg sm:text-xl font-extrabold text-white tracking-tight mt-0.5">
                Pick Your Fighters
              </h4>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Player 1 Roster Card */}
              <div className="p-4 sm:p-5 rounded-[22px] bg-[#1b1c22] border border-[#272832] space-y-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#9b9ca6]">
                    Player 1{isOnline2P && duelRoom ? ` (${duelRoom.hostName})` : ''}:{' '}
                    <strong className="text-white font-bold">{p1Preset.name}</strong> · {p1Preset.style}
                  </span>
                  <span className="text-[11px] font-bold text-[#f45577] truncate">
                    {isOnlineGuestClient ? 'Host Controls' : p1Preset.specialName}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {FIGHTERS.map((f, idx) => {
                    const active = p1Choice === idx;
                    const spdPct = Math.round(((f.speed - 3.2) / 2.2) * 100);
                    const pwrPct = Math.round(((f.power - 0.75) / 0.5) * 100);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={isOnlineGuestClient}
                        onClick={() => setP1Choice(idx)}
                        className={`p-3 rounded-2xl border text-left transition-all space-y-2.5 ${
                          active
                            ? 'bg-[#231922] border-[#f45577] ring-1 ring-[#f45577]/40 text-white'
                            : 'bg-[#15151a] border-[#272832] text-[#c8cad6] hover:border-[#3e4054]'
                        } ${isOnlineGuestClient ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div className="flex flex-col items-center text-center gap-1.5">
                          <FighterFaceLogo
                            fighter={f.name}
                            className={`w-16 h-16 rounded-2xl border-2 shadow-md transition-transform ${
                              active
                                ? 'border-[#f45577] scale-105'
                                : 'border-[#2c2e3d] group-hover:scale-105'
                            }`}
                          />
                          <div>
                            <div className="text-xs font-extrabold text-white leading-tight">
                              {f.name}
                            </div>
                            <div className="text-[10px] text-[#8a8b99] truncate max-w-[110px]">
                              {f.style}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center gap-1.5 text-[9px] font-bold text-[#7c7e8c]">
                            <span className="w-6">SPD</span>
                            <div className="flex-1 h-1 rounded-full bg-[#272834] overflow-hidden">
                              <div
                                className="h-full bg-[#7c4dff]"
                                style={{ width: `${Math.min(100, Math.max(25, spdPct))}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[9px] font-bold text-[#7c7e8c]">
                            <span className="w-6">PWR</span>
                            <div className="flex-1 h-1 rounded-full bg-[#272834] overflow-hidden">
                              <div
                                className="h-full bg-[#f45577]"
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

              {/* CPU / Player 2 Roster Card */}
              <div className="p-4 sm:p-5 rounded-[22px] bg-[#1b1c22] border border-[#272832] space-y-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#9b9ca6]">
                    {mode === 'cpu'
                      ? 'CPU Opponent'
                      : isOnline2P && duelRoom?.guestName
                      ? `Player 2 (${duelRoom.guestName})`
                      : 'Player 2'}
                    :{' '}
                    <strong className="text-white font-bold">{p2Preset.name}</strong> · {p2Preset.style}
                  </span>
                  <span className="text-[11px] font-bold text-[#a78bfa] truncate">
                    {isOnline2P && onlineRole === 'host' && duelRoom
                      ? "Friend's Pick"
                      : p2Preset.specialName}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {FIGHTERS.map((f, idx) => {
                    const active = p2Choice === idx;
                    const spdPct = Math.round(((f.speed - 3.2) / 2.2) * 100);
                    const pwrPct = Math.round(((f.power - 0.75) / 0.5) * 100);
                    const lockP2 = isOnline2P && onlineRole === 'host' && Boolean(duelRoom);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={lockP2}
                        onClick={() => setP2Choice(idx)}
                        className={`p-3 rounded-2xl border text-left transition-all space-y-2.5 ${
                          active
                            ? 'bg-[#1d192b] border-[#7c4dff] ring-1 ring-[#7c4dff]/45 text-white'
                            : 'bg-[#15151a] border-[#272832] text-[#c8cad6] hover:border-[#3e4054]'
                        } ${lockP2 ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div className="flex flex-col items-center text-center gap-1.5">
                          <FighterFaceLogo
                            fighter={f.name}
                            className={`w-16 h-16 rounded-2xl border-2 shadow-md transition-transform ${
                              active
                                ? 'border-[#7c4dff] scale-105'
                                : 'border-[#2c2e3d] group-hover:scale-105'
                            }`}
                          />
                          <div>
                            <div className="text-xs font-extrabold text-white leading-tight">
                              {f.name}
                            </div>
                            <div className="text-[10px] text-[#8a8b99] truncate max-w-[110px]">
                              {f.style}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center gap-1.5 text-[9px] font-bold text-[#7c7e8c]">
                            <span className="w-6">SPD</span>
                            <div className="flex-1 h-1 rounded-full bg-[#272834] overflow-hidden">
                              <div
                                className="h-full bg-[#7c4dff]"
                                style={{ width: `${Math.min(100, Math.max(25, spdPct))}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[9px] font-bold text-[#7c7e8c]">
                            <span className="w-6">PWR</span>
                            <div className="flex-1 h-1 rounded-full bg-[#272834] overflow-hidden">
                              <div
                                className="h-full bg-[#f45577]"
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
        </div>
      )}
    </div>
  );
};
