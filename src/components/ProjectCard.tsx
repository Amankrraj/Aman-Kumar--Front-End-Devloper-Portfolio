import React from 'react';
import {
  Star,
  GitFork,
  ExternalLink,
  Github,
  CheckCircle,
  Play
} from 'lucide-react';
import { Project } from '../types';
import { studentProfile } from '../data/portfolioData';
import { playUiClick, playUiPing } from '../utils/audioFeedback';
import { ProjectThumbnailPreview } from './ProjectThumbnailPreview';

interface ProjectCardProps {
  project: Project;
  onOpenPreview?: (project: Project) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onOpenPreview }) => {
  return (
    <article
      id={`project-card-${project.name}`}
      onClick={() => playUiClick(0.025)}
      className="w-full rounded-xl bg-zinc-950 border border-zinc-850 hover:border-zinc-700 p-5 flex flex-col justify-between shadow-xl shadow-black/60 transition-colors text-left relative overflow-hidden group"
    >
      <div className="space-y-3.5">
        {/* Header: Language, Featured label, and Stats */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: project.languageColor || '#71717a' }}
            />
            {project.language || 'Web'}
          </span>

          <div className="flex items-center gap-2.5">
            {project.featured && (
              <span className="text-[11px] font-semibold text-zinc-300">
                Featured
              </span>
            )}
            <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
              <span className="flex items-center gap-1" title={`${project.stars} GitHub stars`}>
                <Star className="w-3.5 h-3.5 text-zinc-400" />
                <span>{project.stars}</span>
              </span>
              {project.forks > 0 && (
                <span className="flex items-center gap-1" title={`${project.forks} forks`}>
                  <GitFork className="w-3.5 h-3.5 text-zinc-500" />
                  <span>{project.forks}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Thumbnail Preview */}
        <ProjectThumbnailPreview
          project={project}
          onOpenPreview={() => {
            playUiPing();
            onOpenPreview?.(project);
          }}
        />

        {/* Title & Repository Path */}
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight group-hover:text-zinc-100 transition-colors line-clamp-1">
            {project.title || project.name}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 truncate">
            {studentProfile.githubUsername}/{project.name}
          </p>
        </div>

        {/* Description */}
        <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
          {project.description || project.detailedDescription}
        </p>

        {/* Highlights / Features */}
        {project.highlights && project.highlights.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-semibold text-zinc-400 block">
              Key Highlights
            </span>
            {project.highlights.slice(0, 2).map((item, idx) => (
              <div key={idx} className="flex items-start gap-1.5 text-xs text-zinc-300">
                <CheckCircle className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0 mt-0.5" />
                <span className="line-clamp-1 text-xs text-zinc-300">{item}</span>
              </div>
            ))}
          </div>
        )}

        {/* Topics / Tech Tags */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-[11px] text-zinc-400">
          {(project.topics || []).slice(0, 4).map((topic, idx) => (
            <span
              key={topic}
              onClick={(e) => {
                e.stopPropagation();
                playUiClick();
              }}
              className="cursor-default"
            >
              {idx > 0 && <span className="mr-2.5 text-zinc-700">·</span>}
              {topic}
            </span>
          ))}
        </div>
      </div>

      {/* Direct Action Buttons Footer */}
      <div className="pt-4 mt-4 border-t border-zinc-900 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playUiPing();
            onOpenPreview?.(project);
          }}
          id={`project-demo-btn-${project.name}`}
          className="py-2 px-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-100 hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 border border-zinc-700 hover:border-zinc-500 transition-colors cursor-pointer whitespace-nowrap"
          title={`Launch interactive demo for ${project.title || project.name}`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Demo</span>
        </button>

        <a
          href={project.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.stopPropagation();
            playUiClick();
          }}
          id={`project-github-btn-${project.name}`}
          className="py-2 px-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white font-medium text-xs flex items-center justify-center gap-1.5 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer whitespace-nowrap"
          title={`View ${project.name} on GitHub`}
        >
          <Github className="w-3.5 h-3.5" />
          <span>Code</span>
        </a>

        <a
          href={project.liveUrl || project.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.stopPropagation();
            playUiPing();
          }}
          id={`project-live-btn-${project.name}`}
          className="py-2 px-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          title={`Open live deployment for ${project.title || project.name}`}
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Live</span>
        </a>
      </div>
    </article>
  );
};
