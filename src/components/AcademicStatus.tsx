import React, { useState, useMemo } from 'react';
import {
  GraduationCap,
  BookOpen,
  School,
  CheckCircle2,
  Award,
  FileText,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import {
  academicTimeline,
  academicCredentials,
  studentProfile,
} from '../data/portfolioData';
import { AcademicCredential, AcademicCredentialCategory } from '../types';
import { playUiClick, playUiPing } from '../utils/audioFeedback';
import { AcademicCredentialModal } from './AcademicCredentialModal';

type CredentialFilter = 'all' | AcademicCredentialCategory;

export const AcademicStatus: React.FC = () => {
  const [filter, setFilter] = useState<CredentialFilter>('all');
  const [selectedCredential, setSelectedCredential] =
    useState<AcademicCredential | null>(null);

  const filteredCredentials = useMemo(() => {
    if (filter === 'all') return academicCredentials;
    return academicCredentials.filter((item) => item.category === filter);
  }, [filter]);

  const handleOpenCredential = (cred: AcademicCredential) => {
    playUiPing();
    setSelectedCredential(cred);
  };

  return (
    <section
      id="education"
      className="py-16 sm:py-20 bg-black border-b border-zinc-900 relative"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-left max-w-2xl space-y-1.5 mb-10 pb-6 border-b border-zinc-800">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <GraduationCap className="w-3.5 h-3.5 text-zinc-400" />
            <span>Education</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Academic Background
          </h2>
          <p className="text-sm text-zinc-400">
            Currently enrolled in the Bachelor of Computer Applications (BCA)
            program at G.J. College Rambagh, Bihta (Patliputra University).
          </p>
        </div>

        {/* Current College Card */}
        <div className="mb-12 p-6 rounded-xl bg-zinc-950 border border-zinc-800 relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3 text-left">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 font-medium">
                <span className="text-zinc-200 font-semibold">
                  BCA 2nd Year (Regular)
                </span>
                <span className="text-zinc-600" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">2024 – 2027</span>
                <span className="text-zinc-600" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums text-emerald-400">
                  8.73 Year-1 CGPA
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold text-white">
                G.J. College Rambagh, Bihta
              </h3>

              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Constituent college under Patliputra University (PPU), Patna,
                situated in Bihta, Bihar. The curriculum covers core computer
                science subjects, programming in C/C++, DBMS, and web technology
                foundations.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 text-xs">
                <div className="p-2.5 rounded-lg bg-black border border-zinc-800">
                  <span className="text-[11px] font-medium text-zinc-400 block mb-0.5">
                    Department
                  </span>
                  <span className="text-zinc-100 font-semibold">
                    Computer Applications
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-black border border-zinc-800">
                  <span className="text-[11px] font-medium text-zinc-400 block mb-0.5">
                    Location
                  </span>
                  <span className="text-zinc-100 font-semibold">
                    Bihta, Patna (Bihar)
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-black border border-zinc-800 col-span-2 sm:col-span-1">
                  <span className="text-[11px] font-medium text-zinc-400 block mb-0.5">
                    Status
                  </span>
                  <span className="text-zinc-100 font-semibold">
                    Enrolled (2nd Year)
                  </span>
                </div>
              </div>
            </div>

            {/* Right details box */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center p-5 rounded-lg bg-black border border-zinc-850 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300">
                <School className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">
                  Patliputra University
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Roll:{' '}
                  <span className="text-zinc-200 font-medium tabular-nums">
                    {studentProfile.rollNo}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenCredential(academicCredentials[1])}
                className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Open Latest Marksheet</span>
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Marksheets & Front-End Credentials Showcase */}
        <div id="academic-credentials" className="mb-12 space-y-5 text-left">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-zinc-400" />
                <span>BCA Marksheets & Front-End Credentials</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Inspect semester-by-semester PPU marksheets, calculate what-if SGPA, or verify technical certificates.
              </p>
            </div>

            {/* Segmented Filter Control */}
            <div
              role="group"
              aria-label="Filter academic credentials"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-950 border border-zinc-800 self-start sm:self-auto"
            >
              {(
                [
                  { key: 'all', label: 'All Records' },
                  { key: 'marksheet', label: 'Marksheets' },
                  { key: 'frontend', label: 'Front-End' },
                  { key: 'honor', label: 'Honors' },
                ] as { key: CredentialFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setFilter(tab.key);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    filter === tab.key
                      ? 'bg-white text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Column Credentials Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCredentials.map((cred) => {
              const isMarksheet = cred.category === 'marksheet';
              return (
                <article
                  key={cred.id}
                  onClick={() => handleOpenCredential(cred)}
                  className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-600 flex flex-col justify-between space-y-4 transition-colors cursor-pointer group"
                >
                  <div className="space-y-2.5">
                    {/* Clean Unboxed Metadata Header */}
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                      <div className="inline-flex items-center gap-1.5 min-w-0">
                        {isMarksheet ? (
                          <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        ) : (
                          <Award className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        )}
                        <span className="truncate">{cred.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums shrink-0">{cred.issuedDate}</span>
                      </div>
                      <ShieldCheck
                        className="w-3.5 h-3.5 text-emerald-400 shrink-0"
                        aria-label={cred.status}
                      />
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-white group-hover:text-zinc-100 leading-snug">
                        {cred.shortTitle}
                      </h4>
                      <p className="text-xs text-zinc-400 mt-0.5 truncate">
                        {cred.issuer}
                      </p>
                    </div>

                    <div className="text-xs font-mono text-zinc-200 tabular-nums pt-0.5">
                      {cred.scoreLabel}{' '}
                      <span className="text-zinc-500 font-sans">
                        · {cred.scoreDetail}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                      {cred.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-zinc-900 space-y-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-400">
                      {cred.skills.slice(0, 3).map((skill, idx) => (
                        <React.Fragment key={skill}>
                          {idx > 0 && (
                            <span className="text-zinc-700" aria-hidden="true">
                              ·
                            </span>
                          )}
                          <span>{skill}</span>
                        </React.Fragment>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-zinc-500 tabular-nums truncate">
                        {cred.credentialCode}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenCredential(cred);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Education History List */}
        <div className="space-y-4 text-left">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-zinc-400" />
            <span>Timeline</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {academicTimeline.map((item, index) => (
              <div
                key={index}
                className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                    <span className="font-semibold text-zinc-200 tabular-nums">
                      {item.period}
                    </span>
                    <span className="text-zinc-400 font-medium">
                      {item.status}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-white mb-0.5">
                    {item.degree}
                  </h4>
                  <p className="text-xs text-zinc-400 font-medium mb-2">
                    {item.institution} · {item.university}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-900 space-y-1.5">
                  {item.highlights.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 text-xs text-zinc-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Certificate & Marksheet Modal Viewer */}
      <AcademicCredentialModal
        credential={selectedCredential}
        allCredentials={
          selectedCredential &&
          filteredCredentials.some((c) => c.id === selectedCredential.id)
            ? filteredCredentials
            : academicCredentials
        }
        onSelectCredential={setSelectedCredential}
        onClose={() => setSelectedCredential(null)}
      />
    </section>
  );
};

