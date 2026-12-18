import React, { useState, useRef, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Mail,
  Send,
  CheckCircle2,
  Copy,
  Check,
  Github,
  Instagram,
  Linkedin,
  MapPin,
  ArrowUpRight,
  Sparkles,
  PartyPopper
} from 'lucide-react';
import { studentProfile } from '../data/portfolioData';
import { ContactFormData } from '../types';
import { playUiClick, playUiPing, playVictoryFanfare } from '../utils/audioFeedback';

export const ContactForm: React.FC = () => {
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    subject: '',
    inquiryType: 'internship',
    message: '',
  });

  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (e.target.tagName === 'SELECT') {
      playUiClick();
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (validationError) setValidationError(null);
  };

  const getCelebrationColors = (): string[] => {
    const isLightTheme =
      typeof document !== 'undefined' &&
      Boolean(document.querySelector('.theme-light'));
    if (isLightTheme) {
      return ['#10b981', '#0284c7', '#f59e0b', '#6366f1', '#e11d48', '#0f172a'];
    }
    return ['#34d399', '#38bdf8', '#fbbf24', '#a78bfa', '#fb7185', '#f4f4f5'];
  };

  const handleCopyEmail = (e?: React.MouseEvent) => {
    try {
      navigator.clipboard.writeText(studentProfile.email);
    } catch {
      // Fallback
    }

    setCopiedEmail(true);
    playUiPing(2150, 0.06);

    // Subtle tactile confetti burst from button origin
    try {
      let originX = 0.5;
      let originY = 0.5;

      if (e && e.clientX && e.clientY) {
        originX = Math.max(0.05, Math.min(0.95, e.clientX / window.innerWidth));
        originY = Math.max(0.05, Math.min(0.95, e.clientY / window.innerHeight));
      }

      const palette = getCelebrationColors();

      confetti({
        particleCount: 36,
        spread: 55,
        startVelocity: 26,
        origin: { x: originX, y: originY },
        colors: palette,
        ticks: 140,
        gravity: 1.2,
        scalar: 0.8,
        zIndex: 150,
        shapes: ['circle', 'square'],
        disableForReducedMotion: true,
      });

      const followUpId = window.setTimeout(() => {
        confetti({
          particleCount: 16,
          angle: 90,
          spread: 45,
          startVelocity: 18,
          origin: { x: originX, y: Math.max(0, originY - 0.02) },
          colors: palette,
          ticks: 120,
          gravity: 1.0,
          scalar: 0.7,
          zIndex: 150,
          disableForReducedMotion: true,
        });
      }, 70);
      timersRef.current.push(followUpId);
    } catch {
      // Graceful fallback
    }

    const resetCopyId = window.setTimeout(() => setCopiedEmail(false), 2600);
    timersRef.current.push(resetCopyId);
  };

  /**
   * Multi-wave celebratory confetti choreography anchored to the contact card on successful submission
   */
  const triggerSuccessConfetti = useCallback(() => {
    try {
      const palette = getCelebrationColors();
      let centerX = 0.62;
      let centerY = 0.52;

      if (formCardRef.current && window.innerWidth > 0 && window.innerHeight > 0) {
        const rect = formCardRef.current.getBoundingClientRect();
        centerX = Math.max(0.15, Math.min(0.85, (rect.left + rect.width / 2) / window.innerWidth));
        centerY = Math.max(0.18, Math.min(0.78, (rect.top + rect.height * 0.45) / window.innerHeight));
      }

      // Wave 1: Primary center firework + angled twin side cannons
      confetti({
        particleCount: 54,
        spread: 82,
        startVelocity: 38,
        decay: 0.91,
        origin: { x: centerX, y: centerY },
        colors: palette,
        ticks: 220,
        gravity: 1.05,
        scalar: 0.95,
        zIndex: 150,
        shapes: ['circle', 'square', 'star'],
        disableForReducedMotion: true,
      });

      confetti({
        particleCount: 38,
        angle: 58,
        spread: 56,
        startVelocity: 44,
        origin: { x: Math.max(0.08, centerX - 0.34), y: Math.min(0.85, centerY + 0.14) },
        colors: palette,
        ticks: 230,
        gravity: 1.05,
        scalar: 0.9,
        zIndex: 150,
        shapes: ['circle', 'square'],
        disableForReducedMotion: true,
      });

      confetti({
        particleCount: 38,
        angle: 122,
        spread: 56,
        startVelocity: 44,
        origin: { x: Math.min(0.92, centerX + 0.34), y: Math.min(0.85, centerY + 0.14) },
        colors: palette,
        ticks: 230,
        gravity: 1.05,
        scalar: 0.9,
        zIndex: 150,
        shapes: ['circle', 'square'],
        disableForReducedMotion: true,
      });

      // Wave 2: Elevated star crest burst
      const t1 = window.setTimeout(() => {
        confetti({
          particleCount: 30,
          spread: 100,
          startVelocity: 26,
          decay: 0.93,
          origin: { x: centerX, y: Math.max(0.12, centerY - 0.08) },
          colors: palette,
          ticks: 210,
          gravity: 0.85,
          scalar: 0.85,
          zIndex: 150,
          shapes: ['star', 'circle'],
          disableForReducedMotion: true,
        });
      }, 150);

      // Wave 3: Soft fluttering confetti cascade
      const t2 = window.setTimeout(() => {
        confetti({
          particleCount: 22,
          angle: 75,
          spread: 60,
          startVelocity: 22,
          drift: 0.4,
          origin: { x: Math.max(0.12, centerX - 0.2), y: Math.max(0.1, centerY - 0.15) },
          colors: palette,
          ticks: 240,
          gravity: 0.72,
          scalar: 0.78,
          zIndex: 150,
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: 22,
          angle: 105,
          spread: 60,
          startVelocity: 22,
          drift: -0.4,
          origin: { x: Math.min(0.88, centerX + 0.2), y: Math.max(0.1, centerY - 0.15) },
          colors: palette,
          ticks: 240,
          gravity: 0.72,
          scalar: 0.78,
          zIndex: 150,
          disableForReducedMotion: true,
        });
      }, 310);

      timersRef.current.push(t1, t2);
    } catch {
      // Graceful fallback if confetti fails
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setValidationError('Please enter your name.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setValidationError('Please enter a valid email.');
      return;
    }
    if (!formData.message.trim()) {
      setValidationError('Please write a short message.');
      return;
    }

    clearScheduledTimers();
    setStatus('submitting');
    const submitTimer = window.setTimeout(() => {
      setStatus('success');
      triggerSuccessConfetti();
      playVictoryFanfare(0.12);
    }, 520);
    timersRef.current.push(submitTimer);
  };

  const resetForm = () => {
    clearScheduledTimers();
    setFormData({
      name: '',
      email: '',
      subject: '',
      inquiryType: 'internship',
      message: '',
    });
    setStatus('idle');
  };

  const mailtoUrl = `mailto:${studentProfile.email}?subject=${encodeURIComponent(
    `[${formData.inquiryType.toUpperCase()}] ${formData.subject || 'Portfolio Inquiry'} - ${formData.name}`
  )}&body=${encodeURIComponent(
    `Hi Aman,\n\nName: ${formData.name}\nEmail: ${formData.email}\nTopic: ${formData.inquiryType}\n\nMessage:\n${formData.message}\n`
  )}`;

  return (
    <section id="contact" className="py-16 sm:py-20 bg-black border-b border-zinc-900 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Section Header */}
        <div className="text-left max-w-2xl space-y-1.5 mb-10 pb-6 border-b border-zinc-800">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Mail className="w-3.5 h-3.5 text-zinc-400" />
            <span>Contact</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Get in Touch
          </h2>
          <p className="text-sm text-zinc-400">
            Have an internship opening, a project idea, or a question about my work? Send a direct note or copy my email.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Direct Info Card */}
          <div className="lg:col-span-5 space-y-4 text-left">
            <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                  Direct Channels
                </span>
                <h3 className="text-lg font-bold text-white">
                  Aman Kumar
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  BCA 2nd Year, G.J. College Rambagh Bihta
                </p>
              </div>

              {/* Email channel */}
              <div className="p-3.5 rounded-lg bg-black border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Direct Email
                  </span>
                  {copiedEmail && (
                    <span className="text-[11px] font-medium text-zinc-200 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-white" />
                      Copied!
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                    <span className="text-xs font-medium text-zinc-200 truncate select-all">
                      {studentProfile.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    id="contact-copy-email-btn"
                    onClick={(e) => handleCopyEmail(e)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0 border ${
                      copiedEmail
                        ? 'bg-white text-black border-white shadow-sm'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border-zinc-750 hover:border-zinc-600 active:scale-95'
                    }`}
                    title="Copy Aman's email to clipboard"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-black stroke-[3]" />
                        <span>Email Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* GitHub channel */}
              <div className="p-3 rounded-lg bg-black border border-zinc-800 space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400 block">
                  GitHub Profile
                </span>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Github className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                    <span className="text-xs font-medium text-zinc-200 truncate">
                      @{studentProfile.githubUsername}
                    </span>
                  </div>
                  <a
                    href={studentProfile.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors flex items-center gap-1 text-xs font-medium flex-shrink-0"
                  >
                    <span>Profile</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Instagram channel */}
              <div className="p-3 rounded-lg bg-black border border-zinc-800 space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400 block">
                  Instagram
                </span>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Instagram className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                    <span className="text-xs font-medium text-zinc-200 truncate">
                      @{studentProfile.instagramUsername}
                    </span>
                  </div>
                  <a
                    href={studentProfile.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors flex items-center gap-1 text-xs font-medium flex-shrink-0"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* LinkedIn channel */}
              <div className="p-3 rounded-lg bg-black border border-zinc-800 space-y-1.5">
                <span className="text-[11px] font-medium text-zinc-400 block">
                  LinkedIn
                </span>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Linkedin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                    <span className="text-xs font-medium text-zinc-200 truncate">
                      {studentProfile.linkedinUsername}
                    </span>
                  </div>
                  <a
                    href={studentProfile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors flex items-center gap-1 text-xs font-medium flex-shrink-0"
                  >
                    <span>Connect</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Location */}
              <div className="p-3 rounded-lg bg-black border border-zinc-800 space-y-1">
                <span className="text-[11px] font-medium text-zinc-400 block">
                  Location
                </span>
                <div className="flex items-start gap-2 text-xs text-zinc-300">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium text-white block">Bihta, Patna, Bihar, India</span>
                    <span className="text-zinc-400 text-[11px]">G.J. College Rambagh Bihta</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Form */}
          <div className="lg:col-span-7">
            <div
              ref={formCardRef}
              className="p-6 rounded-xl bg-zinc-950 border border-zinc-800 text-left"
            >
              {status === 'success' ? (
                /* Success State */
                <div className="py-10 px-4 text-center space-y-3.5 animate-victory-popup">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-white">
                      Message Ready{formData.name.trim() ? `, ${formData.name.trim().split(' ')[0]}` : ''}
                    </h3>
                    <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
                      Click below to launch your email client and send your note directly to{' '}
                      <span className="font-medium text-zinc-200">{studentProfile.email}</span>.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <a
                      href={mailtoUrl}
                      className="w-full sm:w-auto px-5 py-2 rounded-lg bg-white text-black font-semibold text-xs flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors whitespace-nowrap"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Open Mail Client</span>
                    </a>

                    <button
                      type="button"
                      id="success-copy-email-btn"
                      onClick={(e) => handleCopyEmail(e)}
                      className={`w-full sm:w-auto px-4 py-2 rounded-lg text-xs font-medium border transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        copiedEmail
                          ? 'bg-zinc-100 text-black border-white'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700 hover:border-zinc-600'
                      }`}
                      title="Copy email to clipboard"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-black stroke-[3]" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-zinc-400" />
                          <span>Copy Email</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      id="success-replay-confetti-btn"
                      onClick={() => {
                        triggerSuccessConfetti();
                        playVictoryFanfare(0.1);
                      }}
                      className="w-full sm:w-auto px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white text-xs font-medium border border-zinc-700 hover:border-zinc-600 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      title="Replay celebration confetti"
                    >
                      <PartyPopper className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Celebrate</span>
                    </button>

                    <button
                      type="button"
                      onClick={resetForm}
                      className="w-full sm:w-auto px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium border border-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Write Another
                    </button>
                  </div>
                </div>
              ) : (
                /* Form */
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="border-b border-zinc-900 pb-3 mb-1 flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">
                      Leave a Message
                    </h3>
                    <button
                      type="button"
                      id="form-quick-copy-email-btn"
                      onClick={(e) => handleCopyEmail(e)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer border ${
                        copiedEmail
                          ? 'bg-white text-black border-white shadow-sm'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800 hover:border-zinc-700 active:scale-95'
                      }`}
                      title="Quickly copy Aman's email to clipboard"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3 h-3 text-black stroke-[3]" />
                          <span className="font-semibold">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-zinc-400" />
                          <span>Copy Email</span>
                        </>
                      )}
                    </button>
                  </div>

                  {validationError && (
                    <div className="p-2.5 rounded-lg bg-zinc-900 border border-red-900/60 text-red-300 text-xs">
                      {validationError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="contact-name" className="text-xs font-medium text-zinc-300 block">
                        Your Name <span className="text-zinc-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="contact-name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full px-3 py-2 rounded-lg bg-black border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-white placeholder-zinc-600 transition-colors"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="contact-email" className="text-xs font-medium text-zinc-300 block">
                        Email Address <span className="text-zinc-500">*</span>
                      </label>
                      <input
                        type="email"
                        id="contact-email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="e.g. rahul@example.com"
                        className="w-full px-3 py-2 rounded-lg bg-black border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-white placeholder-zinc-600 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="contact-inquiry-type" className="text-xs font-medium text-zinc-300 block">
                        Inquiry Type
                      </label>
                      <select
                        id="contact-inquiry-type"
                        name="inquiryType"
                        value={formData.inquiryType}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 rounded-lg bg-black border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-white transition-colors cursor-pointer"
                      >
                        <option value="internship">Front-End Internship</option>
                        <option value="job">Junior Developer Role</option>
                        <option value="freelance">Freelance Web Project</option>
                        <option value="collaboration">Open Source Collaboration</option>
                        <option value="general">General Inquiry</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="contact-subject" className="text-xs font-medium text-zinc-300 block">
                        Subject Line
                      </label>
                      <input
                        type="text"
                        id="contact-subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleInputChange}
                        placeholder="e.g. Front-End Opportunity"
                        className="w-full px-3 py-2 rounded-lg bg-black border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-white placeholder-zinc-600 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="contact-message" className="text-xs font-medium text-zinc-300 block">
                      Message <span className="text-zinc-500">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      value={formData.message}
                      onChange={handleInputChange}
                      placeholder="Hi Aman, I checked out your portfolio and repositories..."
                      className="w-full px-3 py-2 rounded-lg bg-black border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-white placeholder-zinc-600 transition-colors resize-none"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-4">
                    <span className="text-xs text-zinc-400">
                      Delivered to {studentProfile.email}
                    </span>

                    <button
                      type="submit"
                      disabled={status === 'submitting'}
                      id="contact-submit-btn"
                      className="px-5 py-2 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {status === 'submitting' ? (
                        <span>Sending...</span>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit Message</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
