import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  FlaskConical,
  HeartHandshake,
  Sparkles,
  Sun,
  Trophy,
  Users,
} from 'lucide-react';
import { ACADEMIC_MONTHS, ACADEMIC_TERMS } from '../data/schoolData';
import type { AcademicTerm, Milestone } from '../types/gallery';
import { filterMilestones } from '../utils/galleryLogic';
import { getValueIcon } from './RightSidebar';
import { SafeImage } from './SchoolLogo';

interface TermJourneyViewProps {
  milestones: Milestone[];
  onExploreMilestoneInFeed: (milestone: Milestone) => void;
}

function getMilestoneIcon(milestone: Milestone) {
  const key = `${milestone.title} ${milestone.searchTag}`.toLowerCase();
  if (key.includes('yoga') || key.includes('morning') || key.includes('dawn')) return Sun;
  if (key.includes('science') || key.includes('solar')) return FlaskConical;
  if (key.includes('sport') || key.includes('relay')) return Trophy;
  if (key.includes('seva') || key.includes('service') || key.includes('community')) {
    return HeartHandshake;
  }
  if (key.includes('annual') || key.includes('lantern')) return Sparkles;
  if (key.includes('children') || key.includes('unity')) return Users;
  return getValueIcon(milestone.value);
}

function sortByAcademicCalendar(list: Milestone[]): Milestone[] {
  return [...list].sort((a, b) => {
    const idxA = ACADEMIC_MONTHS.indexOf(a.month);
    const idxB = ACADEMIC_MONTHS.indexOf(b.month);
    if (idxA !== -1 && idxB !== -1 && idxA !== idxB) {
      return idxA - idxB;
    }
    return a.orderLabel.localeCompare(b.orderLabel);
  });
}

