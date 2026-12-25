import React, { useState } from 'react';
import {
  Camera,
  FolderPlus,
  ImagePlus,
  Inbox,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import {
  ACADEMIC_MONTHS,
  ACADEMIC_TERMS,
  ACTIVITY_STREAMS,
  CLASS_WINGS,
  SCHOOL_INFO,
  STORY_HIGHLIGHTS,
} from '../data/schoolData';
import type {
  AcademicTerm,
  ActivityStream,
  Album,
  CharacterValueId,
  ClassWing,
  FeedFilters,
  Milestone,
  NavSection,
  ReactionKey,
  Story,
  StoryPhoto,
  SubmissionKind,
} from '../types/gallery';
import { LeftSidebar } from './LeftSidebar';
import { RightSidebar } from './RightSidebar';
import { SafeImage, SchoolLogo } from './SchoolLogo';
import { StoryCard } from './StoryCard';

interface HomeFeedViewProps {
  stories: Story[];
  allStoriesCount: number;
  albums: Album[];
  milestones: Milestone[];
  valuesCount: number;
  schoolCoverUrl: string;
  availableYears: string[];
  filters: FeedFilters;
  savedIds: string[];
  viewedHighlightIds: string[];
  userReactionsMap: Record<string, Partial<Record<ReactionKey, boolean>>>;
  isAdminAuthenticated?: boolean;
  pendingCount?: number;
  onEditSchoolCover?: () => void;
  onEditStory?: (story: Story) => void;
  onEditPhoto?: (story: Story, photo: StoryPhoto) => void;
  onOpenNewStory?: () => void;
  onOpenNewAlbum?: () => void;
  onOpenRequests?: () => void;
  onOpenAddTheme?: () => void;
  onOpenStoryHighlight: (highlightIndex: number) => void;
  onUpdateFilters: (patch: Partial<FeedFilters>) => void;
  onResetFilters: () => void;
  onNavigate: (nav: NavSection) => void;
  onOpenComposer: (kind: SubmissionKind) => void;
  onToggleSave: (storyId: string) => void;
  onReact: (storyId: string, reaction: ReactionKey) => void;
  onOpenLightbox: (photos: StoryPhoto[], initialIndex: number, title: string) => void;
  onSelectAlbum: (album: Album) => void;
  onSelectMilestone: (milestone: Milestone) => void;
}

export function HomeFeedView({
  stories,
  allStoriesCount,
  albums,
  milestones,
  valuesCount,
  schoolCoverUrl,
  availableYears,
  filters,
  savedIds,
  viewedHighlightIds,
  userReactionsMap,
  isAdminAuthenticated = false,
  pendingCount = 0,
  onEditSchoolCover,
  onEditStory,
  onEditPhoto,
  onOpenNewStory,
  onOpenNewAlbum,
  onOpenRequests,
  onOpenAddTheme,
  onOpenStoryHighlight,
  onUpdateFilters,
  onResetFilters,
  onNavigate,
  onOpenComposer,
  onToggleSave,
  onReact,
  onOpenLightbox,
  onSelectAlbum,
  onSelectMilestone,
}: HomeFeedViewProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount = [
    filters.search.trim() !== '',
    filters.year !== 'All',
    filters.term !== 'All',
    filters.stream !== 'All',
    filters.month !== 'All',
    filters.wing !== 'All',
    filters.value !== 'All',
    filters.savedOnly,
    Boolean(filters.albumId),
  ].filter(Boolean).length;

  const isFiltered = activeFilterCount > 0;

  const quickTabs: {
    id: string;
    label: string;
    isActive: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'all',
      label: 'All Feed',
      isActive:
        filters.year === 'All' &&
        filters.term === 'All' &&
        filters.stream === 'All' &&
        !filters.savedOnly &&
        filters.value === 'All' &&
        !filters.albumId,
      onClick: onResetFilters,
    },
    ...availableYears.map((yr) => ({
      id: `year-${yr}`,
      label: yr,
      isActive: filters.year === yr && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          year: filters.year === yr ? 'All' : yr,
          savedOnly: false,
        }),
    })),
    {
      id: 'academics',
      label: 'Academics',
      isActive: filters.stream === 'Academics' && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          stream: filters.stream === 'Academics' ? 'All' : 'Academics',
          savedOnly: false,
        }),
    },
    {
      id: 'co-academics',
      label: 'Co-Academics',
      isActive: filters.stream === 'Co-Academics' && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          stream: filters.stream === 'Co-Academics' ? 'All' : 'Co-Academics',
          savedOnly: false,
        }),
    },
    {
      id: 'seva',
      label: 'Seva & Values',
      isActive: filters.stream === 'Seva & Values' && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          stream: filters.stream === 'Seva & Values' ? 'All' : 'Seva & Values',
          savedOnly: false,
        }),
    },
    {
      id: 'term-1',
      label: 'Term 1',
      isActive: filters.term === 'Term 1' && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          term: filters.term === 'Term 1' ? 'All' : 'Term 1',
          savedOnly: false,
        }),
    },
    {
      id: 'term-2',
      label: 'Term 2',
      isActive: filters.term === 'Term 2' && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          term: filters.term === 'Term 2' ? 'All' : 'Term 2',
          savedOnly: false,
        }),
    },
    {
      id: 'examinations',
      label: 'Examinations',
      isActive: filters.term === 'Examinations' && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          term: filters.term === 'Examinations' ? 'All' : 'Examinations',
          savedOnly: false,
        }),
    },
    {
      id: 'annual-day',
      label: 'Annual Day',
      isActive: filters.term === 'Annual Day' && !filters.savedOnly,
      onClick: () =>
        onUpdateFilters({
          term: filters.term === 'Annual Day' ? 'All' : 'Annual Day',
          savedOnly: false,
        }),
    },
    {
      id: 'saved',
      label: `Saved (${savedIds.length})`,
      isActive: filters.savedOnly,
      onClick: () => onUpdateFilters({ savedOnly: !filters.savedOnly }),
    },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)_288px] gap-4 sm:gap-6 items-start">
      {/* Desktop Left Sidebar */}
      <div className="hidden lg:block lg:order-1">
        <LeftSidebar
          storiesCount={allStoriesCount}
          albumsCount={albums.length}
          valuesCount={valuesCount}
          schoolCoverUrl={schoolCoverUrl}
          availableYears={availableYears}
          filters={filters}
          isAdminAuthenticated={isAdminAuthenticated}
          onEditSchoolCover={onEditSchoolCover}
          onUpdateFilters={onUpdateFilters}
          onResetFilters={onResetFilters}
          onNavigate={onNavigate}
        />
      </div>

      {/* Center Feed */}
      <div className="order-1 lg:order-2 space-y-4 sm:space-y-5 min-w-0">
        {/* Compact Mobile School Identity Banner */}
        <section className="lg:hidden bg-white rounded-2xl border border-[#1B2A49]/10 overflow-hidden shadow-[0_1px_3px_rgba(27,42,73,0.04)]">
          <div className="relative h-24 w-full overflow-hidden bg-[#EAE1D2]">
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
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-[#1B2A49]/90 text-white text-xs font-semibold shadow-sm"
              >
                <Camera className="w-3.5 h-3.5 text-[#F5A623]" />
                <span>Edit Cover</span>
              </button>
            )}
          </div>
          <div className="px-4 pb-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="-mt-6 relative z-10 w-12 h-12 rounded-xl bg-white p-1 border border-[#1B2A49]/10 shadow-sm shrink-0">
                <SchoolLogo className="w-full h-full" />
              </div>
              <div className="min-w-0 pt-1.5 flex-1">
                <h1 className="font-display text-lg font-semibold text-[#1B2A49] leading-tight">
                  {SCHOOL_INFO.schoolName}
                </h1>
                <p className="text-[11px] text-[#1B2A49]/65 truncate">
                  {SCHOOL_INFO.location} · “{SCHOOL_INFO.motto}”
                </p>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-[#1B2A49]/8 grid grid-cols-3 gap-2 text-center">
              <button
                type="button"
                onClick={onResetFilters}
                className="py-1 rounded-lg active:bg-[#FDFBF7]"
              >
                <span className="block text-sm font-bold text-[#1B2A49] tabular-nums leading-none">
                  {allStoriesCount}
                </span>
                <span className="block text-[10.5px] text-[#1B2A49]/60 mt-0.5">Stories</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('albums')}
                className="py-1 rounded-lg active:bg-[#FDFBF7]"
              >
                <span className="block text-sm font-bold text-[#1B2A49] tabular-nums leading-none">
                  {albums.length}
                </span>
                <span className="block text-[10.5px] text-[#1B2A49]/60 mt-0.5">Albums</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('philosophy')}
                className="py-1 rounded-lg active:bg-[#FDFBF7]"
              >
                <span className="block text-sm font-bold text-[#1B2A49] tabular-nums leading-none">
                  {valuesCount}
                </span>
                <span className="block text-[10.5px] text-[#1B2A49]/60 mt-0.5">Values</span>
              </button>
            </div>
          </div>
        </section>

        {/* Instagram-Style Story Highlights Strip */}
        <section
          aria-label="School story highlights"
          className="bg-white rounded-2xl border border-[#1B2A49]/10 px-3 sm:px-4 py-3.5 sm:py-4 shadow-[0_1px_3px_rgba(27,42,73,0.04)]"
        >
          <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-0.5">
            {STORY_HIGHLIGHTS.map((hl, idx) => {
              const isViewed = viewedHighlightIds.includes(hl.id);
              return (
                <button
                  key={hl.id}
                  type="button"
                  onClick={() => onOpenStoryHighlight(idx)}
                  aria-label={`Open ${hl.label} story (${hl.slides.length} slides)`}
                  className="snap-start flex flex-col items-center gap-1.5 w-[78px] shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 rounded-xl"
                >
                  <span
                    className={`w-15 h-15 rounded-full p-[2.5px] group-hover:scale-105 group-active:scale-95 transition-transform ${
                      isViewed
                        ? 'bg-[#1B2A49]/20'
                        : 'bg-gradient-to-tr from-[#F5A623] via-[#E11D48] to-[#0F766E]'
                    }`}
                  >
                    <span className="block w-full h-full rounded-full overflow-hidden bg-white p-[2px]">
                      <SafeImage
                        src={hl.imageUrl}
                        alt={hl.label}
                        className="w-full h-full rounded-full object-cover"
                      />
                    </span>
                  </span>
                  <span className="text-[10.5px] sm:text-[11px] font-medium text-[#1B2A49]/80 group-hover:text-[#1B2A49] truncate max-w-full">
                    {hl.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Composer + Mobile Search/Filter + Quick Tabs Card */}
        <section className="bg-white rounded-2xl border border-[#1B2A49]/10 p-3.5 sm:p-5 shadow-[0_1px_3px_rgba(27,42,73,0.04)] space-y-3 sm:space-y-4">
          {/* Mobile Search & Filter Trigger */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#1B2A49]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search school stories"
                value={filters.search}
                onChange={(e) => onUpdateFilters({ search: e.target.value })}
                placeholder="Search memories..."
                className="w-full h-11 pl-9 pr-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/12 bg-[#FDFBF7]/70 text-[#1B2A49] placeholder:text-[#1B2A49]/45 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/20 focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              aria-label="Open feed filters"
              className={`inline-flex items-center justify-center gap-1.5 h-11 px-3.5 rounded-xl border text-xs font-semibold shrink-0 transition-colors ${
                isFiltered
                  ? 'bg-[#1B2A49] text-white border-[#1B2A49]'
                  : 'bg-[#FAF6EE] text-[#1B2A49] border-[#1B2A49]/15'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters{isFiltered ? ` (${activeFilterCount})` : ''}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:flex items-center gap-3 flex-1 min-w-0">
              <SchoolLogo className="w-9 h-9 shrink-0" />
              <button
                type="button"
                onClick={() =>
                  isAdminAuthenticated && onOpenNewStory
                    ? onOpenNewStory()
                    : onOpenComposer('story')
                }
                className="flex-1 min-w-0 text-left h-10 px-4 rounded-xl border border-[#1B2A49]/12 bg-[#FDFBF7] text-xs text-[#1B2A49]/55 hover:border-[#1B2A49]/25 hover:text-[#1B2A49] transition-colors truncate"
              >
                {isAdminAuthenticated
                  ? 'Publish a new story directly to the school feed...'
                  : 'Add a story or album photos to send for host approval...'}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  isAdminAuthenticated && onOpenNewStory
                    ? onOpenNewStory()
                    : onOpenComposer('story')
                }
                className="inline-flex items-center justify-center gap-1.5 h-11 sm:h-10 px-4 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] transition-colors whitespace-nowrap shrink-0"
              >
                <ImagePlus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span>{isAdminAuthenticated ? 'New Story' : 'Add Story'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  isAdminAuthenticated && onOpenNewAlbum
                    ? onOpenNewAlbum()
                    : onOpenComposer('album')
                }
                className="inline-flex items-center justify-center gap-1.5 h-11 sm:h-10 px-4 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/15 text-[#1B2A49] text-xs font-semibold hover:bg-[#F3EBD9] transition-colors whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#0F766E]" />
                <span>{isAdminAuthenticated ? 'New Album' : 'Album Photos'}</span>
              </button>
            </div>
          </div>

          {isAdminAuthenticated && (
            <div
              role="region"
              aria-label="Extra host options"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5 border-t border-[#1B2A49]/8"
            >
              {onOpenRequests && (
                <button
                  type="button"
                  onClick={onOpenRequests}
                  className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                    pendingCount > 0
                      ? 'bg-[#FEF3C7] border-[#F5A623]/60 text-[#92400E] hover:bg-[#FDE68A]'
                      : 'bg-[#FAF6EE] border-[#1B2A49]/12 text-[#1B2A49] hover:bg-[#F3EBD9]'
                  }`}
                >
                  <Inbox className="w-3.5 h-3.5" />
                  <span>Requests ({pendingCount})</span>
                </button>
              )}
              {onOpenAddTheme && (
                <button
                  type="button"
                  onClick={onOpenAddTheme}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/12 text-xs font-medium text-[#1B2A49] hover:bg-[#F3EBD9] whitespace-nowrap shrink-0 transition-colors"
                >
                  <Tag className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Themes</span>
                </button>
              )}
              {onEditSchoolCover && (
                <button
                  type="button"
                  onClick={onEditSchoolCover}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/12 text-xs font-medium text-[#1B2A49] hover:bg-[#F3EBD9] whitespace-nowrap shrink-0 transition-colors"
                >
                  <Camera className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Cover Photo</span>
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            {quickTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  tab.isActive
                    ? 'bg-[#1B2A49] text-white font-semibold'
                    : 'bg-[#FDFBF7] border border-[#1B2A49]/10 text-[#1B2A49]/75 hover:border-[#1B2A49]/25 hover:text-[#1B2A49]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* Active Filter Banner */}
        {isFiltered && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10 text-xs text-[#1B2A49]">
            <span className="leading-snug">
              Showing <strong className="tabular-nums">{stories.length}</strong>{' '}
              {stories.length === 1 ? 'story' : 'stories'}
              {filters.year !== 'All' ? ` · ${filters.year}` : ''}
              {filters.value !== 'All' ? ` · ${filters.value}` : ''}
              {filters.stream !== 'All' ? ` · ${filters.stream}` : ''}
              {filters.term !== 'All' ? ` · ${filters.term}` : ''}
              {filters.month !== 'All' ? ` · ${filters.month}` : ''}
              {filters.savedOnly ? ' · Saved' : ''}
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 min-h-[36px] px-2 font-semibold text-[#0F766E] hover:underline whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
        )}

        {/* Stories List or Empty State */}
        {stories.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#1B2A49]/10 p-8 sm:p-10 text-center space-y-3">
            <h3 className="font-display text-2xl font-semibold text-[#1B2A49]">
              No matching stories in this view
            </h3>
            <p className="text-sm text-[#1B2A49]/65 max-w-md mx-auto">
              Try adjusting your search keywords, academic year, term, or character value filters to explore other school memories.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Show All Stories</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 sm:space-y-5" data-testid="stories-feed-list">
            {stories.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                isSaved={savedIds.includes(story.id)}
                userReactions={userReactionsMap[story.id] || {}}
                isAdminAuthenticated={isAdminAuthenticated}
                onEditStory={onEditStory}
                onEditPhoto={onEditPhoto}
                onToggleSave={onToggleSave}
                onReact={onReact}
                onOpenLightbox={onOpenLightbox}
                onFilterYear={(year: string) => onUpdateFilters({ year })}
                onFilterTerm={(term: AcademicTerm) => onUpdateFilters({ term })}
                onFilterStream={(stream: ActivityStream) => onUpdateFilters({ stream })}
                onFilterWing={(wing: ClassWing) => onUpdateFilters({ wing })}
                onFilterValue={(value: CharacterValueId) =>
                  onUpdateFilters({ value: filters.value === value ? 'All' : value })
                }
                onFilterAuthor={(authorName: string) =>
                  onUpdateFilters({ search: authorName })
                }
              />
            ))}
            <p className="text-center text-xs text-[#1B2A49]/50 py-3">
              You have reached the end of this view.
            </p>
          </div>
        )}
      </div>

      {/* Right Sidebar */}
      <div className="order-2 lg:order-3">
        <RightSidebar
          milestones={milestones}
          albums={albums}
          activeValue={filters.value}
          onSelectMilestone={onSelectMilestone}
          onSelectAlbum={onSelectAlbum}
          onSelectValue={(val) =>
            onUpdateFilters({ value: filters.value === val ? 'All' : val })
          }
          onNavigate={onNavigate}
        />
      </div>

      {/* Mobile Bottom Sheet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter school stories"
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-[#1B2A49]/55 backdrop-blur-xs"
        >
          <div className="bg-white w-full rounded-t-3xl max-h-[86dvh] flex flex-col overflow-hidden shadow-2xl pb-safe">
            <div className="pt-2.5 pb-3 px-5 border-b border-[#1B2A49]/10">
              <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                  Filter Feed
                </h2>
                <div className="flex items-center gap-2">
                  {isFiltered && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetFilters();
                        setMobileFiltersOpen(false);
                      }}
                      className="inline-flex items-center gap-1 min-h-[40px] px-2.5 text-xs font-semibold text-[#0F766E]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    aria-label="Close filter drawer"
                    className="w-11 h-11 rounded-full flex items-center justify-center text-[#1B2A49]/70 hover:bg-[#FDFBF7]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              <div>
                <label
                  htmlFor="mobile-filter-year"
                  className="block text-xs font-semibold text-[#1B2A49]/75 mb-1.5"
                >
                  Academic Year
                </label>
                <select
                  id="mobile-filter-year"
                  value={filters.year}
                  onChange={(e) => onUpdateFilters({ year: e.target.value })}
                  className="w-full h-11 px-3 text-base rounded-xl border border-[#1B2A49]/15 bg-white text-[#1B2A49]"
                >
                  <option value="All">All Academic Years</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#1B2A49]/75 mb-2">
                  Academic Term
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['All', ...ACADEMIC_TERMS] as ('All' | AcademicTerm)[]).map(
                    (termOption) => {
                      const active = filters.term === termOption;
                      return (
                        <button
                          key={termOption}
                          type="button"
                          onClick={() => onUpdateFilters({ term: termOption })}
                          className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#1B2A49] text-white border-[#1B2A49]'
                              : 'bg-[#FDFBF7] text-[#1B2A49]/80 border-[#1B2A49]/12'
                          }`}
                        >
                          {termOption === 'All' ? 'All Terms' : termOption}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#1B2A49]/75 mb-2">
                  Activity Stream
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['All', ...ACTIVITY_STREAMS] as ('All' | ActivityStream)[]).map(
                    (streamOption) => {
                      const active = filters.stream === streamOption;
                      return (
                        <button
                          key={streamOption}
                          type="button"
                          onClick={() => onUpdateFilters({ stream: streamOption })}
                          className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#F5A623] text-[#1B2A49] border-[#F5A623]'
                              : 'bg-[#FDFBF7] text-[#1B2A49]/80 border-[#1B2A49]/12'
                          }`}
                        >
                          {streamOption === 'All' ? 'All Streams' : streamOption}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label
                    htmlFor="mobile-filter-month"
                    className="block text-xs font-semibold text-[#1B2A49]/75 mb-1.5"
                  >
                    Month (Apr–Mar)
                  </label>
                  <select
                    id="mobile-filter-month"
                    value={filters.month}
                    onChange={(e) => onUpdateFilters({ month: e.target.value })}
                    className="w-full h-11 px-3 text-base rounded-xl border border-[#1B2A49]/15 bg-white text-[#1B2A49]"
                  >
                    <option value="All">All Months</option>
                    {ACADEMIC_MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="mobile-filter-wing"
                    className="block text-xs font-semibold text-[#1B2A49]/75 mb-1.5"
                  >
                    Class or Wing
                  </label>
                  <select
                    id="mobile-filter-wing"
                    value={filters.wing}
                    onChange={(e) =>
                      onUpdateFilters({ wing: e.target.value as 'All' | ClassWing })
                    }
                    className="w-full h-11 px-3 text-base rounded-xl border border-[#1B2A49]/15 bg-white text-[#1B2A49]"
                  >
                    <option value="All">All Wings &amp; Classes</option>
                    {CLASS_WINGS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#1B2A49]/10 bg-white">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full h-12 rounded-xl bg-[#1B2A49] text-white text-sm font-semibold tabular-nums"
              >
                Show {stories.length} {stories.length === 1 ? 'Story' : 'Stories'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
