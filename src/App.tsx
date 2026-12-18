import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, ArrowUp } from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { DeveloperStatusBar } from './components/DeveloperStatusBar';
import { ProjectGallery } from './components/ProjectGallery';
import { SkillsSection } from './components/SkillsSection';
import { DevArcadeGame } from './components/DevArcadeGame';
import { AcademicStatus } from './components/AcademicStatus';
import { ContactForm } from './components/ContactForm';
import { Footer } from './components/Footer';
import { ThemeMode } from './types';
import { playUiClick, playUiPing } from './utils/audioFeedback';

const SmoothSection: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect reduced-motion or environments without IntersectionObserver
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    // Immediately show sections already in or above the current viewport (e.g., anchor jump or reload)
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 40) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`scroll-reveal ${visible ? 'is-visible' : ''}`}>
      {children}
    </div>
  );
};

export default function App() {
  const [isLanyardExpanded, setIsLanyardExpanded] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('portfolio-theme');
      if (saved === 'light' || saved === 'slate-gray' || saved === 'deep-black') {
        return saved;
      }
      return 'deep-black';
    } catch {
      return 'deep-black';
    }
  });

  // Global Arcade Sound State (Mute / Unmute across entire portfolio)
  const [arcadeSoundEnabled, setArcadeSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('arcade-audio-enabled');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const [soundToastMessage, setSoundToastMessage] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isGamePlaying, setIsGamePlaying] = useState(false);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);

  // Passive native scroll listener for back-to-top button visibility
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 420);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Hide floating navigation overlays if any element enters browser fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreenActive(Boolean(document.fullscreenElement));
    };
    handleFullscreenChange();
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('portfolio-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleToggleArcadeSound = () => {
    setArcadeSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('arcade-audio-enabled', String(next));
      } catch {
        // ignore
      }
      if (next) {
        playUiPing(1560, 0.065, true);
      }
      setSoundToastMessage(next ? 'Arcade Audio: Enabled [ON]' : 'Arcade Audio: Muted [OFF]');
      return next;
    });
  };

  // Auto-dismiss sound toast
  useEffect(() => {
    if (!soundToastMessage) return;
    const timer = setTimeout(() => {
      setSoundToastMessage(null);
    }, 2200);
    return () => clearTimeout(timer);
  }, [soundToastMessage]);

  // Global subtle tactile click feedback on interactive element clicks
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const clickable = target.closest('button, a, [role="button"], input[type="radio"], input[type="checkbox"]');
      if (clickable) {
        playUiClick();
      }
    };
    window.addEventListener('click', handleGlobalClick, { capture: true, passive: true });
    return () => window.removeEventListener('click', handleGlobalClick, { capture: true });
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => {
      if (prev === 'deep-black') return 'slate-gray';
      if (prev === 'slate-gray') return 'light';
      return 'deep-black';
    });
  };

  const handleSelectTheme = (mode: ThemeMode) => {
    setTheme(mode);
  };

  const handleTriggerLanyard = () => {
    setIsLanyardExpanded((prev) => !prev);
    const element = document.getElementById('academic-id');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleScrollToProjects = () => {
    const el = document.getElementById('projects');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScrollToContact = () => {
    const el = document.getElementById('contact');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen w-full overflow-x-clip ${
          theme === 'light'
            ? 'theme-light'
            : theme === 'slate-gray'
            ? 'theme-slate-gray'
            : 'theme-deep-black'
        } bg-black text-zinc-100 selection:bg-zinc-800 selection:text-white font-sans antialiased transition-colors duration-200`}
      >
        {/* Top Navbar with Theme & Global Sound Toggle */}
        <Navbar
          onTriggerLanyardPull={handleTriggerLanyard}
          isLanyardExpanded={isLanyardExpanded}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSelectTheme={handleSelectTheme}
          arcadeSoundEnabled={arcadeSoundEnabled}
          onToggleArcadeSound={handleToggleArcadeSound}
        />

        <main className="w-full overflow-x-clip">
          {/* Hero with Lanyard Badge */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          >
            <Hero
              onExploreProjects={handleScrollToProjects}
              onOpenContact={handleScrollToContact}
              isLanyardExpanded={isLanyardExpanded}
              onToggleLanyard={setIsLanyardExpanded}
            />
          </motion.div>

          {/* Live System & Developer Status Bar (Black & Slate Grey) */}
          <SmoothSection>
            <DeveloperStatusBar
              arcadeSoundEnabled={arcadeSoundEnabled}
              onToggleArcadeSound={handleToggleArcadeSound}
            />
          </SmoothSection>

          {/* Dynamic GitHub Project Gallery */}
          <SmoothSection>
            <ProjectGallery />
          </SmoothSection>

          {/* Technical Skills & Capabilities */}
          <SmoothSection>
            <SkillsSection />
          </SmoothSection>

          {/* Retro Terminal Arcade Mini-Game (Byte Runner & Console) */}
          <SmoothSection>
            <DevArcadeGame
              soundEnabled={arcadeSoundEnabled}
              onToggleSound={handleToggleArcadeSound}
              onGameActiveChange={setIsGamePlaying}
            />
          </SmoothSection>

          {/* Academic Profile: G.J. College Rambagh Bihta */}
          <SmoothSection>
            <AcademicStatus />
          </SmoothSection>

          {/* Integrated Contact Form */}
          <SmoothSection>
            <ContactForm />
          </SmoothSection>
        </main>

        {/* Footer */}
        <Footer
          onScrollToTop={handleScrollToTop}
          onOpenLanyard={handleTriggerLanyard}
        />

        {/* Floating Smooth Back-to-Top Pill (removed immediately while playing or in fullscreen) */}
        {!isGamePlaying && !isFullscreenActive && (
          <AnimatePresence>
            {showScrollTop && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                onClick={() => {
                  playUiClick();
                  handleScrollToTop();
                }}
                id="floating-scroll-to-top-btn"
                title="Back to Top"
                aria-label="Scroll to top"
                className="fixed bottom-6 left-6 z-40 flex items-center gap-1.5 px-3 py-2 rounded-full bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-750 text-xs font-mono shadow-2xl backdrop-blur-md transition-colors duration-200 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Top</span>
              </motion.button>
            )}
          </AnimatePresence>
        )}

        {/* Floating Audio Toast Notification for Instant Feedback */}
        <AnimatePresence>
          {soundToastMessage && (
            <motion.div
              id="global-sound-toast"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-zinc-950/95 border border-zinc-750 text-xs font-mono shadow-2xl backdrop-blur-md text-zinc-200 pointer-events-none"
            >
              {arcadeSoundEnabled ? (
                <Volume2 className="w-4 h-4 text-zinc-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              )}
              <span>{soundToastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
