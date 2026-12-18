import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Award,
  FileText,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  Calculator,
} from 'lucide-react';
import { AcademicCredential } from '../types';
import { playUiClick, playUiPing, playUiPop } from '../utils/audioFeedback';

interface AcademicCredentialModalProps {
  credential: AcademicCredential | null;
  allCredentials: AcademicCredential[];
  onSelectCredential: (cred: AcademicCredential) => void;
  onClose: () => void;
}

const GRADE_POINTS: Record<string, number> = {
  O: 10,
  'A+': 9,
  A: 8,
  'B+': 7,
  B: 6,
  C: 5,
};

const GRADE_OPTIONS = ['O', 'A+', 'A', 'B+', 'B', 'C'] as const;

export const AcademicCredentialModal: React.FC<AcademicCredentialModalProps> = ({
  credential,
  allCredentials,
  onSelectCredential,
  onClose,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [whatIfGrades, setWhatIfGrades] = useState<Record<string, string>>({});

  // Reset custom what-if grades and copy badge when switching credentials
  useEffect(() => {
    setWhatIfGrades({});
    setCopiedCode(false);
  }, [credential?.id]);

  // Body scroll lock & Escape / Arrow navigation while modal is open
  useEffect(() => {
    if (!credential) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiClick();
        onClose();
        return;
      }
      if (allCredentials.length > 1) {
        const idx = allCredentials.findIndex((c) => c.id === credential.id);
        if (idx === -1) return;
        if (e.key === 'ArrowRight') {
          playUiPop();
          const next = allCredentials[(idx + 1) % allCredentials.length];
          onSelectCredential(next);
        } else if (e.key === 'ArrowLeft') {
          playUiPop();
          const prev = allCredentials[(idx - 1 + allCredentials.length) % allCredentials.length];
          onSelectCredential(prev);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [credential, allCredentials, onSelectCredential, onClose]);

  const currentIndex = useMemo(() => {
    if (!credential) return -1;
    return allCredentials.findIndex((c) => c.id === credential.id);
  }, [credential, allCredentials]);

  const hasWhatIfEdits = Object.keys(whatIfGrades).length > 0;

  const marksSummary = useMemo(() => {
    if (!credential?.subjects || credential.subjects.length === 0) return null;

    let totalObtained = 0;
    let totalMax = 0;
    let totalCredits = 0;
    let officialWeightedPoints = 0;
    let simulatedWeightedPoints = 0;

    for (const sub of credential.subjects) {
      const theory = sub.theoryMarks || 0;
      const theoryMax = sub.theoryMax || 0;
      const practical = sub.practicalMarks || 0;
      const practicalMax = sub.practicalMax || 0;

      totalObtained += theory + practical;
      totalMax += theoryMax + practicalMax;
      totalCredits += sub.credits;

      const officialPts = GRADE_POINTS[sub.grade] ?? 8;
      const activeGrade = whatIfGrades[sub.code] || sub.grade;
      const activePts = GRADE_POINTS[activeGrade] ?? officialPts;

      officialWeightedPoints += officialPts * sub.credits;
      simulatedWeightedPoints += activePts * sub.credits;
    }

    const percentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : '0.0';
    const officialSgpa =
      totalCredits > 0 ? (officialWeightedPoints / totalCredits).toFixed(2) : '0.00';
    const simulatedSgpa =
      totalCredits > 0 ? (simulatedWeightedPoints / totalCredits).toFixed(2) : '0.00';

    return {
      totalObtained,
      totalMax,
      totalCredits,
      percentage,
      officialSgpa,
      simulatedSgpa,
    };
  }, [credential, whatIfGrades]);

  if (!credential) return null;

  const isMarksheet = credential.category === 'marksheet';

  const handleCopyCode = () => {
    try {
      navigator.clipboard.writeText(credential.credentialCode);
    } catch {
      // ignore clipboard errors
    }
    playUiPing(2100, 0.055);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handlePrev = () => {
    if (allCredentials.length <= 1 || currentIndex === -1) return;
    playUiPop();
    const prev =
      allCredentials[(currentIndex - 1 + allCredentials.length) % allCredentials.length];
    onSelectCredential(prev);
  };

  const handleNext = () => {
    if (allCredentials.length <= 1 || currentIndex === -1) return;
    playUiPop();
    const next = allCredentials[(currentIndex + 1) % allCredentials.length];
    onSelectCredential(next);
  };

  return (
    <div
      id="academic-credential-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="academic-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playUiClick();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl shadow-black/90 overflow-hidden my-auto text-left">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-zinc-800 flex items-start justify-between gap-4 bg-black/60">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-zinc-200 font-medium">
                {isMarksheet ? (
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <Award className="w-3.5 h-3.5 text-zinc-400" />
                )}
                <span>{credential.categoryLabel}</span>
              </span>
              <span className="text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{credential.issuedDate}</span>
              <span className="text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{credential.status}</span>
              </span>
            </div>

            <h3
              id="academic-modal-title"
              className="text-lg sm:text-xl font-bold text-white tracking-tight"
            >
              {credential.title}
            </h3>
            <p className="text-xs text-zinc-400">
              {credential.issuer} · {credential.authorityNote}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiClick();
              onClose();
            }}
            aria-label="Close credential viewer"
            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Score & Credential ID Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-black border border-zinc-800 space-y-1">
              <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium">
                Result / Distinction
              </span>
              <div className="text-lg font-bold text-white tabular-nums">
                {credential.scoreLabel}
              </div>
              <p className="text-xs text-zinc-400 tabular-nums">{credential.scoreDetail}</p>
            </div>

            <div className="p-4 rounded-xl bg-black border border-zinc-800 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-medium">
                  Credential Record Code
                </span>
                <div className="text-sm font-mono font-semibold text-zinc-100 truncate tabular-nums">
                  {credential.credentialCode}
                </div>
                <p className="text-[11px] text-zinc-500">University / Verified Track ID</p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                title="Copy credential ID"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{credential.summary}</p>

          {/* Subject Marks Breakdown + Interactive What-If SGPA Simulator */}
          {credential.subjects && credential.subjects.length > 0 && marksSummary && (
            <div className="rounded-xl bg-black border border-zinc-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-zinc-400" />
                  <span className="text-xs font-semibold text-white">
                    Subject Marks &amp; What-If SGPA Calculator
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="text-zinc-400">
                    Total:{' '}
                    <strong className="text-white">
                      {marksSummary.totalObtained} / {marksSummary.totalMax}
                    </strong>{' '}
                    ({marksSummary.percentage}%)
                  </span>
                  <span className="text-zinc-700" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-emerald-400 font-semibold">
                    {hasWhatIfEdits ? 'What-If SGPA:' : 'Calculated SGPA:'}{' '}
                    {marksSummary.simulatedSgpa}
                  </span>
                  {hasWhatIfEdits && (
                    <button
                      type="button"
                      onClick={() => {
                        playUiClick();
                        setWhatIfGrades({});
                      }}
                      className="px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-850 text-[11px] text-zinc-400 uppercase tracking-wider bg-zinc-950/60">
                      <th className="py-2.5 px-3 font-medium">Code</th>
                      <th className="py-2.5 px-3 font-medium">Subject</th>
                      <th className="py-2.5 px-3 font-medium text-right">Theory</th>
                      <th className="py-2.5 px-3 font-medium text-right">Practical</th>
                      <th className="py-2.5 px-3 font-medium text-right">Total</th>
                      <th className="py-2.5 px-3 font-medium text-center">Cr</th>
                      <th className="py-2.5 px-3 font-medium text-right">Grade (What-If)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900 tabular-nums">
                    {credential.subjects.map((sub) => {
                      const obtained = sub.theoryMarks + (sub.practicalMarks || 0);
                      const maxTotal = sub.theoryMax + (sub.practicalMax || 0);
                      const activeGrade = whatIfGrades[sub.code] || sub.grade;
                      const isModified = Boolean(
                        whatIfGrades[sub.code] && whatIfGrades[sub.code] !== sub.grade
                      );

                      return (
                        <tr key={sub.code} className="hover:bg-zinc-900/40 transition-colors">
                          <td className="py-2.5 px-3 font-mono text-zinc-400 whitespace-nowrap">
                            {sub.code}
                          </td>
                          <td className="py-2.5 px-3 text-zinc-200 font-medium">{sub.subject}</td>
                          <td className="py-2.5 px-3 text-right text-zinc-300 whitespace-nowrap">
                            {sub.theoryMarks}/{sub.theoryMax}
                          </td>
                          <td className="py-2.5 px-3 text-right text-zinc-300 whitespace-nowrap">
                            {sub.practicalMax ? `${sub.practicalMarks ?? 0}/${sub.practicalMax}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold text-white whitespace-nowrap">
                            {obtained}/{maxTotal}
                          </td>
                          <td className="py-2.5 px-3 text-center text-zinc-400">{sub.credits}</td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <select
                              aria-label={`What-if grade for ${sub.subject}`}
                              value={activeGrade}
                              onChange={(e) => {
                                playUiClick();
                                const nextGrade = e.target.value;
                                setWhatIfGrades((prev) => ({
                                  ...prev,
                                  [sub.code]: nextGrade,
                                }));
                              }}
                              className={`px-2 py-1 rounded bg-zinc-900 border text-xs font-mono cursor-pointer focus:outline-none ${
                                isModified
                                  ? 'border-emerald-500/70 text-emerald-400 font-semibold'
                                  : 'border-zinc-700 text-zinc-100'
                              }`}
                            >
                              {GRADE_OPTIONS.map((g) => (
                                <option key={g} value={g}>
                                  {g} ({GRADE_POINTS[g]})
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Key Highlights & Skills */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-black border border-zinc-800 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Key Highlights
              </h4>
              <ul className="space-y-2">
                {credential.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-black border border-zinc-800 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Covered Competencies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {credential.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              {credential.verificationUrl && (
                <div className="pt-2">
                  <a
                    href={credential.verificationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-white transition-colors"
                  >
                    <span>Verify / View Live Work</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3.5 border-t border-zinc-800 bg-black/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={allCredentials.length <= 1}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={allCredentials.length <= 1}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            {currentIndex !== -1 && (
              <span className="text-[11px] text-zinc-500 tabular-nums ml-1">
                {currentIndex + 1} / {allCredentials.length}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playUiClick();
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold cursor-pointer transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
