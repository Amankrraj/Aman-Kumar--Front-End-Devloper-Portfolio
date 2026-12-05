import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Gamepad2,
  Trophy,
  RotateCcw,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Terminal,
  Flame,
  Heart,
  LayoutGrid,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Swords,
  Sparkles,
  Crown,
} from 'lucide-react';
import { studentProfile } from '../data/portfolioData';
import { StreetFighterGame } from './StreetFighterGame';
import championAvatarGold from '../assets/images/champion_avatar_gold_1796486223062.jpg';
import championAvatarViolet from '../assets/images/champion_avatar_violet_1796486224285.jpg';

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type ItemType = 'code' | 'commit' | 'star' | 'bug';

interface Position {
  x: number;
  y: number;
}

interface Collectible extends Position {
  type: ItemType;
  points: number;
  label: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const GRID_SIZE = 20; // 20x20 grid
const MAX_LIVES = 3;
const COMBO_WINDOW_MS = 4500;

interface DevArcadeGameProps {
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

export const DevArcadeGame: React.FC<DevArcadeGameProps> = ({
  soundEnabled: externalSoundEnabled,
  onToggleSound: externalToggleSound,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Game state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [comboProgress, setComboProgress] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('aman-arcade-highscore') || '0', 10);
    } catch {
      return 0;
    }
  });
  const highScoreRef = useRef<number>(highScore);
  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  const [arcadeFx, setArcadeFx] = useState<{
    kind: 'none' | 'hit' | 'ko_lose' | 'win_record';
    key: number;
  }>({ kind: 'none', key: 0 });
  const [viewportShake, setViewportShake] = useState<'none' | 'hit' | 'heavy'>('none');
  const [didBeatRecord, setDidBeatRecord] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);

  const triggerViewportShake = useCallback((intensity: 'hit' | 'heavy') => {
    if (shakeTimerRef.current) {
      window.clearTimeout(shakeTimerRef.current);
    }
    setViewportShake('none');
    requestAnimationFrame(() => {
      setViewportShake(intensity);
      shakeTimerRef.current = window.setTimeout(() => {
        setViewportShake('none');
      }, intensity === 'heavy' ? 600 : 350);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const [linesOfCode, setLinesOfCode] = useState(0);
  const [level, setLevel] = useState(1);
  const [difficulty, setDifficulty] = useState<'relaxed' | 'normal' | 'turbo'>('normal');
  const [wrapWalls, setWrapWalls] = useState(true);
  const [internalSoundEnabled, setInternalSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('arcade-audio-enabled');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const soundEnabled = externalSoundEnabled !== undefined ? externalSoundEnabled : internalSoundEnabled;

  const handleToggleSound = useCallback(() => {
    if (externalToggleSound) {
      externalToggleSound();
    } else {
      setInternalSoundEnabled((prev) => {
        const next = !prev;
        try {
          localStorage.setItem('arcade-audio-enabled', String(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [externalToggleSound]);

  const [scanlines, setScanlines] = useState(false);

  // Arcade Tab State (Default to 1v1 Street Fighter Battle)
  const [activeTab, setActiveTab] = useState<'fighter' | 'game' | 'terminal'>('fighter');
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<
    Array<{ type: 'input' | 'output' | 'system'; text: string; link?: string }>
  >([
    { type: 'system', text: 'ByteOS v2.4 (Patna, Bihar) - Interactive Dev Console' },
    { type: 'system', text: 'Type "help" or click quick commands below to interact.' },
  ]);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Snake & collectible refs to avoid unnecessary re-renders in animation loop
  const snakeRef = useRef<Position[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const dirRef = useRef<Direction>('RIGHT');
  const nextDirRef = useRef<Direction>('RIGHT');
  const collectibleRef = useRef<Collectible>({
    x: 15,
    y: 10,
    type: 'code',
    points: 10,
    label: '<CODE />',
  });
  const bugRef = useRef<Position | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const lastTickRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const livesRef = useRef<number>(MAX_LIVES);
  const comboRef = useRef<number>(0);
  const comboExpiresAtRef = useRef<number>(0);
  const invulnUntilRef = useRef<number>(0);
  const lastHudSyncRef = useRef<number>(0);

  // Web Audio Synthesizer (Zero external dependencies)
  const playBeep = useCallback((freq: number, type: OscillatorType = 'sine', duration: number = 0.08) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // AudioContext unavailable or blocked
    }
  }, [soundEnabled]);

  // Spawn collectible logic
  const spawnCollectible = useCallback((currentSnake: Position[]): Collectible => {
    let newX = 0;
    let newY = 0;
    let overlap = true;
    let tries = 0;

    while (overlap && tries < 100) {
      newX = Math.floor(Math.random() * GRID_SIZE);
      newY = Math.floor(Math.random() * GRID_SIZE);
      overlap = currentSnake.some((seg) => seg.x === newX && seg.y === newY);
      tries++;
    }

    const rand = Math.random();
    let type: ItemType = 'code';
    let points = 10;
    let label = '<CODE />';

    if (rand > 0.85) {
      type = 'star';
      points = 50;
      label = '★ RELEASE';
    } else if (rand > 0.6) {
      type = 'commit';
      points = 25;
      label = '● COMMIT';
    }

    return { x: newX, y: newY, type, points, label };
  }, []);

  // Spawn obstacle bug
  const spawnBug = useCallback((currentSnake: Position[], collectible: Collectible): Position | null => {
    if (Math.random() > 0.6) return null;
    let newX = 0;
    let newY = 0;
    let overlap = true;
    let tries = 0;

    while (overlap && tries < 50) {
      newX = Math.floor(Math.random() * GRID_SIZE);
      newY = Math.floor(Math.random() * GRID_SIZE);
      overlap =
        (newX === collectible.x && newY === collectible.y) ||
        currentSnake.some((seg) => seg.x === newX && seg.y === newY);
      tries++;
    }
    return overlap ? null : { x: newX, y: newY };
  }, []);

  // Spawn visual particles
  const addParticles = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 2 + 1;
      particlesRef.current.push({
        x: (x + 0.5) * (360 / GRID_SIZE),
        y: (y + 0.5) * (360 / GRID_SIZE),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color,
      });
    }
  };

  // Speed based on difficulty and score
  const getInterval = useCallback(() => {
    let base = 120;
    if (difficulty === 'relaxed') base = 160;
    if (difficulty === 'turbo') base = 75;
    const speedBoost = Math.min(45, Math.floor(score / 50) * 5);
    return Math.max(50, base - speedBoost);
  }, [difficulty, score]);

  // Start / Restart game
  const startGame = () => {
    const initialSnake: Position[] = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    snakeRef.current = initialSnake;
    dirRef.current = 'RIGHT';
    nextDirRef.current = 'RIGHT';
    const firstCol = spawnCollectible(initialSnake);
    collectibleRef.current = firstCol;
    bugRef.current = spawnBug(initialSnake, firstCol);
    particlesRef.current = [];
    scoreRef.current = 0;
    livesRef.current = MAX_LIVES;
    comboRef.current = 0;
    comboExpiresAtRef.current = 0;
    invulnUntilRef.current = 0;
    setScore(0);
    setLives(MAX_LIVES);
    setCombo(0);
    setMaxCombo(0);
    setComboProgress(0);
    setLevel(1);
    setLinesOfCode(0);
    setIsGameOver(false);
    setIsPaused(false);
    setIsPlaying(true);
    setDidBeatRecord(false);
    setArcadeFx({ kind: 'none', key: 0 });
    setViewportShake('none');
    playBeep(440, 'triangle', 0.1);
  };

  const handleGameOver = useCallback(() => {
    const finalScore = scoreRef.current;
    const isNewRecord = finalScore > highScoreRef.current && finalScore > 0;
    setLives(0);
    livesRef.current = 0;
    comboRef.current = 0;
    comboExpiresAtRef.current = 0;
    setCombo(0);
    setComboProgress(0);
    setDidBeatRecord(isNewRecord);
    setIsGameOver(true);
    setIsPlaying(false);

    if (isNewRecord) {
      setArcadeFx((prev) => ({ kind: 'win_record', key: prev.key + 1 }));
      playBeep(523, 'triangle', 0.12);
      window.setTimeout(() => playBeep(659, 'triangle', 0.12), 110);
      window.setTimeout(() => playBeep(784, 'sine', 0.22), 220);
      highScoreRef.current = finalScore;
      setHighScore(finalScore);
      try {
        localStorage.setItem('aman-arcade-highscore', finalScore.toString());
      } catch {
        // ignore storage error
      }
    } else {
      setArcadeFx((prev) => ({ kind: 'ko_lose', key: prev.key + 1 }));
      triggerViewportShake('heavy');
      playBeep(150, 'sawtooth', 0.28);
      window.setTimeout(() => playBeep(95, 'sawtooth', 0.22), 120);
    }
  }, [playBeep, triggerViewportShake]);

  const handleLifeLost = useCallback(
    (hitX: number, hitY: number, time: number) => {
      const remaining = livesRef.current - 1;
      addParticles(
        Math.max(0, Math.min(GRID_SIZE - 1, hitX)),
        Math.max(0, Math.min(GRID_SIZE - 1, hitY)),
        '#f45577',
        14
      );
      if (remaining <= 0) {
        handleGameOver();
        return;
      }
      livesRef.current = remaining;
      setLives(remaining);
      comboRef.current = 0;
      comboExpiresAtRef.current = 0;
      setCombo(0);
      setComboProgress(0);
      invulnUntilRef.current = time + 1600;
      setArcadeFx((prev) => ({ kind: 'hit', key: prev.key + 1 }));
      triggerViewportShake('hit');
      playBeep(175, 'sawtooth', 0.16);

      // Safely recenter runner while preserving Score & Level
      const safeSnake: Position[] = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
      ];
      snakeRef.current = safeSnake;
      dirRef.current = 'RIGHT';
      nextDirRef.current = 'RIGHT';
      const nextCol = spawnCollectible(safeSnake);
      collectibleRef.current = nextCol;
      bugRef.current = spawnBug(safeSnake, nextCol);
    },
    [handleGameOver, playBeep, spawnBug, spawnCollectible, triggerViewportShake]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent page scrolling on arrow keys while playing
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (activeTab === 'game' && isPlaying) {
          e.preventDefault();
        }
      }

      if (
        (e.key === ' ' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') &&
        activeTab === 'game' &&
        isPlaying &&
        !isGameOver
      ) {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        return;
      }

      if (isPaused) return;

      const current = dirRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (current !== 'DOWN') nextDirRef.current = 'UP';
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (current !== 'UP') nextDirRef.current = 'DOWN';
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (current !== 'RIGHT') nextDirRef.current = 'LEFT';
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (current !== 'LEFT') nextDirRef.current = 'RIGHT';
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isPaused, isGameOver, activeTab]);

  // Main Canvas Render and Game Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = (time: number) => {
      // Dynamic HiDPI backing store so Byte Runner stays razor-sharp with zero blur
      const LOGICAL_SIZE = 360;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const rect = canvas.getBoundingClientRect();
      const cssScale = rect.width > 0 ? rect.width / LOGICAL_SIZE : 1;
      const renderScale = Math.min(4, Math.max(2, dpr * Math.max(1, cssScale)));
      const targetPx = Math.round(LOGICAL_SIZE * renderScale);
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }
      ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);

      // Logical canvas dimensions
      const width = LOGICAL_SIZE;
      const height = LOGICAL_SIZE;
      const cellSize = width / GRID_SIZE;

      // Update active combo timer progress cleanly
      if (isPlaying && !isPaused && !isGameOver) {
        if (comboRef.current > 0) {
          const remainingMs = comboExpiresAtRef.current - time;
          if (remainingMs <= 0) {
            comboRef.current = 0;
            comboExpiresAtRef.current = 0;
            setCombo(0);
            setComboProgress(0);
          } else if (time - lastHudSyncRef.current > 65) {
            lastHudSyncRef.current = time;
            setComboProgress(Math.max(0, Math.min(100, (remainingMs / COMBO_WINDOW_MS) * 100)));
          }
        }

        // Update game physics on interval
        if (time - lastTickRef.current > getInterval()) {
          lastTickRef.current = time;

          // Commit chosen direction
          dirRef.current = nextDirRef.current;
          const head = { ...snakeRef.current[0] };

          if (dirRef.current === 'UP') head.y -= 1;
          if (dirRef.current === 'DOWN') head.y += 1;
          if (dirRef.current === 'LEFT') head.x -= 1;
          if (dirRef.current === 'RIGHT') head.x += 1;

          const isInvuln = time < invulnUntilRef.current;

          // Wall handling
          if (wrapWalls) {
            if (head.x < 0) head.x = GRID_SIZE - 1;
            if (head.x >= GRID_SIZE) head.x = 0;
            if (head.y < 0) head.y = GRID_SIZE - 1;
            if (head.y >= GRID_SIZE) head.y = 0;
          } else {
            if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
              handleLifeLost(head.x, head.y, time);
              animId = requestAnimationFrame(render);
              return;
            }
          }

          // Self collision check
          const selfHit =
            !isInvuln && snakeRef.current.some((seg) => seg.x === head.x && seg.y === head.y);
          if (selfHit) {
            handleLifeLost(head.x, head.y, time);
            animId = requestAnimationFrame(render);
            return;
          }

          // Bug collision check
          if (!isInvuln && bugRef.current && head.x === bugRef.current.x && head.y === bugRef.current.y) {
            handleLifeLost(head.x, head.y, time);
            animId = requestAnimationFrame(render);
            return;
          }

          // Move snake
          const newSnake = [head, ...snakeRef.current];

          // Check collectible collision
          if (head.x === collectibleRef.current.x && head.y === collectibleRef.current.y) {
            const nextCombo = time < comboExpiresAtRef.current ? comboRef.current + 1 : 1;
            comboRef.current = nextCombo;
            comboExpiresAtRef.current = time + COMBO_WINDOW_MS;
            const multiplier = Math.min(5, nextCombo);
            const basePts = collectibleRef.current.points;
            const earned = basePts * multiplier;
            const newScore = scoreRef.current + earned;
            scoreRef.current = newScore;
            setScore(newScore);
            setCombo(nextCombo);
            setMaxCombo((prev) => Math.max(prev, nextCombo));
            setComboProgress(100);
            setLinesOfCode((prev) => prev + (basePts === 50 ? 5 : basePts === 25 ? 3 : 1));
            setLevel(Math.floor(newScore / 120) + 1);

            // Audio & particles
            const basePitch = basePts === 50 ? 880 : basePts === 25 ? 660 : 520;
            playBeep(Math.min(1260, basePitch + (nextCombo - 1) * 55), 'triangle', 0.08);
            addParticles(
              head.x,
              head.y,
              nextCombo >= 3 ? '#f45577' : basePts === 50 ? '#f8fafc' : '#a78bfa',
              12
            );

            // Respawn
            const nextCol = spawnCollectible(newSnake);
            collectibleRef.current = nextCol;
            bugRef.current = spawnBug(newSnake, nextCol);
          } else {
            newSnake.pop(); // remove tail
          }

          snakeRef.current = newSnake;
        }
      }

      // -------------------------------------------------------------
      // DRAWING LAYER: Matte Charcoal Canvas with Coral-Rose & Violet Accents
      // -------------------------------------------------------------
      ctx.clearRect(0, 0, width, height);

      // Deep Matte Charcoal Background
      ctx.fillStyle = '#0e0f13';
      ctx.fillRect(0, 0, width, height);

      // Subtle Grid
      ctx.strokeStyle = '#1b1d26';
      ctx.lineWidth = 0.6;
      for (let i = 0; i <= GRID_SIZE; i++) {
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, height);
        ctx.stroke();

        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(width, i * cellSize);
        ctx.stroke();
      }

      // Draw Collectible Item
      const col = collectibleRef.current;
      const colPx = col.x * cellSize;
      const colPy = col.y * cellSize;

      if (col.type === 'star') {
        // Glowing Release Star
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(colPx + cellSize / 2, colPy + cellSize / 2, cellSize / 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = `bold ${cellSize * 0.55}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', colPx + cellSize / 2, colPy + cellSize / 2);
      } else if (col.type === 'commit') {
        // Git Commit Node
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(colPx + cellSize / 2, colPy + cellSize / 2, cellSize / 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Clean Code Byte
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(colPx + 2, colPy + 2, cellSize - 4, cellSize - 4);
        ctx.fillStyle = '#09090b';
        ctx.font = `bold ${cellSize * 0.5}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(';', colPx + cellSize / 2, colPy + cellSize / 2);
      }

      // Draw Bug (Obstacle)
      if (bugRef.current) {
        const bx = bugRef.current.x * cellSize;
        const by = bugRef.current.y * cellSize;
        ctx.fillStyle = 'rgba(244, 85, 119, 0.22)';
        ctx.fillRect(bx + 2, by + 2, cellSize - 4, cellSize - 4);
        ctx.strokeStyle = '#f45577';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx + 2, by + 2, cellSize - 4, cellSize - 4);

        ctx.fillStyle = '#fda4af';
        ctx.font = `bold ${cellSize * 0.5}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✕', bx + cellSize / 2, by + cellSize / 2);
      }

      // Draw Snake Body with Smooth Invulnerability Blink & Gaming Accent Tint
      const isInvulnBlink = time < invulnUntilRef.current && Math.floor(time / 90) % 2 === 0;
      const snake = snakeRef.current;
      ctx.globalAlpha = isInvulnBlink ? 0.45 : 1;
      snake.forEach((seg, index) => {
        const sx = seg.x * cellSize;
        const sy = seg.y * cellSize;

        if (index === 0) {
          // Snake Head: High-contrast crisp white cursor
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx + 1, sy + 1, cellSize - 2, cellSize - 2);

          // Head direction prompt indicator
          ctx.fillStyle = '#131316';
          ctx.font = `bold ${cellSize * 0.6}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          let symbol = '>';
          if (dirRef.current === 'UP') symbol = '^';
          if (dirRef.current === 'DOWN') symbol = 'v';
          if (dirRef.current === 'LEFT') symbol = '<';
          ctx.fillText(symbol, sx + cellSize / 2, sy + cellSize / 2);
        } else {
          // Segments fading smoothly along violet-slate gradient
          const shadeRatio = Math.max(0.25, 1 - index / snake.length);
          const r = Math.floor(167 * shadeRatio + 58 * (1 - shadeRatio));
          const g = Math.floor(139 * shadeRatio + 56 * (1 - shadeRatio));
          const b = Math.floor(250 * shadeRatio + 82 * (1 - shadeRatio));
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.fillRect(sx + 1.5, sy + 1.5, cellSize - 3, cellSize - 3);
        }
      });
      ctx.globalAlpha = 1;

      // Update & Draw Particles
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.04;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillRect(p.x, p.y, 2.5, 2.5);
        ctx.globalAlpha = 1;
      });

      // CRT Scanlines Overlay
      if (scanlines) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
        for (let y = 0; y < height; y += 4) {
          ctx.fillRect(0, y, width, 1.5);
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [
    isPlaying,
    isPaused,
    isGameOver,
    wrapWalls,
    scanlines,
    getInterval,
    playBeep,
    handleLifeLost,
    spawnBug,
    spawnCollectible,
  ]);

  // Handle on-screen D-pad direction input
  const handleDirectionPress = (dir: Direction) => {
    const current = dirRef.current;
    if (dir === 'UP' && current !== 'DOWN') nextDirRef.current = 'UP';
    if (dir === 'DOWN' && current !== 'UP') nextDirRef.current = 'DOWN';
    if (dir === 'LEFT' && current !== 'RIGHT') nextDirRef.current = 'LEFT';
    if (dir === 'RIGHT' && current !== 'LEFT') nextDirRef.current = 'RIGHT';
    playBeep(320, 'sine', 0.04);
  };

  // Terminal command executor
  const handleTerminalSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cmd = terminalInput.trim().toLowerCase();
    if (!cmd) return;

    const newHistory = [...terminalHistory, { type: 'input' as const, text: `$ ${terminalInput}` }];

    switch (cmd) {
      case 'help':
        newHistory.push({
          type: 'output',
          text: 'AVAILABLE COMMANDS: \n• play: Start or restart arcade game\n• sound: Toggle 8-bit game audio on/off\n• skills: Display technical stack\n• bca: View student academic info\n• repos: Inspect GitHub repositories\n• contact: View direct contact channels\n• clear: Wipe terminal screen\n• theme: Toggle high-contrast themes',
        });
        break;
      case 'sound':
      case 'mute':
      case 'unmute':
      case 'audio':
        handleToggleSound();
        newHistory.push({
          type: 'output',
          text: `ARCADE AUDIO: Sound is now ${soundEnabled ? 'MUTED [OFF]' : 'ENABLED [ON]'}.`,
        });
        break;
      case 'play':
      case 'start':
        setActiveTab('game');
        startGame();
        newHistory.push({ type: 'output', text: 'Initiating BYTE RUNNER arcade session...' });
        break;
      case 'skills':
        newHistory.push({
          type: 'output',
          text: 'TECH STACK: React, TypeScript, JavaScript (ES6+), Tailwind CSS, Node.js, C / C++, HTML5/CSS3, Git/GitHub, REST APIs.',
        });
        break;
      case 'bca':
      case 'college':
        newHistory.push({
          type: 'output',
          text: `ACADEMIC STATUS: ${studentProfile.name} • ${studentProfile.degree} (${studentProfile.year}) at ${studentProfile.college}. Session: ${studentProfile.session}. Roll: ${studentProfile.rollNo}`,
        });
        break;
      case 'repos':
      case 'projects':
        newHistory.push({
          type: 'output',
          text: `GITHUB: Live public repositories synced at https://github.com/${studentProfile.githubUsername}`,
          link: studentProfile.githubUrl,
        });
        break;
      case 'contact':
        newHistory.push({
          type: 'output',
          text: `CHANNELS: Email (${studentProfile.email}) | LinkedIn (${studentProfile.linkedinUsername}) | Instagram (@${studentProfile.instagramUsername})`,
          link: studentProfile.linkedinUrl,
        });
        break;
      case 'clear':
        setTerminalHistory([]);
        setTerminalInput('');
        return;
      case 'theme':
        newHistory.push({
          type: 'output',
          text: 'Tip: Use the top-right toggle in the navigation bar to switch between Deep Black, Slate Gray, and Light Mode themes.',
        });
        break;
      default:
        newHistory.push({
          type: 'output',
          text: `Command not recognized: "${cmd}". Type "help" for a list of commands.`,
        });
    }

    setTerminalHistory(newHistory);
    setTerminalInput('');
  };

  const copyQuickInstall = () => {
    navigator.clipboard.writeText(`npx aman-kumar`);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  return (
    <section
      id="arcade"
      className="street-clash-hub py-12 sm:py-16 lg:py-20 bg-black relative border-t border-zinc-900 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-2.5 sm:px-5 lg:px-6 relative z-10">
        {/* Matte-Charcoal Gaming Hub Console Shell (Reference-Inspired UI Scoped Strictly to Street Clash Arena) */}
        <div className="hub-shell rounded-[28px] bg-[#131316] border border-[#24252d] shadow-[0_28px_80px_rgba(0,0,0,0.75)] overflow-hidden text-[#f4f4f6]">
          {/* Hub Top Bar */}
          <div className="px-4 sm:px-6 py-4 border-b border-[#1f2028] flex flex-wrap items-center justify-between gap-4">
            {/* Brand Wordmark (Stacked Geometric Sans inspired by Reference) */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-[#f45577] flex items-center justify-center shadow-lg shadow-[#f45577]/20">
                <Swords className="w-5 h-5 text-white" />
              </div>
              <div className="leading-[1.05]">
                <span className="block text-[11px] font-medium text-[#9ca0ae] tracking-wide">
                  Street Clash
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                  Arena
                </h2>
              </div>
            </div>

            {/* Center Capsule Mode Switcher */}
            <div className="order-3 sm:order-2 w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-1 bg-[#1b1c22] p-1 rounded-full border border-[#282933]">
              <button
                type="button"
                onClick={() => setActiveTab('fighter')}
                className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'fighter'
                    ? 'bg-[#2a2c37] text-white shadow-sm'
                    : 'text-[#8e92a2] hover:text-white'
                }`}
              >
                <Swords className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'fighter' ? 'text-[#f45577]' : ''}`} />
                <span>1v1 Fighter</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('game')}
                className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'game'
                    ? 'bg-[#2a2c37] text-white shadow-sm'
                    : 'text-[#8e92a2] hover:text-white'
                }`}
              >
                <Gamepad2 className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'game' ? 'text-[#f45577]' : ''}`} />
                <span>Byte Runner</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('terminal')}
                className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'terminal'
                    ? 'bg-[#2a2c37] text-white shadow-sm'
                    : 'text-[#8e92a2] hover:text-white'
                }`}
              >
                <Terminal className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'terminal' ? 'text-[#f45577]' : ''}`} />
                <span>Console</span>
              </button>
            </div>

            {/* Right Primary Violet Action Pill & Sound Control */}
            <div className="order-2 sm:order-3 flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleSound}
                title={soundEnabled ? 'Mute Arena Audio' : 'Unmute Arena Audio'}
                aria-label={soundEnabled ? 'Mute Arena Audio' : 'Unmute Arena Audio'}
                className="w-10 h-10 rounded-full bg-[#1b1c22] hover:bg-[#262832] border border-[#282933] text-[#9ca0ae] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-white" /> : <VolumeX className="w-4 h-4 text-[#6d7180]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'game') {
                    startGame();
                  } else {
                    setActiveTab('game');
                    setTimeout(() => startGame(), 40);
                  }
                }}
                className="min-h-[40px] pl-1.5 pr-4 py-1.5 rounded-full bg-[#1f1e2e] hover:bg-[#2a2740] border border-[#7c4dff]/40 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="w-7 h-7 rounded-full bg-[#7c4dff] flex items-center justify-center shadow-md shadow-[#7c4dff]/40">
                  <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                </span>
                <span>Play Arcade</span>
              </button>
            </div>
          </div>

          {/* Hub Body with Compact Left Navigation Rail (Desktop) */}
          <div className="flex">
            {/* Left Vertical Icon Rail (Reference Sidebar Pattern) */}
            <aside className="hidden lg:flex w-[68px] shrink-0 flex-col items-center justify-between py-6 border-r border-[#1f2028] bg-[#131316]">
              <div className="flex flex-col items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('fighter')}
                  title="Street Clash Hub"
                  aria-label="Street Clash Hub"
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors cursor-pointer ${
                    activeTab === 'fighter'
                      ? 'bg-[#f45577] text-white shadow-lg shadow-[#f45577]/30'
                      : 'bg-[#1c1d23] text-[#8e92a2] hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-5 h-5" />
                </button>

                <div className="flex flex-col items-center gap-2 bg-[#1b1c22] border border-[#262730] rounded-full p-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('fighter')}
                    title="1v1 Fighter Arena"
                    aria-label="1v1 Fighter Arena"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      activeTab === 'fighter'
                        ? 'bg-[#2a2c37] text-[#f45577]'
                        : 'text-[#8e92a2] hover:text-white'
                    }`}
                  >
                    <Swords className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('game')}
                    title="Byte Runner Retro Arcade"
                    aria-label="Byte Runner Retro Arcade"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      activeTab === 'game'
                        ? 'bg-[#2a2c37] text-[#f45577]'
                        : 'text-[#8e92a2] hover:text-white'
                    }`}
                  >
                    <Gamepad2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('terminal')}
                    title="Developer Console"
                    aria-label="Developer Console"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      activeTab === 'terminal'
                        ? 'bg-[#2a2c37] text-[#f45577]'
                        : 'text-[#8e92a2] hover:text-white'
                    }`}
                  >
                    <Terminal className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleSound}
                title={soundEnabled ? 'Audio On' : 'Audio Muted'}
                aria-label={soundEnabled ? 'Mute Audio' : 'Enable Audio'}
                className="w-10 h-10 rounded-full bg-[#1b1c22] hover:bg-[#262832] border border-[#262730] text-[#8e92a2] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-[#f45577]" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </aside>

            {/* Main Hub Workspace */}
            <div className="flex-1 min-w-0 p-3.5 sm:p-5 lg:p-6">
              {/* =========================================================================
                  VIEW 0: 2D STREET FIGHTER 1v1 BATTLE
                 ========================================================================= */}
              {activeTab === 'fighter' && (
                <StreetFighterGame
                  soundEnabled={soundEnabled}
                  onToggleSound={handleToggleSound}
                />
              )}

              {/* =========================================================================
                  VIEW 1: RETRO ARCADE GAME (BYTE RUNNER WITH PERSISTENT LIVES/SCORE/COMBO HUD)
                 ========================================================================= */}
              {activeTab === 'game' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left Column: Retro Arcade Viewport + Persistent Active HUD Overlay */}
                  <div className="lg:col-span-7 flex flex-col items-center">
                    <div className="w-full max-w-[440px] rounded-[22px] bg-[#1b1c22] border border-[#272832] p-4 shadow-xl relative">
                      {/* Machine Header Bar */}
                      <div className="flex items-center justify-between border-b border-[#272832] pb-3 mb-3 text-xs text-[#9ca0ae]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">Byte Runner</span>
                          <span className="text-[#6d7180]">·</span>
                          <span className="text-[#9ca0ae] tabular-nums">Lv.{level}</span>
                        </div>

                        {/* Pause, Sound & Scanline Controls */}
                        <div className="flex items-center gap-2">
                          {isPlaying && !isGameOver && (
                            <button
                              type="button"
                              onClick={() => setIsPaused((prev) => !prev)}
                              title={isPaused ? 'Resume Game (Space / P / Esc)' : 'Pause Game (Space / P / Esc)'}
                              className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                isPaused
                                  ? 'bg-[#f45577] text-white'
                                  : 'bg-[#262832] text-white hover:bg-[#323442]'
                              }`}
                              aria-label={isPaused ? 'Resume Game' : 'Pause Game'}
                            >
                              {isPaused ? <Play className="w-3 h-3 fill-white" /> : <Pause className="w-3 h-3" />}
                              <span>{isPaused ? 'Resume' : 'Pause'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleToggleSound}
                            id="arcade-canvas-sound-btn"
                            title={soundEnabled ? 'Mute 8-bit Audio' : 'Enable 8-bit Audio'}
                            className="p-1.5 rounded-full hover:bg-[#262832] text-[#9ca0ae] hover:text-white transition-colors cursor-pointer"
                            aria-label={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
                          >
                            {soundEnabled ? <Volume2 className="w-4 h-4 text-white" /> : <VolumeX className="w-4 h-4 text-[#6d7180]" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setScanlines((prev) => !prev)}
                            title={scanlines ? 'Turn off CRT scanlines' : 'Turn on CRT scanlines'}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                              scanlines
                                ? 'bg-[#7c4dff] text-white border-[#7c4dff]'
                                : 'bg-[#131316] text-[#9ca0ae] border-[#2a2b36] hover:text-white'
                            }`}
                          >
                            CRT
                          </button>
                        </div>
                      </div>

                      {/* The Canvas Viewport with Persistent Active-Gameplay HUD Overlay */}
                      <div
                        className={`relative w-full aspect-square rounded-2xl overflow-hidden border border-[#2a2c37] bg-[#0e0f13] flex items-center justify-center ${
                          viewportShake === 'heavy'
                            ? 'animate-arcade-shake-heavy'
                            : viewportShake === 'hit'
                            ? 'animate-arcade-shake-hit'
                            : ''
                        }`}
                      >
                        <canvas
                          ref={canvasRef}
                          className="w-full h-full block cursor-crosshair select-none"
                        />

                        {/* Impact / Win Vignette Flash Overlay */}
                        {arcadeFx.kind !== 'none' && (
                          <div
                            key={`runner-flash-${arcadeFx.key}`}
                            className="pointer-events-none absolute inset-0 z-20 animate-impact-flash"
                            style={{
                              background:
                                arcadeFx.kind === 'win_record'
                                  ? 'radial-gradient(circle at center, rgba(45,212,143,0.18) 0%, rgba(245,158,11,0.42) 100%)'
                                  : 'radial-gradient(circle at center, rgba(244,85,119,0.12) 25%, rgba(244,85,119,0.58) 100%)',
                            }}
                          />
                        )}

                        {/* Hit Pop-Up Callout (-1 LIFE) */}
                        {arcadeFx.kind === 'hit' && isPlaying && !isGameOver && (
                          <div
                            key={`runner-hit-pop-${arcadeFx.key}`}
                            className="pointer-events-none absolute inset-0 z-25 flex items-center justify-center"
                          >
                            <div className="animate-ko-slam-pop px-4 py-1.5 rounded-xl bg-[#f45577]/90 border border-white/30 text-white font-black text-base tracking-wider shadow-[0_0_24px_rgba(244,85,119,0.6)]">
                              -1 LIFE · IMPACT!
                            </div>
                          </div>
                        )}

                        {/* PERSISTENT ACTIVE-GAMEPLAY HUD OVERLAY: Lives · Score · Combo Counter */}
                        {isPlaying && !isGameOver && (
                          <div
                            id="arcade-persistent-hud"
                            className="pointer-events-none absolute inset-x-2 top-2 z-20 rounded-xl bg-[#131316]/88 backdrop-blur-md border border-white/10 px-3 py-2 shadow-lg"
                          >
                            <div className="grid grid-cols-3 items-center gap-2">
                              {/* Lives Stat */}
                              <div className="flex flex-col items-start">
                                <span className="text-[10px] font-semibold text-[#9ca0ae] leading-none mb-1">
                                  Lives
                                </span>
                                <div
                                  className="flex items-center gap-1"
                                  aria-label={`Lives remaining: ${lives} of ${MAX_LIVES}`}
                                >
                                  {Array.from({ length: MAX_LIVES }).map((_, idx) => (
                                    <Heart
                                      key={idx}
                                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                        idx < lives
                                          ? 'text-[#f45577] fill-[#f45577] scale-100'
                                          : 'text-[#3a3d4c] fill-transparent scale-90'
                                      }`}
                                    />
                                  ))}
                                  <span className="text-[11px] font-bold text-white tabular-nums ml-0.5">
                                    {lives}
                                  </span>
                                </div>
                              </div>

                              {/* Score Stat */}
                              <div className="flex flex-col items-center">
                                <span className="text-[10px] font-semibold text-[#9ca0ae] leading-none mb-0.5">
                                  Score
                                </span>
                                <span className="text-base font-extrabold text-white tabular-nums leading-tight">
                                  {score.toLocaleString()}
                                </span>
                              </div>

                              {/* Combo Counter Stat */}
                              <div className="flex flex-col items-end">
                                <span className="text-[10px] font-semibold text-[#9ca0ae] leading-none mb-0.5">
                                  Combo
                                </span>
                                <div className="flex items-center gap-1">
                                  {combo >= 2 && (
                                    <Flame className="w-3.5 h-3.5 text-[#f45577] shrink-0" />
                                  )}
                                  <span
                                    className={`text-sm font-extrabold tabular-nums leading-tight ${
                                      combo >= 3
                                        ? 'text-[#f45577]'
                                        : combo >= 1
                                        ? 'text-[#a78bfa]'
                                        : 'text-[#6d7180]'
                                    }`}
                                  >
                                    {combo}x
                                  </span>
                                </div>
                                <div className="w-14 h-1 rounded-full bg-[#262834] overflow-hidden mt-0.5">
                                  <div
                                    className="h-full bg-gradient-to-r from-[#7c4dff] to-[#f45577] transition-[width] duration-75"
                                    style={{ width: `${combo > 0 ? comboProgress : 0}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Idle / Start Overlay */}
                        {!isPlaying && !isGameOver && (
                          <div className="absolute inset-0 bg-[#131316]/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
                            <div className="w-12 h-12 rounded-2xl bg-[#f45577] flex items-center justify-center shadow-lg shadow-[#f45577]/30">
                              <Gamepad2 className="w-6 h-6 text-white" />
                            </div>
                            <div className="space-y-1.5">
                              <h3 className="text-2xl font-extrabold text-white tracking-tight">
                                Ready to Play
                              </h3>
                              <p className="text-xs text-[#a1a5b5] max-w-xs leading-relaxed">
                                Collect bytes, commits, and stars rapidly to chain your Combo multiplier. You have 3 Lives—dodge syntax bugs!
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={startGame}
                              className="px-6 py-2.5 rounded-full bg-white hover:bg-zinc-200 text-[#131316] font-bold text-xs flex items-center gap-2 transition-transform hover:scale-105 shadow-xl cursor-pointer"
                            >
                              <Play className="w-4 h-4 fill-[#131316]" />
                              <span>Start Game</span>
                            </button>
                          </div>
                        )}

                        {/* Game Over / New High Score Victory Overlay with Distinct Visual Feedback */}
                        {isGameOver && (
                          <div className="absolute inset-0 bg-[#131316]/90 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center space-y-2.5 z-30 overflow-hidden">
                            {/* Victory Confetti + Expanding Gold Burst Ring on New High Score */}
                            {didBeatRecord && (
                              <>
                                <div
                                  key={`runner-burst-${arcadeFx.key}`}
                                  className="pointer-events-none absolute w-48 h-48 rounded-full border-4 border-[#f59e0b]/80 animate-victory-burst"
                                />
                                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                                  {[
                                    { left: '12%', color: '#f59e0b', delay: '0ms', x: '20px' },
                                    { left: '26%', color: '#2dd48f', delay: '80ms', x: '-16px' },
                                    { left: '42%', color: '#f45577', delay: '140ms', x: '24px' },
                                    { left: '58%', color: '#7c4dff', delay: '50ms', x: '-22px' },
                                    { left: '74%', color: '#f59e0b', delay: '110ms', x: '14px' },
                                    { left: '88%', color: '#2dd48f', delay: '180ms', x: '-18px' },
                                  ].map((piece, idx) => (
                                    <span
                                      key={idx}
                                      className="absolute top-3 w-2 h-3.5 rounded-sm animate-confetti-drop"
                                      style={{
                                        left: piece.left,
                                        backgroundColor: piece.color,
                                        animationDelay: piece.delay,
                                        ['--confetti-x' as string]: piece.x,
                                      }}
                                    />
                                  ))}
                                </div>
                              </>
                            )}

                            {/* Champion Avatar + Explosive K.O. / VICTORY Slam Pop-Up */}
                            <div
                              key={`runner-slam-${arcadeFx.key}`}
                              className="animate-ko-slam-pop flex flex-col items-center gap-1.5 relative z-10"
                            >
                              <div className="relative">
                                <div
                                  className={`w-14 h-14 rounded-full overflow-hidden border-2 shadow-lg bg-gradient-to-br from-[#2a2c38] to-[#131316] ${
                                    didBeatRecord
                                      ? 'border-[#f59e0b] shadow-[#f59e0b]/40'
                                      : 'border-[#f45577] shadow-[#f45577]/35'
                                  }`}
                                >
                                  <img
                                    src={didBeatRecord ? championAvatarGold : championAvatarViolet}
                                    alt={didBeatRecord ? 'New Record Champion' : 'Arcade Challenger'}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <span
                                  className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center border-2 border-[#131316] ${
                                    didBeatRecord ? 'bg-[#f59e0b] text-[#131316]' : 'bg-[#f45577] text-white'
                                  }`}
                                >
                                  {didBeatRecord ? (
                                    <Crown className="w-3.5 h-3.5" />
                                  ) : (
                                    <Flame className="w-3.5 h-3.5" />
                                  )}
                                </span>
                              </div>

                              <span
                                className={`px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border ${
                                  didBeatRecord
                                    ? 'bg-[#2dd48f]/20 text-[#2dd48f] border-[#2dd48f]/45'
                                    : 'bg-[#f45577]/20 text-[#ff7d99] border-[#f45577]/45'
                                }`}
                              >
                                {didBeatRecord ? 'NEW HIGH SCORE · VICTORY!' : 'K.O.! · RUN ENDED'}
                              </span>

                              <h3
                                className={`text-3xl font-black tracking-tight leading-none ${
                                  didBeatRecord ? 'text-[#fde68a]' : 'text-white'
                                }`}
                              >
                                {didBeatRecord ? 'VICTORY!' : 'K.O.!'}
                              </h3>
                            </div>

                            <div className="relative z-10 p-3 rounded-2xl bg-[#1b1c22]/95 border border-[#282a35] w-full max-w-[248px] space-y-1.5 text-xs text-left">
                              <div className="flex justify-between text-[#9ca0ae]">
                                <span>Final Score</span>
                                <span className="text-white font-bold tabular-nums">{score.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between text-[#9ca0ae]">
                                <span>High Score</span>
                                <span className="text-[#f45577] font-bold tabular-nums">{Math.max(score, highScore).toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between text-[#9ca0ae]">
                                <span>Best Combo</span>
                                <span className="text-[#a78bfa] font-bold tabular-nums">{maxCombo}x</span>
                              </div>
                              <div className="flex justify-between text-[#9ca0ae]">
                                <span>Lines of Code</span>
                                <span className="text-zinc-200 font-medium tabular-nums">{linesOfCode}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={startGame}
                              className={`relative z-10 px-6 py-2.5 rounded-full text-white font-bold text-xs flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer mt-1 shadow-lg ${
                                didBeatRecord
                                  ? 'bg-[#2dd48f] hover:bg-[#22c07e] text-[#091c14] shadow-[#2dd48f]/25'
                                  : 'bg-[#f45577] hover:bg-[#ff6686] shadow-[#f45577]/25'
                              }`}
                            >
                              <RotateCcw className="w-4 h-4" />
                              <span>Play Again</span>
                            </button>
                          </div>
                        )}

                        {/* Paused Overlay */}
                        {isPlaying && isPaused && (
                          <div className="absolute inset-0 bg-[#131316]/82 backdrop-blur-sm flex flex-col items-center justify-center space-y-3.5 p-6 text-center z-30">
                            <div className="w-11 h-11 rounded-2xl bg-[#262834] flex items-center justify-center">
                              <Pause className="w-5 h-5 text-[#f45577]" />
                            </div>
                            <div className="space-y-1">
                              <span className="text-2xl text-white font-extrabold tracking-tight block">
                                Paused
                              </span>
                              <span className="text-xs text-[#9ca0ae] tabular-nums">
                                Score {score.toLocaleString()} · Lives {lives}/{MAX_LIVES} · {combo}x Combo
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setIsPaused(false)}
                                className="px-5 py-2 rounded-full bg-white hover:bg-zinc-200 text-xs font-bold text-[#131316] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Play className="w-3.5 h-3.5 fill-[#131316]" />
                                <span>Resume</span>
                              </button>
                              <button
                                type="button"
                                onClick={startGame}
                                className="px-4 py-2 rounded-full bg-[#262834] hover:bg-[#323444] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restart</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Mobile Tactile D-Pad */}
                      <div className="mt-4 pt-3 border-t border-[#272832] flex flex-col items-center">
                        <div className="text-[11px] font-medium text-[#8e92a2] mb-2">Touch Controls</div>
                        <div className="grid grid-cols-3 gap-2 w-48">
                          <div />
                          <button
                            type="button"
                            onClick={() => handleDirectionPress('UP')}
                            disabled={!isPlaying || isPaused}
                            className="h-10 rounded-xl bg-[#131316] active:bg-[#f45577] hover:bg-[#262834] border border-[#2a2b36] text-zinc-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <div />

                          <button
                            type="button"
                            onClick={() => handleDirectionPress('LEFT')}
                            disabled={!isPlaying || isPaused}
                            className="h-10 rounded-xl bg-[#131316] active:bg-[#f45577] hover:bg-[#262834] border border-[#2a2b36] text-zinc-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (isPlaying) setIsPaused((prev) => !prev);
                              else startGame();
                            }}
                            className="h-10 rounded-xl bg-[#f45577] hover:bg-[#ff6686] text-white text-[11px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                          >
                            {isPlaying ? (isPaused ? 'Go' : 'Pause') : 'Start'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDirectionPress('RIGHT')}
                            disabled={!isPlaying || isPaused}
                            className="h-10 rounded-xl bg-[#131316] active:bg-[#f45577] hover:bg-[#262834] border border-[#2a2b36] text-zinc-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </button>

                          <div />
                          <button
                            type="button"
                            onClick={() => handleDirectionPress('DOWN')}
                            disabled={!isPlaying || isPaused}
                            className="h-10 rounded-xl bg-[#131316] active:bg-[#f45577] hover:bg-[#262834] border border-[#2a2b36] text-zinc-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <div />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Stats & Settings Panel (Reference Card Language) */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-5 rounded-[22px] bg-[#1b1c22] border border-[#272832] space-y-4">
                      <div className="flex items-center justify-between border-b border-[#272832] pb-3">
                        <span className="text-sm font-bold text-white">
                          Player Telemetry
                        </span>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f45577] tabular-nums">
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Best {highScore.toLocaleString()}</span>
                        </div>
                      </div>

                      {/* User High Score Picture Card */}
                      <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-gradient-to-r from-[#15151a] via-[#1c1b26] to-[#15151a] border border-[#2d2e3d]">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#f45577]/75 bg-[#242530] shadow-md">
                              <img
                                src={highScore > 0 ? championAvatarGold : championAvatarViolet}
                                alt="Byte Runner User High Score Avatar"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#f59e0b] text-[#131316] flex items-center justify-center border border-[#131316]">
                              <Crown className="w-2.5 h-2.5" />
                            </span>
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#f45577]">
                                User High Score
                              </span>
                              <Sparkles className="w-3 h-3 text-[#f59e0b]" />
                            </div>
                            <div className="text-lg font-extrabold text-white tabular-nums leading-tight">
                              {highScore.toLocaleString()} <span className="text-[11px] font-semibold text-[#9ca0ae]">PTS</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-medium text-[#8e92a2] block">Best Combo</span>
                          <span className="text-sm font-extrabold text-[#a78bfa] tabular-nums">{maxCombo}x</span>
                        </div>
                      </div>

                      {/* Core Live Stats Grid */}
                      <div className="grid grid-cols-3 gap-2.5 text-center">
                        <div className="p-3 rounded-2xl bg-[#131316] border border-[#252630]">
                          <span className="text-[11px] font-medium text-[#8e92a2] block">Lives</span>
                          <span className="text-xl font-extrabold tabular-nums text-[#f45577]">
                            {lives}/{MAX_LIVES}
                          </span>
                        </div>
                        <div className="p-3 rounded-2xl bg-[#131316] border border-[#252630]">
                          <span className="text-[11px] font-medium text-[#8e92a2] block">Score</span>
                          <span className="text-xl font-extrabold tabular-nums text-white">
                            {score.toLocaleString()}
                          </span>
                        </div>
                        <div className="p-3 rounded-2xl bg-[#131316] border border-[#252630]">
                          <span className="text-[11px] font-medium text-[#8e92a2] block">Combo</span>
                          <span className="text-xl font-extrabold tabular-nums text-[#a78bfa]">
                            {combo}x
                          </span>
                        </div>
                      </div>

                      {/* Collectibles Legend */}
                      <div className="space-y-2.5 pt-2 border-t border-[#252630]">
                        <span className="text-xs font-bold text-white block">
                          Collectibles &amp; Multipliers
                        </span>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="p-2.5 rounded-xl bg-[#131316] border border-[#24252f] flex items-center gap-2.5">
                            <span className="w-6 h-6 bg-[#262834] rounded-lg flex items-center justify-center text-[11px] console-mono font-bold text-zinc-200">
                              ;
                            </span>
                            <div>
                              <div className="text-white text-xs font-semibold">Clean Code</div>
                              <div className="text-[11px] text-[#8e92a2] tabular-nums">+10 × Combo</div>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-[#131316] border border-[#24252f] flex items-center gap-2.5">
                            <span className="w-6 h-6 bg-zinc-200 text-[#131316] rounded-full flex items-center justify-center text-[10px] font-bold">
                              ●
                            </span>
                            <div>
                              <div className="text-white text-xs font-semibold">Git Commit</div>
                              <div className="text-[11px] text-[#8e92a2] tabular-nums">+25 × Combo</div>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-[#131316] border border-[#24252f] flex items-center gap-2.5">
                            <span className="w-6 h-6 bg-[#7c4dff] text-white rounded-full flex items-center justify-center text-[11px] font-bold">
                              ★
                            </span>
                            <div>
                              <div className="text-white text-xs font-semibold">Release Star</div>
                              <div className="text-[11px] text-[#8e92a2] tabular-nums">+50 × Combo</div>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-[#131316] border border-[#24252f] flex items-center gap-2.5">
                            <span className="w-6 h-6 bg-[#f45577]/20 text-[#f45577] border border-[#f45577]/40 rounded-lg flex items-center justify-center text-[11px] font-bold">
                              ✕
                            </span>
                            <div>
                              <div className="text-white text-xs font-semibold">Syntax Bug</div>
                              <div className="text-[11px] text-[#f45577]">-1 Life</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Configuration Options */}
                      <div className="space-y-3 pt-2 border-t border-[#252630]">
                        <span className="text-xs font-bold text-white block">
                          Match Settings
                        </span>

                        {/* Wall mode */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#9ca0ae]">Wall Mode</span>
                          <button
                            type="button"
                            onClick={() => setWrapWalls((prev) => !prev)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                              wrapWalls
                                ? 'bg-[#2a2c37] text-white border-[#3a3d4d]'
                                : 'bg-[#131316] text-[#9ca0ae] border-[#262834]'
                            }`}
                          >
                            {wrapWalls ? 'Wrap Around' : 'Solid Walls'}
                          </button>
                        </div>

                        {/* Difficulty selector */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#9ca0ae]">Speed</span>
                          <div className="flex items-center gap-1 bg-[#131316] p-1 rounded-full border border-[#252630]">
                            {(['relaxed', 'normal', 'turbo'] as const).map((mode) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => setDifficulty(mode)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer ${
                                  difficulty === mode
                                    ? 'bg-[#f45577] text-white'
                                    : 'text-[#8e92a2] hover:text-white'
                                }`}
                              >
                                {mode}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Developer Quick-Command Card */}
                    <div className="p-4 rounded-[22px] bg-[#1b1c22] border border-[#272832] space-y-2.5 text-left">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">Quick Command</span>
                        <span className="text-[11px] text-[#8e92a2]">CLI Card</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#131316] border border-[#252630] flex items-center justify-between gap-2">
                        <span className="text-xs console-mono text-zinc-200 truncate">
                          $ npx aman-kumar
                        </span>
                        <button
                          type="button"
                          onClick={copyQuickInstall}
                          className="p-1.5 rounded-lg bg-[#262834] hover:bg-[#323444] text-zinc-300 hover:text-white transition-colors cursor-pointer flex-shrink-0"
                          title="Copy command"
                        >
                          {copiedCmd ? <Check className="w-3.5 h-3.5 text-[#f45577]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* =========================================================================
                  VIEW 2: COMPANION TERMINAL CONSOLE
                 ========================================================================= */}
              {activeTab === 'terminal' && (
                <div className="w-full rounded-[22px] bg-[#1b1c22] border border-[#272832] overflow-hidden shadow-xl console-mono text-left">
                  {/* Terminal Top Window Bar */}
                  <div className="flex items-center justify-between px-4 py-3 bg-[#131316] border-b border-[#252630]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#f45577] inline-block" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#7c4dff] inline-block" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8] inline-block" />
                      <span className="text-xs text-[#9ca0ae] ml-2">aman@bihta-station:~ (zsh)</span>
                    </div>
                    <span className="text-[11px] text-[#6d7180]">Patna, Bihar</span>
                  </div>

                  {/* Terminal Body */}
                  <div className="p-4 sm:p-6 bg-[#0e0f13] min-h-[300px] max-h-[420px] overflow-y-auto space-y-2 text-xs leading-relaxed">
                    {terminalHistory.map((line, idx) => (
                      <div
                        key={idx}
                        className={
                          line.type === 'input'
                            ? 'text-white font-bold'
                            : line.type === 'system'
                            ? 'text-[#7c8092]'
                            : 'text-zinc-300'
                        }
                      >
                        <pre className="console-mono whitespace-pre-wrap">{line.text}</pre>
                        {line.link && (
                          <a
                            href={line.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block mt-1 text-[#f45577] hover:underline"
                          >
                            Open Link →
                          </a>
                        )}
                      </div>
                    ))}

                    {/* Active Prompt Input */}
                    <form onSubmit={handleTerminalSubmit} className="flex items-center gap-2 pt-2">
                      <span className="text-[#f45577] font-bold">$</span>
                      <input
                        type="text"
                        value={terminalInput}
                        onChange={(e) => setTerminalInput(e.target.value)}
                        placeholder="type 'help', 'play', 'skills', or 'contact'..."
                        className="flex-1 bg-transparent border-none outline-none text-white console-mono placeholder:text-[#555866] text-xs"
                        autoFocus
                      />
                    </form>
                  </div>

                  {/* Quick Command Toolbar */}
                  <div className="p-3 bg-[#131316] border-t border-[#252630] flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#7c8092] mr-1">Quick Run:</span>
                    {[
                      { cmd: 'play', label: 'Play Game' },
                      { cmd: 'sound', label: soundEnabled ? 'Mute Audio' : 'Unmute Audio' },
                      { cmd: 'skills', label: 'Skills' },
                      { cmd: 'bca', label: 'Academic' },
                      { cmd: 'repos', label: 'Repos' },
                      { cmd: 'contact', label: 'Contact' },
                      { cmd: 'clear', label: 'Clear' },
                    ].map((item) => (
                      <button
                        key={item.cmd}
                        type="button"
                        onClick={() => {
                          setTerminalInput(item.cmd);
                          setTimeout(() => {
                            handleTerminalSubmit();
                          }, 50);
                        }}
                        className="px-3 py-1 rounded-full bg-[#1b1c22] hover:bg-[#282a36] border border-[#2b2d3a] text-[11px] text-zinc-200 hover:text-white transition-colors cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
