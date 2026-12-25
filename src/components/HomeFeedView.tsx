import React from 'react';
import { FolderPlus, ImagePlus, RotateCcw } from 'lucide-react';
import { STORY_HIGHLIGHTS } from '../data/schoolData';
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
  onEditSchoolCover?: () => void;
  onEditStory?: (story: Story) => void;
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
  onEditSchoolCover,
  onEditStory,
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

  const isFiltered =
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
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)_288px] gap-6 items-start">
      {/* Left Sidebar */}
      <div className="order-2 lg:order-1">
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
      <div className="order-1 lg:order-2 space-y-5 min-w-0">
        {/* Instagram-Style Story Highlights Strip */}
        <section
          aria-label="School story highlights"
          className="bg-white rounded-2xl border border-[#1B2A49]/10 px-4 py-4 shadow-[0_1px_3px_rgba(27,42,73,0.04)]"
        >
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-0.5">
            {STORY_HIGHLIGHTS.map((hl, idx) => {
              const isViewed = viewedHighlightIds.includes(hl.id);
              return (
                <button
                  key={hl.id}
                  type="button"
                  onClick={() => onOpenStoryHighlight(idx)}
                  aria-label={`Open ${hl.label} story (${hl.slides.length} slides)`}
                  className="flex flex-col items-center gap-1.5 w-[76px] shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 rounded-xl"
                >
                  <span
                    className={`w-15 h-15 rounded-full p-[2.5px] group-hover:scale-105 transition-transform ${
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
                  <span className="text-[11px] font-medium text-[#1B2A49]/80 group-hover:text-[#1B2A49] truncate max-w-full">
                    {hl.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Composer + Quick Tabs Card */}
        <section className="bg-white rounded-2xl border border-[#1B2A49]/10 p-4 sm:p-5 shadow-[0_1px_3px_rgba(27,42,73,0.04)] space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <SchoolLogo className="w-9 h-9 shrink-0" />
              <button
                type="button"
                onClick={() => onOpenComposer('story')}
                className="flex-1 min-w-0 text-left h-10 px-4 rounded-xl border border-[#1B2A49]/12 bg-[#FDFBF7] text-xs text-[#1B2A49]/55 hover:border-[#1B2A49]/25 hover:text-[#1B2A49] transition-colors truncate"
              >
                Add a story or album photos to send for Admin approval...
              </button>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenComposer('story')}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] transition-colors whitespace-nowrap shrink-0"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Add Story</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenComposer('album')}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/15 text-[#1B2A49] text-xs font-semibold hover:bg-[#F3EBD9] transition-colors whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>Album Photos</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            {quickTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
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
            <span>
              Showing <strong className="tabular-nums">{stories.length}</strong>{' '}
              {stories.length === 1 ? 'story' : 'stories'}
              {filters.year !== 'All' ? ` · Year: ${filters.year}` : ''}
              {filters.value !== 'All' ? ` · Value: ${filters.value}` : ''}
              {filters.stream !== 'All' ? ` · Stream: ${filters.stream}` : ''}
              {filters.term !== 'All' ? ` · Term: ${filters.term}` : ''}
              {filters.savedOnly ? ' · Saved Stories' : ''}
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Filters
            </button>
          </div>
        )}

        {/* Stories List or Empty State */}
        {stories.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#1B2A49]/10 p-10 text-center space-y-3">
            <h3 className="font-display text-2xl font-semibold text-[#1B2A49]">
              No matching stories in this view
            </h3>
            <p className="text-sm text-[#1B2A49]/65 max-w-md mx-auto">
              Try adjusting your search keywords, academic year, term, or character value filters to explore other school memories.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Show All Stories</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5" data-testid="stories-feed-list">
            {stories.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                isSaved={savedIds.includes(story.id)}
                userReactions={userReactionsMap[story.id] || {}}
                isAdminAuthenticated={isAdminAuthenticated}
                onEditStory={onEditStory}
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
      <div className="order-3">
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
    </div>
  );
}