export function TermJourneyView({
  milestones,
  onExploreMilestoneInFeed,
}: TermJourneyViewProps) {
  const [termFilter, setTermFilter] = useState<'Full Year' | AcademicTerm>('Full Year');

  const visibleMilestones = useMemo(
    () => sortByAcademicCalendar(filterMilestones(milestones, termFilter)),
    [milestones, termFilter]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    visibleMilestones[0]?.id ?? null
  );

  useEffect(() => {
    if (visibleMilestones.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !visibleMilestones.some((m) => m.id === selectedId)) {
      setSelectedId(visibleMilestones[0].id);
    }
  }, [visibleMilestones, selectedId]);

  const activeIndex = visibleMilestones.findIndex((m) => m.id === selectedId);
  const activeMilestone = activeIndex >= 0 ? visibleMilestones[activeIndex] : null;
  const tabOptions: ('Full Year' | AcademicTerm)[] = ['Full Year', ...ACADEMIC_TERMS];

  // Build wavy golden dashed connector matching node centers across viewBox width 1000
  const wavePathD = useMemo(() => {
    const count = visibleMilestones.length;
    if (count === 0) return '';
    if (count === 1) {
      return 'M 180 50 Q 340 42 500 50 T 820 50';
    }
    const step = 100 / count;
    const points = visibleMilestones.map((_, i) => ({
      x: (i * step + step / 2) * 10,
      y: 50,
    }));
    const startX = Math.max(12, points[0].x - step * 4.5);
    const endX = Math.min(988, points[points.length - 1].x + step * 4.5);
    let d = `M ${startX} 54`;
    const firstCtrlX = (startX + points[0].x) / 2;
    d += ` Q ${firstCtrlX} 44 ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const midX = (p0.x + p1.x) / 2;
      const archY = i % 2 === 0 ? 38 : 62;
      d += ` Q ${midX} ${archY} ${p1.x} ${p1.y}`;
    }
    const last = points[points.length - 1];
    const lastCtrlX = (last.x + endX) / 2;
    d += ` Q ${lastCtrlX} ${count % 2 === 0 ? 44 : 58} ${endX} 48`;
    return d;
  }, [visibleMilestones]);

  const handleStep = (delta: number) => {
    if (visibleMilestones.length === 0 || activeIndex < 0) return;
    const nextIdx = (activeIndex + delta + visibleMilestones.length) % visibleMilestones.length;
    setSelectedId(visibleMilestones[nextIdx].id);
  };

  return (
    <div className="relative overflow-hidden bg-[#FDFBF7]">
      {/* Subtle golden arc geometry framing the timeline without crossing header prose */}
      <svg
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-44 w-full h-[460px] hidden md:block"
        viewBox="0 0 1440 460"
        fill="none"
        preserveAspectRatio="xMidYMin slice"
      >
        <path
          d="M 190 40 Q 430 130 560 460"
          stroke="#E7DFC9"
          strokeWidth="26"
          strokeLinecap="round"
          opacity="0.42"
        />
        <path
          d="M 760 12 A 400 400 0 0 1 820 460"
          stroke="#DCC680"
          strokeWidth="2"
          strokeDasharray="10 14"
          opacity="0.52"
        />
        <path
          d="M 670 10 L 1160 240"
          stroke="#E2D3A0"
          strokeWidth="1.75"
          strokeDasharray="12 12"
          opacity="0.42"
        />
      </svg>

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 sm:space-y-12">
        {/* Section Heading + Hairline Rule + Term Filter */}
        <header className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <h1 className="font-display text-3xl sm:text-[40px] font-semibold text-[#1B2A49] tracking-tight whitespace-nowrap shrink-0">
                Term Journey
              </h1>
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-full bg-[#C4A63B] text-white flex items-center justify-center shrink-0"
              >
                <Compass className="w-5 h-5" strokeWidth={1.75} />
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:block flex-1 h-px bg-[#1B2A49]/10 ml-2"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filter journey by term"
              className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] border border-[#C9A63B]/25 overflow-x-auto no-scrollbar max-w-full sm:inline-flex shrink-0"
            >
              {tabOptions.map((tab) => {
                const active = termFilter === tab;
                return (
                  <button
                    key={tab}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setTermFilter(tab)}
                    className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
          </div>

          <p className="text-sm text-[#1B2A49]/68 max-w-2xl leading-relaxed">
            Follow the school year along a golden path of reflection, curiosity, teamwork, and seva. Select any circle to inspect its photograph and character story.
          </p>
        </header>

        {/* Empty State */}
        {visibleMilestones.length === 0 ? (
          <div className="rounded-2xl border border-[#C9A63B]/30 bg-white/80 p-10 text-center space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
              No milestones recorded for {termFilter} yet
            </h2>
            <p className="text-sm text-[#1B2A49]/65">
              Select Full Year or another term to explore documented campus milestones.
            </p>
          </div>
        ) : (
          <>
            {/* DESKTOP / TABLET PANORAMIC HORIZONTAL TIMELINE (matches reference template) */}
            <section
              aria-label="Academic year milestone timeline"
              className="hidden md:block py-4"
            >
              <div className="relative flex flex-col">
                {/* Upper Row: vertical labels pointing up from even nodes */}
                <div
                  className="grid items-end h-[196px] pb-4"
                  style={{
                    gridTemplateColumns: `repeat(${visibleMilestones.length}, minmax(0, 1fr))`,
                  }}
                >
                  {visibleMilestones.map((milestone, idx) => {
                    const isAbove = idx % 2 === 0;
                    const isActive = milestone.id === activeMilestone?.id;
                    if (!isAbove) {
                      return <div key={`top-${milestone.id}`} />;
                    }
                    return (
                      <div key={`top-${milestone.id}`} className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => setSelectedId(milestone.id)}
                          className="group flex flex-col items-start gap-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A63B]/60 rounded-md p-1 transition-opacity"
                          style={{
                            writingMode: 'vertical-rl',
                            transform: 'rotate(180deg)',
                          }}
                        >
                          <span className="text-[11px] font-medium tracking-wide text-[#946E0D] tabular-nums whitespace-nowrap">
                            {milestone.month} · {milestone.term}
                          </span>
                          <span
                            className={`text-[15px] leading-snug font-medium max-h-[172px] transition-colors ${
                              isActive
                                ? 'text-[#1B2A49] font-semibold'
                                : 'text-[#1B2A49]/80 group-hover:text-[#946E0D]'
                            }`}
                          >
                            {milestone.title}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Middle Track: golden dashed wavy line + circular icon nodes */}
                <div className="relative h-[88px] flex items-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 1000 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <path
                      d={wavePathD}
                      fill="none"
                      stroke="#D3B962"
                      strokeWidth="2.2"
                      strokeDasharray="7 6"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>

                  <div
                    className="relative z-10 w-full grid items-center"
                    style={{
                      gridTemplateColumns: `repeat(${visibleMilestones.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {visibleMilestones.map((milestone) => {
                      const Icon = getMilestoneIcon(milestone);
                      const isActive = milestone.id === activeMilestone?.id;
                      return (
                        <div key={`node-${milestone.id}`} className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => setSelectedId(milestone.id)}
                            aria-label={`Select milestone: ${milestone.title} (${milestone.month})`}
                            aria-pressed={isActive}
                            className={`w-[58px] h-[58px] rounded-full border-[1.75px] flex items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C4A63B]/35 ${
                              isActive
                                ? 'bg-[#C4A63B] border-[#9A7A16] text-white scale-110 shadow-[0_6px_18px_rgba(196,166,59,0.32)]'
                                : 'bg-[#FFFDF8] border-[#C4A63B] text-[#B8941F] hover:bg-[#FAF1D6] hover:scale-105'
                            }`}
                          >
                            <Icon className="w-6 h-6" strokeWidth={1.65} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Lower Row: vertical labels descending cleanly from odd nodes */}
                <div
                  className="grid items-start h-[196px] pt-3"
                  style={{
                    gridTemplateColumns: `repeat(${visibleMilestones.length}, minmax(0, 1fr))`,
                  }}
                >
                  {visibleMilestones.map((milestone, idx) => {
                    const isBelow = idx % 2 === 1;
                    const isActive = milestone.id === activeMilestone?.id;
                    if (!isBelow) {
                      return <div key={`bot-${milestone.id}`} />;
                    }
                    return (
                      <div key={`bot-${milestone.id}`} className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => setSelectedId(milestone.id)}
                          className="group flex flex-col items-start gap-1 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A63B]/60 rounded-md p-1 transition-opacity"
                          style={{
                            writingMode: 'vertical-rl',
                            transform: 'rotate(180deg)',
                          }}
                        >
                          <span className="text-[11px] font-medium tracking-wide text-[#946E0D] tabular-nums whitespace-nowrap">
                            {milestone.month} · {milestone.term}
                          </span>
                          <span
                            className={`text-[15px] leading-snug font-medium max-h-[172px] transition-colors ${
                              isActive
                                ? 'text-[#1B2A49] font-semibold'
                                : 'text-[#1B2A49]/80 group-hover:text-[#946E0D]'
                            }`}
                          >
                            {milestone.title}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* MOBILE VERTICAL GOLDEN DASHED TIMELINE */}
            <section
              aria-label="Academic year milestone timeline"
              className="md:hidden relative pl-1"
            >
              <div
                aria-hidden="true"
                className="absolute left-[27px] top-6 bottom-6 border-l-2 border-dashed border-[#D3B962]"
              />
              <div className="space-y-4">
                {visibleMilestones.map((milestone) => {
                  const Icon = getMilestoneIcon(milestone);
                  const isActive = milestone.id === activeMilestone?.id;
                  return (
                    <button
                      key={`mob-${milestone.id}`}
                      type="button"
                      onClick={() => setSelectedId(milestone.id)}
                      aria-pressed={isActive}
                      className="relative w-full flex items-center gap-4 text-left py-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A63B]/60 rounded-xl"
                    >
                      <span
                        className={`relative z-10 w-12 h-12 rounded-full border-[1.75px] flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#C4A63B] border-[#9A7A16] text-white shadow-[0_4px_12px_rgba(196,166,59,0.28)]'
                            : 'bg-[#FFFDF8] border-[#C4A63B] text-[#B8941F]'
                        }`}
                      >
                        <Icon className="w-5 h-5" strokeWidth={1.65} />
                      </span>
                      <div className="min-w-0 flex-1 border-b border-[#1B2A49]/8 pb-2.5">
                        <p className="text-[11px] font-medium text-[#946E0D] tabular-nums">
                          {milestone.month} · {milestone.term}
                        </p>
                        <p
                          className={`text-[15px] leading-snug font-medium truncate ${
                            isActive ? 'text-[#1B2A49] font-semibold' : 'text-[#1B2A49]/85'
                          }`}
                        >
                          {milestone.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* SECOND EDITORIAL SECTION: Selected Milestone Spotlight (matches template's clean section break) */}
            {activeMilestone && (
              <section
                aria-label="Selected milestone details"
                className="space-y-6 pt-2"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49] whitespace-nowrap shrink-0">
                      Milestone Spotlight
                    </h2>
                    <span
                      aria-hidden="true"
                      className="flex-1 h-px bg-[#1B2A49]/10"
                    />
                  </div>

                  {visibleMilestones.length > 1 && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStep(-1)}
                        aria-label="Previous milestone"
                        className="w-9 h-9 rounded-full border border-[#C4A63B]/45 bg-[#FFFDF8] text-[#1B2A49] flex items-center justify-center hover:border-[#C4A63B] hover:bg-[#FAF1D6] transition-colors"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStep(1)}
                        aria-label="Next milestone"
                        className="w-9 h-9 rounded-full border border-[#C4A63B]/45 bg-[#FFFDF8] text-[#1B2A49] flex items-center justify-center hover:border-[#C4A63B] hover:bg-[#FAF1D6] transition-colors"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <article className="bg-white rounded-2xl border border-[#1B2A49]/10 p-4 sm:p-6 shadow-[0_1px_4px_rgba(27,42,73,0.04)] grid grid-cols-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-5 sm:gap-8 items-stretch">
                  <div className="aspect-[16/10] md:aspect-auto md:h-full min-h-[220px] rounded-xl overflow-hidden bg-[#EAE1D2]">
                    <SafeImage
                      src={activeMilestone.imageUrl}
                      alt={activeMilestone.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex flex-col justify-between gap-5 py-1">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#1B2A49]/65">
                        <span className="font-semibold text-[#946E0D] tabular-nums">
                          {activeMilestone.orderLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{activeMilestone.academicYear}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeMilestone.term}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeMilestone.month}</span>
                      </div>

                      <h3 className="font-display text-3xl sm:text-[34px] font-semibold text-[#1B2A49] leading-tight text-balance">
                        {activeMilestone.title}
                      </h3>

                      <p className="text-sm sm:text-[15px] text-[#1B2A49]/75 leading-relaxed">
                        {activeMilestone.summary}
                      </p>

                      <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1B2A49]/65">
                        <span>
                          Character value:{' '}
                          <strong className="font-semibold text-[#1B2A49]">
                            {activeMilestone.value}
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Stream:{' '}
                          <strong className="font-semibold text-[#1B2A49]">
                            {activeMilestone.stream}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#1B2A49]/10 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[#1B2A49]/55 tabular-nums">
                        {activeIndex + 1} of {visibleMilestones.length} milestones
                      </span>
                      <button
                        type="button"
                        onClick={() => onExploreMilestoneInFeed(activeMilestone)}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-0 px-5 py-2.5 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#24375E] transition-colors whitespace-nowrap shrink-0 w-full sm:w-auto"
                      >
                        <span>View Stories in Feed</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
