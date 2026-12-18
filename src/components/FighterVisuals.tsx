import React, { useState } from 'react';
import type { ArenaMusicId } from '../utils/arenaMusic';
import dragonKingKenjiArt from '../assets/images/fighter_dragon_king_kenji_1796471502643.jpg';
import stageCnyArt from '../assets/images/stage_chinese_new_year_1796471504685.jpg';
import stageMahabharataArt from '../assets/images/stage_mahabharata_war_1796471504460.jpg';
import stageNeonDojoArt from '../assets/images/stage_neon_dojo_1796471506242.jpg';

export type PortraitArchetype = 'karate' | 'dragon_king' | 'warrior' | 'shinobi' | 'thunder_king';

const GLACIER_PEAK_BACKDROP_DATA =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 100"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#041527"/><stop offset="55%" stop-color="#0c3a5e"/><stop offset="100%" stop-color="#082f49"/></linearGradient></defs><rect width="240" height="100" fill="url(#g)"/><path d="M0 32 Q60 12 120 26 T240 20 L240 44 Q180 34 120 42 T0 38 Z" fill="#22d3ee" opacity="0.22"/><polygon points="0,100 35,48 70,74 120,28 168,72 205,45 240,100" fill="#bae6fd" opacity="0.25"/><rect y="80" width="240" height="20" fill="#0e7490"/></svg>'
  );

export const STAGE_BACKDROP_URLS: Record<ArenaMusicId, string> = {
  cny_festival: stageCnyArt,
  mahabharata: stageMahabharataArt,
  neon_dojo: stageNeonDojoArt,
  glacier_peak: GLACIER_PEAK_BACKDROP_DATA,
};

interface FighterPortraitProps {
  archetype: PortraitArchetype;
  className?: string;
}

const DragonKingFallbackSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="dk-bg" cx="50%" cy="35%" r="68%">
        <stop offset="0%" stopColor="#b91c1c" />
        <stop offset="55%" stopColor="#450a0a" />
        <stop offset="100%" stopColor="#120303" />
      </radialGradient>
      <linearGradient id="dk-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    <rect width="160" height="160" fill="url(#dk-bg)" />
    <path d="M8 140 L36 62 L62 96 L80 42 L98 96 L124 62 L152 140 Z" fill="#991b1b" opacity="0.45" />
    <path d="M16 160 L34 94 L62 110 L80 100 L98 110 L126 94 L144 160 Z" fill="#7f1d1d" stroke="#f59e0b" strokeWidth="2.8" />
    <path d="M18 128 Q34 94 60 108 L48 142 Z" fill="url(#dk-gold)" />
    <path d="M142 128 Q126 94 100 108 L112 142 Z" fill="url(#dk-gold)" />
    <path d="M48 112 L112 112 L104 160 L56 160 Z" fill="#991b1b" stroke="#fbbf24" strokeWidth="2" />
    <path d="M52 58 Q30 34 20 14 Q42 26 62 46 Z" fill="url(#dk-gold)" />
    <path d="M108 58 Q130 34 140 14 Q118 26 98 46 Z" fill="url(#dk-gold)" />
    <path d="M46 70 L36 42 L58 50 L80 20 L102 50 L124 42 L114 70 Z" fill="#facc15" />
    <ellipse cx="80" cy="76" rx="25" ry="27" fill="#eab38f" />
    <path d="M52 60 L64 46 L80 54 L96 46 L108 60 L80 64 Z" fill="url(#dk-gold)" stroke="#78350f" strokeWidth="1.5" />
    <polygon points="80,46 85,56 80,62 75,56" fill="#ef4444" />
    <polygon points="62,74 75,77 64,81" fill="#fef08a" />
    <polygon points="98,74 85,77 96,81" fill="#fef08a" />
  </svg>
);

