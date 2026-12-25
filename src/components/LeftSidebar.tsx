import React from 'react';
import { Camera, RotateCcw, Search } from 'lucide-react';
import {
  ACADEMIC_MONTHS,
  ACADEMIC_TERMS,
  ACTIVITY_STREAMS,
  CLASS_WINGS,
  SCHOOL_INFO,
} from '../data/schoolData';
import type { AcademicTerm, ActivityStream, ClassWing, FeedFilters, NavSection } from '../types/gallery';
import { SafeImage, SchoolLogo } from './SchoolLogo';

interface LeftSidebarProps {
  storiesCount: number;
  albumsCount: number;
  valuesCount: number;
  schoolCoverUrl: string;
  availableYears: string[];
  filters: FeedFilters;
  isAdminAuthenticated?: boolean;
  onEditSchoolCover?: () => void;
  onUpdateFilters: (patch: Partial<FeedFilters>) => void;
  onResetFilters: () => void;
  onNavigate: (nav: NavSection) => void;
}

export function LeftSidebar({
  storiesCount,
  albumsCount,
  valuesCount,
  schoolCoverUrl,
  availableYears,
  filters,
  isAdminAuthenticated = false,
  onEditSchoolCover,
  onUpdateFilters,
  onResetFilters,
  onNavigate,
}: LeftSidebarProps) {
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.year !== 'All' ||
    filters.term !== 'All' ||
    filters.stream !== 'All' ||
    filters.month !== 'All' ||
    filters.wing !== 'All' ||
    filters.value !== 'All' ||
    filters.savedOnly ||
    Boolean(filters.albumId);

  return (
    <aside className="space-y-5">
      {/* School Identity Card */}
      <section className="bg-white rounded-2xl border border-[#1B2A49]/10 overflow-hidden shadow-[0_1px_3px_rgba(27,42,73,0.04)]">
        <div className="relative h-28 w-full overflow-hidden bg-[#EAE1D2]">
          <SafeImage
            src={schoolCoverUrl || SCHOOL_INFO.campusImage}
            alt="Sri Sathya Sai Anandam School campus"
            className="w-full h-full object-cover"
          />
          {isAdminAuthenticated && onEditSchoolCover && (
            <button
              type="button"
              onClick={onEditSchoolCover}
              aria-label="Edit school cover photo"
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B2A49]/85 hover:bg-[#1B2A49] text-white text-[11px] font-semibold shadow-sm transition-colors"
            >
              <Camera className="w-3 h-3 text-[#F5A623]" />
              <span>Edit Cover</span>
            </button>
          )}
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-8 mb-3 relative z-10 inline-flex items-center justify-center w-14 h-14 rounded-xl bg-white p-1 border border-[#1B2A49]/10 shadow-sm">
            <SchoolLogo className="w-full h-full" />
          </div>
          <h2 className="font-display text-[19px] font-semibold text-[#1B2A49] leading-snug">
            {SCHOOL_INFO.schoolName}
          </h2>
          <p className="mt-1 text-xs text-[#1B2A49]/65 leading-relaxed">
            {SCHOOL_INFO.location} · “{SCHOOL_INFO.motto}”
          </p>

          <div className="mt-4 pt-4 border-t border-[#1B2A49]/8 grid grid-cols-3 gap-2 text-center">
            <button
              type="button"
              onClick={() => {
                onResetFilters();
                onNavigate('home');
              }}
              className="py-1.5 rounded-lg hover:bg-[#FDFBF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/25"
            >
              <span className="block text-base font-bold text-[#1B2A49] tabular-nums">
                {storiesCount}
              </span>
              <span className="block text-[11px] text-[#1B2A49]/60">Stories</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('albums')}
              className="py-1.5 rounded-lg hover:bg-[#FDFBF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/25"
            >
              <span className="block text-base font-bold text-[#1B2A49] tabular-nums">
                {albumsCount}
              </span>
              <span className="block text-[11px] text-[#1B2A49]/60">Albums</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('philosophy')}
              className="py-1.5 rounded-lg hover:bg-[#FDFBF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/25"
            >
              <span className="block text-base font-bold text-[#1B2A49] tabular-nums">
                {valuesCount}
              </span>
              <span className="block text-[11px] text-[#1B2A49]/60">Values</span>
            </button>
          </div>
        </div>
      </section>

      {/* Filter Feed Card */}
      <section className="bg-white rounded-2xl border border-[#1B2A49]/10 p-5 shadow-[0_1px_3px_rgba(27,42,73,0.04)] space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#1B2A49]">
            Filter Feed
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>

        {/* Search */}
        <div>
          <label
            htmlFor="search-school-events"
            className="block text-xs font-medium text-[#1B2A49]/70 mb-1.5"
          >
            Search school events
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#1B2A49]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="search-school-events"
              type="search"
              aria-label="Search school events"
              value={filters.search}
              onChange={(e) => onUpdateFilters({ search: e.target.value })}
              placeholder="Search events or learning..."
              className="w-full h-10 pl-8 pr-3 text-xs rounded-xl border border-[#1B2A49]/12 bg-[#FDFBF7]/60 text-[#1B2A49] placeholder:text-[#1B2A49]/40 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/20 focus:bg-white"
            />
          </div>
        </div>

        {/* Academic Year */}
        <div>
          <label
            htmlFor="filter-academic-year"
            className="block text-xs font-medium text-[#1B2A49]/70 mb-1.5"
          >
            Academic Year
          </label>
          <select
            id="filter-academic-year"
            aria-label="Academic Year"
            value={filters.year}
            onChange={(e) => onUpdateFilters({ year: e.target.value })}
            className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/12 bg-white text-[#1B2A49] focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/20"
          >
            <option value="All">All Academic Years</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        {/* Academic Term */}
        <div>
          <p className="text-xs font-medium text-[#1B2A49]/70 mb-2">Academic Term</p>
          <div className="space-y-1">
            {(['All', ...ACADEMIC_TERMS] as ('All' | AcademicTerm)[]).map((termOption) => {
              const active = filters.term === termOption;
              const label = termOption === 'All' ? 'All Academic Terms' : termOption;
              return (
                <button
                  key={termOption}
                  type="button"
                  onClick={() => onUpdateFilters({ term: termOption })}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:bg-[#FDFBF7] hover:text-[#1B2A49]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Activity Stream */}
        <div>
          <p className="text-xs font-medium text-[#1B2A49]/70 mb-2">Activity Stream</p>
          <div className="space-y-1">
            {(['All', ...ACTIVITY_STREAMS] as ('All' | ActivityStream)[]).map((streamOption) => {
              const active = filters.stream === streamOption;
              const label = streamOption === 'All' ? 'All Activity Streams' : streamOption;
              return (
                <button
                  key={streamOption}
                  type="button"
                  onClick={() => onUpdateFilters({ stream: streamOption })}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#F5A623] text-[#1B2A49] font-semibold'
                      : 'text-[#1B2A49]/75 hover:bg-[#FDFBF7] hover:text-[#1B2A49]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Month */}
        <div>
          <label
            htmlFor="filter-month"
            className="block text-xs font-medium text-[#1B2A49]/70 mb-1.5"
          >
            Month (Apr–Mar)
          </label>
          <select
            id="filter-month"
            aria-label="Month (Apr–Mar)"
            value={filters.month}
            onChange={(e) => onUpdateFilters({ month: e.target.value })}
            className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/12 bg-white text-[#1B2A49] focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/20"
          >
            <option value="All">All Months</option>
            {ACADEMIC_MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Class or Wing */}
        <div>
          <label
            htmlFor="filter-class"
            className="block text-xs font-medium text-[#1B2A49]/70 mb-1.5"
          >
            Class or Wing
          </label>
          <select
            id="filter-class"
            aria-label="Class or Wing"
            value={filters.wing}
            onChange={(e) => onUpdateFilters({ wing: e.target.value as 'All' | ClassWing })}
            className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/12 bg-white text-[#1B2A49] focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/20"
          >
            <option value="All">All Wings &amp; Classes</option>
            {CLASS_WINGS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
      </section>
    </aside>
  );
}
