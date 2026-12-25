import React, { useState } from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import { ACADEMIC_TERMS } from '../data/schoolData';
import type { AcademicTerm, Milestone } from '../types/gallery';
import { filterMilestones } from '../utils/galleryLogic';
import { getValueIcon } from './RightSidebar';
import { SafeImage } from './SchoolLogo';

interface TermJourneyViewProps {
  milestones: Milestone[];
  onExploreMilestoneInFeed: (milestone: Milestone) => void;
}

export function TermJourneyView({
  milestones,
  onExploreMilestoneInFeed,
}: TermJourneyViewProps) {
  const [termFilter, setTermFilter] = useState<'Full Year' | AcademicTerm>('Full Year');

  const visibleMilestones = filterMilestones(milestones, termFilter);
  const tabOptions: ('Full Year' | AcademicTerm)[] = ['Full Year', ...ACADEMIC_TERMS];

  return (
    <div className="max-w-[1080px] mx-auto px-3.5 sm:px-6 py-5 sm:py-10 space-y-5 sm:space-y-7">
      {/* Header */}
      <div className="space-y-2 border-b border-[#1B2A49]/10 pb-5 sm:pb-6">
        <p className="text-xs font-medium text-[#0F766E]">
          Chronological Character Chronicle · 2025–2026
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B2A49] tracking-tight text-balance">
          Term Journey &amp; Character Milestones
        </h1>
        <p className="text-sm text-[#1B2A49]/70 max-w-2xl leading-relaxed">
          Follow the school year as an evolving arc of curiosity, teamwork, service, and self-confidence. Click any milestone to explore its photographs in the main feed.
        </p>
      </div>

      {/* Term Filter & Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10">
          {tabOptions.map((tab) => {
            const active = termFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setTermFilter(tab)}
                className={`min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1B2A49] text-white font-semibold'
                    : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="w-24 h-2 rounded-full bg-[#EAE1D2] overflow-hidden">
            <div
              className="h-full bg-[#F5A623] rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(15, Math.round((visibleMilestones.length / milestones.length) * 100))}%`,
              }}
            />
          </div>
          <span className="text-xs font-medium text-[#1B2A49]/65 tabular-nums whitespace-nowrap">
            {visibleMilestones.length} {visibleMilestones.length === 1 ? 'milestone' : 'milestones'}
          </span>
        </div>
      </div>

      {/* Milestones List */}
      {visibleMilestones.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1B2A49]/10 p-10 text-center space-y-2">
          <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
            No milestones recorded for {termFilter} yet
          </h2>
          <p className="text-sm text-[#1B2A49]/65">
            Select Full Year or another term to explore documented campus milestones.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleMilestones.map((milestone) => {
            const ValueIcon = getValueIcon(milestone.value);
            return (
              <article
                key={milestone.id}
                className="bg-white rounded-2xl border border-[#1B2A49]/10 p-4 sm:p-6 shadow-[0_1px_3px_rgba(27,42,73,0.04)] grid grid-cols-1 md:grid-cols-[280px_minmax(0,1fr)] gap-5 sm:gap-6 items-stretch"
              >
                <div className="aspect-[16/10] md:aspect-auto md:h-full min-h-[180px] rounded-xl overflow-hidden bg-[#EAE1D2]">
                  <SafeImage
                    src={milestone.imageUrl}
                    alt={milestone.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-col justify-between gap-4 py-1">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#1B2A49]/60">
                      <span className="font-semibold text-[#D97706] tabular-nums">
                        {milestone.orderLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{milestone.academicYear}</span>
                      <span aria-hidden="true">·</span>
                      <span>{milestone.term}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#1B2A49]/45" />
                        <span>{milestone.month}</span>
                      </span>
                    </div>

                    <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-[#1B2A49] leading-tight">
                      {milestone.title}
                    </h2>
                    <p className="text-sm text-[#1B2A49]/75 leading-relaxed">
                      {milestone.summary}
                    </p>

                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/10 text-xs font-medium text-[#1B2A49]">
                        <ValueIcon className="w-3.5 h-3.5 text-[#0F766E]" />
                        <span>{milestone.value}</span>
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#1B2A49]/8 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#1B2A49]/60">
                      Stream: <strong className="font-medium text-[#1B2A49]">{milestone.stream}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onExploreMilestoneInFeed(milestone)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/12 text-xs font-semibold text-[#1B2A49] hover:bg-[#1B2A49] hover:text-white transition-colors whitespace-nowrap shrink-0 w-full sm:w-auto"
                    >
                      <span>View Stories in Feed</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