export const FighterPortraitArt: React.FC<FighterPortraitProps> = ({
  archetype,
  className = 'w-full h-full',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (archetype === 'dragon_king') {
    if (!imgFailed) {
      return (
        <img
          src={dragonKingKenjiArt}
          alt="Kenji — Dragon King fighter portrait"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${className} object-cover object-top`}
        />
      );
    }
    return <DragonKingFallbackSvg className={className} />;
  }

  if (archetype === 'thunder_king') {
    // THOR — Lightning King (Dramatic Winged Silver Helm, Storm Cape, Electric Eyes, Glowing Mjölnir in Foreground)
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="th-bg-v2" cx="50%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="48%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <linearGradient id="th-steel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id="th-cape" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id="th-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <rect width="160" height="160" fill="url(#th-bg-v2)" />
        {/* Storm cloud glow & electric sky halo */}
        <circle cx="80" cy="64" r="56" fill="#38bdf8" opacity="0.18" />
        {/* Dramatic forked lightning bolts */}
        <polyline points="26,4 14,40 30,44 12,86 24,90 14,122" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="26,4 14,40 30,44 12,86" fill="none" stroke="#ffffff" strokeWidth="1.2" />
        <polyline points="134,6 146,42 128,48 144,88" fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="134,6 146,42 128,48 144,88" fill="none" stroke="#e0f2fe" strokeWidth="1.2" />
        {/* Flowing Royal Crimson Asgardian Cape */}
        <path d="M6 160 L28 96 L132 96 L154 160 Z" fill="url(#th-cape)" stroke="#991b1b" strokeWidth="2" />
        {/* Dark-Steel Asgardian Armor & Metallic Pauldrons */}
        <path d="M32 104 L128 104 L120 160 L40 160 Z" fill="#1e293b" stroke="#94a3b8" strokeWidth="2.5" />
        <path d="M22 114 Q36 90 58 104 L46 130 Z" fill="url(#th-steel)" stroke="#475569" strokeWidth="1.5" />
        <path d="M138 114 Q124 90 102 104 L114 130 Z" fill="url(#th-steel)" stroke="#475569" strokeWidth="1.5" />
        {/* 4 Glowing Silver Storm Discs */}
        <circle cx="58" cy="124" r="7.5" fill="url(#th-steel)" stroke="#38bdf8" strokeWidth="2" />
        <circle cx="102" cy="124" r="7.5" fill="url(#th-steel)" stroke="#38bdf8" strokeWidth="2" />
        <circle cx="62" cy="146" r="6" fill="url(#th-steel)" stroke="#38bdf8" strokeWidth="1.8" />
        <circle cx="98" cy="146" r="6" fill="url(#th-steel)" stroke="#38bdf8" strokeWidth="1.8" />
        {/* Golden Norse Mane */}
        <path d="M46 62 L38 104 L122 104 L114 62 Z" fill="url(#th-gold)" />
        {/* Heroic Jaw & Norse Beard */}
        <ellipse cx="80" cy="74" rx="23" ry="26" fill="#f1c5a2" />
        <path d="M57 79 Q80 112 103 79 L97 98 Q80 114 63 98 Z" fill="#d97706" stroke="#92400e" strokeWidth="1.2" />
        <path d="M68 85 Q80 81 92 85" stroke="#92400e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        {/* Winged Silver Asgardian Helmet */}
        <path d="M51 66 Q52 28 80 26 Q108 28 109 66 Z" fill="url(#th-steel)" stroke="#334155" strokeWidth="2" />
        <rect x="76" y="27" width="8" height="39" fill="#f8fafc" />
        <path d="M51 64 L80 71 L109 64" fill="none" stroke="#475569" strokeWidth="2.5" />
        {/* Sweeping Iconic Silver Helmet Wings */}
        <path d="M52 56 L14 26 L28 54 L18 65 L51 65 Z" fill="url(#th-steel)" stroke="#475569" strokeWidth="1.6" />
        <path d="M108 56 L146 26 L132 54 L142 65 L109 65 Z" fill="url(#th-steel)" stroke="#475569" strokeWidth="1.6" />
        {/* Blazing Electric Thunder Eyes */}
        <ellipse cx="69" cy="72" rx="6" ry="3.2" fill="#e0f2fe" />
        <ellipse cx="91" cy="72" rx="6" ry="3.2" fill="#e0f2fe" />
        <circle cx="69" cy="72" r="2.2" fill="#38bdf8" />
        <circle cx="91" cy="72" r="2.2" fill="#38bdf8" />
        {/* Crackling Mjölnir Thunder Hammer raised in foreground */}
        <g transform="translate(122, 118) rotate(-18)">
          <rect x="-4" y="10" width="8" height="32" rx="2" fill="#78350f" stroke="#451a03" strokeWidth="1.5" />
          <rect x="-20" y="-12" width="40" height="24" rx="4" fill="url(#th-steel)" stroke="#38bdf8" strokeWidth="2.4" />
          <polyline points="-3,-8 3,-1 -2,-1 4,8" fill="none" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    );
  }

  if (archetype === 'warrior') {
    // KAI — Golden Maha-Warrior (Ornate Mukut Crown, Kavacha Armor, Saffron Sun Aura)
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="kw-bg-v2" cx="50%" cy="38%" r="68%">
            <stop offset="0%" stopColor="#ea580c" />
            <stop offset="55%" stopColor="#431407" />
            <stop offset="100%" stopColor="#140702" />
          </radialGradient>
          <linearGradient id="kw-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <rect width="160" height="160" fill="url(#kw-bg-v2)" />
        <circle cx="80" cy="66" r="52" fill="#fbbf24" opacity="0.22" />
        <circle cx="80" cy="66" r="38" fill="none" stroke="#fde047" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.5" />
        <path d="M14 160 L32 102 L128 102 L146 160 Z" fill="#c98a5f" />
        <path d="M36 104 L124 104 L112 160 L48 160 Z" fill="url(#kw-gold)" stroke="#fef08a" strokeWidth="2.2" />
        <path d="M22 118 Q42 90 62 110 Z" fill="#eab308" stroke="#fef08a" strokeWidth="1.5" />
        <path d="M138 118 Q118 90 98 110 Z" fill="#eab308" stroke="#fef08a" strokeWidth="1.5" />
        <ellipse cx="80" cy="78" rx="23" ry="25" fill="#c98a5f" />
        <path d="M52 64 L58 32 L68 44 L80 14 L92 44 L102 32 L108 64 Z" fill="url(#kw-gold)" stroke="#fef08a" strokeWidth="2" />
        <circle cx="80" cy="48" r="5.5" fill="#dc2626" stroke="#fef08a" strokeWidth="1.2" />
        <rect x="78" y="65" width="4" height="9" rx="1.5" fill="#dc2626" />
        <polygon points="63,75 74,77 64,80" fill="#09090b" />
        <polygon points="97,75 86,77 96,80" fill="#09090b" />
        <path d="M70 92 Q80 89 90 92" stroke="#431407" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (archetype === 'shinobi') {
    // SORA — Shadow Shinobi (Obsidian Hood, Emerald Mask & Scarf, Katana, Glowing Eyes)
    return (
      <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="sh-bg-v2" cx="50%" cy="38%" r="68%">
            <stop offset="0%" stopColor="#047857" />
            <stop offset="55%" stopColor="#06191d" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <rect width="160" height="160" fill="url(#sh-bg-v2)" />
        <line x1="28" y1="24" x2="118" y2="144" stroke="#475569" strokeWidth="8" />
        <line x1="20" y1="14" x2="40" y2="40" stroke="#10b981" strokeWidth="6.5" />
        <path d="M28 160 L44 106 L116 106 L132 160 Z" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
        <path d="M36 110 Q80 126 124 108 Q140 112 152 94" fill="none" stroke="#10b981" strokeWidth="11" strokeLinecap="round" />
        <circle cx="80" cy="72" r="29" fill="#0f172a" stroke="#334155" strokeWidth="2" />
        <rect x="56" y="64" width="48" height="15" rx="5" fill="#f5cfb6" />
        <rect x="50" y="52" width="60" height="11" rx="2.5" fill="#94a3b8" />
        <rect x="68" y="55" width="24" height="5" rx="1.5" fill="#10b981" />
        <polygon points="63,69 75,72 64,75" fill="#34d399" />
        <polygon points="97,69 85,72 96,75" fill="#34d399" />
      </svg>
    );
  }

  // RYO — Shotokan Karate (White Gi, Spiky Dark Hair, Crimson Headband, Cyan Hadou Glow)
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="ry-bg-v2" cx="50%" cy="38%" r="68%">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="55%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#09090b" />
        </radialGradient>
      </defs>
      <rect width="160" height="160" fill="url(#ry-bg-v2)" />
      <circle cx="80" cy="74" r="52" fill="#38bdf8" opacity="0.2" />
      <path d="M52 58 Q22 60 12 78" fill="none" stroke="#dc2626" strokeWidth="8" strokeLinecap="round" />
      <path d="M52 62 Q24 74 16 92" fill="none" stroke="#b91c1c" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 160 L38 104 L122 104 L138 160 Z" fill="#f8fafc" />
      <path d="M58 104 L80 144 L102 104" fill="#f3c6a5" stroke="#cbd5e1" strokeWidth="4" />
      <ellipse cx="80" cy="74" rx="24" ry="26" fill="#f3c6a5" />
      <path d="M50 60 L46 36 L64 44 L74 22 L88 42 L106 28 L112 60 Z" fill="#18181b" />
      <rect x="51" y="55" width="58" height="9" rx="2" fill="#dc2626" />
      <polygon points="62,71 74,73 63,76" fill="#09090b" />
      <polygon points="98,71 86,73 97,76" fill="#09090b" />
      <path d="M72 89 L88 89" stroke="#7c2d12" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
};

interface StageThumbnailProps {
  arenaId: ArenaMusicId;
  className?: string;
}

const StageFallbackSvg: React.FC<{ arenaId: ArenaMusicId; className?: string }> = ({
  arenaId,
  className,
}) => {
  if (arenaId === 'cny_festival') {
    return (
      <svg viewBox="0 0 240 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
        <rect width="240" height="100" fill="#5b0f1b" />
        <circle cx="120" cy="34" r="18" fill="#fef08a" opacity="0.9" />
        <path d="M74 80 Q120 62 166 80 Z" fill="#2a080f" stroke="#f59e0b" strokeWidth="1.2" />
      </svg>
    );
  }
  if (arenaId === 'mahabharata') {
    return (
      <svg viewBox="0 0 240 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
        <rect width="240" height="100" fill="#9a3412" />
        <circle cx="120" cy="46" r="24" fill="#fef08a" opacity="0.9" />
      </svg>
    );
  }
  if (arenaId === 'glacier_peak') {
    return (
      <svg viewBox="0 0 240 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
        <rect width="240" height="100" fill="#062038" />
        <path d="M0 30 Q60 10 120 24 T240 18 L240 40 L0 36 Z" fill="#22d3ee" opacity="0.28" />
        <polygon points="10,100 50,44 92,100" fill="#7dd3fc" opacity="0.35" />
        <polygon points="145,100 188,36 232,100" fill="#bae6fd" opacity="0.35" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 240 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <rect width="240" height="100" fill="#0f172a" />
      <circle cx="120" cy="34" r="16" fill="#e0f2fe" opacity="0.85" />
    </svg>
  );
};

export const StageThumbnailArt: React.FC<StageThumbnailProps> = ({
  arenaId,
  className = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  const stageLabel =
    arenaId === 'cny_festival'
      ? 'Chinese New Year Festival battle stage'
      : arenaId === 'mahabharata'
      ? 'Kurukshetra Mahabharata battle stage'
      : arenaId === 'glacier_peak'
      ? 'Glacier Dragon Peak battle stage'
      : 'Neon Rooftop Dojo battle stage';

  if (failed) {
    return <StageFallbackSvg arenaId={arenaId} className={className} />;
  }

  return (
    <img
      src={STAGE_BACKDROP_URLS[arenaId]}
      alt={stageLabel}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
    />
  );
};
