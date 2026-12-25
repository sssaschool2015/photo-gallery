import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AddThemeModal,
  AdminBar,
  EditAlbumModal,
  EditSchoolCoverModal,
  EditStoryModal,
} from './components/AdminEditModals';
import { AdminModal } from './components/AdminModal';
import { AlbumsView } from './components/AlbumsView';
import {
  AlbumDetailModal,
  LightboxModal,
  PrivacyModal,
} from './components/GalleryModals';
import { Header } from './components/Header';
import { HomeFeedView } from './components/HomeFeedView';
import { InstagramStoryModal } from './components/InstagramStoryModal';
import { PhilosophyView } from './components/PhilosophyView';
import { SchoolLogo } from './components/SchoolLogo';
import { SubmissionModal } from './components/SubmissionModal';
import { TermJourneyView } from './components/TermJourneyView';
import {
  ACADEMIC_YEARS,
  CHARACTER_VALUES,
  DEFAULT_THEMES,
  INITIAL_ALBUMS,
  INITIAL_MILESTONES,
  INITIAL_STORIES,
  SCHOOL_INFO,
  STORY_HIGHLIGHTS,
} from './data/schoolData';
import type {
  Album,
  CharacterValueId,
  FeedFilters,
  Milestone,
  NavSection,
  ReactionKey,
  Story,
  StoryHighlight,
  StoryPhoto,
  SubmissionKind,
} from './types/gallery';
import { DEFAULT_FILTERS, filterStories } from './utils/galleryLogic';

const SAVED_STORAGE_KEY = 'sai_anandam_saved_stories_v1';
const REACTIONS_STORAGE_KEY = 'sai_anandam_reactions_v1';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [stories, setStories] = useState<Story[]>(INITIAL_STORIES);
  const [albums, setAlbums] = useState<Album[]>(INITIAL_ALBUMS);
  const [milestones, setMilestones] = useState<Milestone[]>(INITIAL_MILESTONES);
  const [themes, setThemes] = useState<string[]>(DEFAULT_THEMES);
  const [schoolCoverUrl, setSchoolCoverUrl] = useState<string>(SCHOOL_INFO.campusImage);
  const [pendingCount, setPendingCount] = useState<number>(0);

  const [filters, setFilters] = useState<FeedFilters>(DEFAULT_FILTERS);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [userReactionsMap, setUserReactionsMap] = useState<
    Record<string, Partial<Record<ReactionKey, boolean>>>
  >(() => {
    try {
      const raw = localStorage.getItem(REACTIONS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Instagram Story Viewer state
  const [activeHighlightIndex, setActiveHighlightIndex] = useState<number | null>(null);
  const [viewedHighlightIds, setViewedHighlightIds] = useState<string[]>([]);

  // Admin session token held strictly in memory
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Modals
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [submissionKind, setSubmissionKind] = useState<SubmissionKind>('story');
  const [submissionAlbumId, setSubmissionAlbumId] = useState<string | undefined>(undefined);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [editingCoverOpen, setEditingCoverOpen] = useState(false);
  const [addThemeOpen, setAddThemeOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    isOpen: boolean;
    photos: StoryPhoto[];
    initialIndex: number;
    title: string;
  }>({
    isOpen: false,
    photos: [],
    initialIndex: 0,
    title: '',
  });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/gallery')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || cancelled) return;
        if (Array.isArray(data.stories)) setStories(data.stories);
        if (Array.isArray(data.albums)) setAlbums(data.albums);
        if (Array.isArray(data.milestones)) setMilestones(data.milestones);
        if (Array.isArray(data.themes) && data.themes.length > 0) setThemes(data.themes);
        if (typeof data.schoolCoverUrl === 'string' && data.schoolCoverUrl) {
          setSchoolCoverUrl(data.schoolCoverUrl);
        }
        if (typeof data.pendingCount === 'number') setPendingCount(data.pendingCount);
      })
      .catch(() => {
        // Keep initial seed data cleanly if API is temporarily unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(REACTIONS_STORAGE_KEY, JSON.stringify(userReactionsMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [userReactionsMap]);

  const availableYears = useMemo(() => {
    const yearSet = new Set<string>(ACADEMIC_YEARS);
    stories.forEach((s) => {
      if (s.academicYear) yearSet.add(s.academicYear);
    });
    return Array.from(yearSet).sort().reverse();
  }, [stories]);

  const filteredStories = useMemo(
    () => filterStories(stories, filters, savedIds),
    [stories, filters, savedIds]
  );

  const selectedAlbum = useMemo(
    () => (selectedAlbumId ? albums.find((a) => a.id === selectedAlbumId) ?? null : null),
    [albums, selectedAlbumId]
  );

  const handleUpdateFilters = (patch: Partial<FeedFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleToggleSave = (storyId: string) => {
    setSavedIds((prev) =>
      prev.includes(storyId) ? prev.filter((id) => id !== storyId) : [...prev, storyId]
    );
  };

  const handleReact = async (storyId: string, reaction: ReactionKey) => {
    const currentlyActive = Boolean(userReactionsMap[storyId]?.[reaction]);

    setUserReactionsMap((prev) => ({
      ...prev,
      [storyId]: {
        ...(prev[storyId] || {}),
        [reaction]: !currentlyActive,
      },
    }));
    setStories((prev) =>
      prev.map((story) => {
        if (story.id !== storyId) return story;
        const curr = story.reactions[reaction] ?? 0;
        return {
          ...story,
          reactions: {
            ...story.reactions,
            [reaction]: currentlyActive ? Math.max(0, curr - 1) : curr + 1,
          },
        };
      })
    );

    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(storyId)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction, active: currentlyActive }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.story) {
          setStories((prev) =>
            prev.map((s) => (s.id === storyId ? data.story : s))
          );
        }
      }
    } catch {
      // Retain optimistic state on transient error
    }
  };

  const handleOpenComposer = (kind: SubmissionKind, albumId?: string) => {
    setSubmissionKind(kind);
    setSubmissionAlbumId(albumId);
    setSubmissionOpen(true);
  };

  const handleSelectMilestone = (milestone: Milestone) => {
    setFilters({
      ...DEFAULT_FILTERS,
      term: milestone.term,
      stream: milestone.stream,
    });
    setActiveNav('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectValueFromPhilosophy = (value: CharacterValueId) => {
    setFilters({
      ...DEFAULT_FILTERS,
      value,
    });
    setActiveNav('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreHighlightInFeed = (hl: StoryHighlight) => {
    if (hl.term) {
      setFilters({ ...DEFAULT_FILTERS, term: hl.term });
    } else if (hl.stream) {
      setFilters({ ...DEFAULT_FILTERS, stream: hl.stream });
    } else if (hl.value) {
      setFilters({ ...DEFAULT_FILTERS, value: hl.value });
    } else if (hl.searchTag) {
      setFilters({ ...DEFAULT_FILTERS, search: hl.searchTag });
    } else {
      setFilters(DEFAULT_FILTERS);
    }
    setActiveNav('home');
  };

  const handleMarkHighlightViewed = useCallback((highlightId: string) => {
    setViewedHighlightIds((prev) =>
      prev.includes(highlightId) ? prev : [...prev, highlightId]
    );
  }, []);

  const handleAdminLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setEditingAlbum(null);
    setEditingStory(null);
    setEditingCoverOpen(false);
    setAddThemeOpen(false);
  };

  const isAdminAuthenticated = Boolean(adminToken);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#1B2A49]">
      <Header
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdmin={() => setAdminModalOpen(true)}
        isAdminAuthenticated={isAdminAuthenticated}
        pendingCount={pendingCount}
      />

      {isAdminAuthenticated && (
        <AdminBar
          pendingCount={pendingCount}
          onOpenQueue={() => setAdminModalOpen(true)}
          onOpenAddTheme={() => setAddThemeOpen(true)}
          onOpenSchoolCover={() => setEditingCoverOpen(true)}
          onLogout={handleAdminLogout}
        />
      )}

      <main className="flex-1">
        {activeNav === 'home' && (
          <HomeFeedView
            stories={filteredStories}
            allStoriesCount={stories.length}
            albums={albums}
            milestones={milestones}
            valuesCount={CHARACTER_VALUES.length}
            schoolCoverUrl={schoolCoverUrl}
            availableYears={availableYears}
            filters={filters}
            savedIds={savedIds}
            viewedHighlightIds={viewedHighlightIds}
            userReactionsMap={userReactionsMap}
            isAdminAuthenticated={isAdminAuthenticated}
            onEditSchoolCover={() => setEditingCoverOpen(true)}
            onEditStory={(story) => setEditingStory(story)}
            onOpenStoryHighlight={(idx) => setActiveHighlightIndex(idx)}
            onUpdateFilters={handleUpdateFilters}
            onResetFilters={handleResetFilters}
            onNavigate={(nav) => {
              setActiveNav(nav);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenComposer={(kind) => handleOpenComposer(kind)}
            onToggleSave={handleToggleSave}
            onReact={handleReact}
            onOpenLightbox={(photos, initialIndex, title) =>
              setLightboxState({ isOpen: true, photos, initialIndex, title })
            }
            onSelectAlbum={(album) => setSelectedAlbumId(album.id)}
            onSelectMilestone={handleSelectMilestone}
          />
        )}

        {activeNav === 'journey' && (
          <TermJourneyView
            milestones={milestones}
            onExploreMilestoneInFeed={handleSelectMilestone}
          />
        )}

        {activeNav === 'albums' && (
          <AlbumsView
            albums={albums}
            themes={themes}
            isAdminAuthenticated={isAdminAuthenticated}
            onSelectAlbum={(album) => setSelectedAlbumId(album.id)}
            onAddAlbumPictures={(albumId) => handleOpenComposer('album', albumId)}
            onEditAlbum={(album) => setEditingAlbum(album)}
            onOpenAddTheme={() => setAddThemeOpen(true)}
          />
        )}

        {activeNav === 'philosophy' && (
          <PhilosophyView
            schoolCoverUrl={schoolCoverUrl}
            onSelectValueToFeed={handleSelectValueFromPhilosophy}
          />
        )}
      </main>

      <footer className="border-t border-[#1B2A49]/10 bg-[#FDFBF7] mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1B2A49]/65">
          <div className="flex items-center gap-2.5">
            <SchoolLogo className="w-7 h-7 shrink-0" />
            <p>
              {SCHOOL_INFO.schoolName} · “{SCHOOL_INFO.footerTagline}”
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-xs font-medium text-[#1B2A49]/75 hover:text-[#1B2A49] hover:underline whitespace-nowrap shrink-0"
          >
            Child-First Privacy &amp; Parental Consent Enforced
          </button>
        </div>
      </footer>

      {/* Instagram Story Viewer */}
      <InstagramStoryModal
        highlights={STORY_HIGHLIGHTS}
        activeHighlightIndex={activeHighlightIndex}
        stories={stories}
        userReactionsMap={userReactionsMap}
        onClose={() => setActiveHighlightIndex(null)}
        onChangeHighlight={(nextIdx) => setActiveHighlightIndex(nextIdx)}
        onMarkViewed={handleMarkHighlightViewed}
        onReact={handleReact}
        onExploreHighlightInFeed={handleExploreHighlightInFeed}
      />

      {/* Community Submission Modal */}
      <SubmissionModal
        isOpen={submissionOpen}
        initialKind={submissionKind}
        initialAlbumId={submissionAlbumId}
        albums={albums}
        onClose={() => setSubmissionOpen(false)}
        onSubmitted={(nextPending) => setPendingCount(nextPending)}
      />

      {/* Admin Portal (Sign In & Moderation Queue) */}
      <AdminModal
        isOpen={adminModalOpen}
        adminToken={adminToken}
        stories={stories}
        onClose={() => setAdminModalOpen(false)}
        onAuthenticated={(token) => setAdminToken(token)}
        onLoggedOut={handleAdminLogout}
        onGalleryUpdated={(payload) => {
          if (payload.stories) setStories(payload.stories);
          if (payload.albums) setAlbums(payload.albums);
          if (typeof payload.pendingCount === 'number') setPendingCount(payload.pendingCount);
        }}
      />

      {/* Admin Inline Edit Modals */}
      <EditAlbumModal
        album={editingAlbum}
        adminToken={adminToken}
        themes={themes}
        onClose={() => setEditingAlbum(null)}
        onSaved={(payload) => {
          setAlbums(payload.albums);
          setThemes(payload.themes);
        }}
      />

      <EditStoryModal
        story={editingStory}
        adminToken={adminToken}
        onClose={() => setEditingStory(null)}
        onSaved={(nextStories) => setStories(nextStories)}
        onDeleted={(nextStories) => setStories(nextStories)}
      />

      <EditSchoolCoverModal
        isOpen={editingCoverOpen}
        currentCoverUrl={schoolCoverUrl}
        adminToken={adminToken}
        onClose={() => setEditingCoverOpen(false)}
        onSaved={(nextUrl) => setSchoolCoverUrl(nextUrl)}
      />

      <AddThemeModal
        isOpen={addThemeOpen}
        themes={themes}
        adminToken={adminToken}
        onClose={() => setAddThemeOpen(false)}
        onThemesUpdated={(nextThemes) => setThemes(nextThemes)}
      />

      {/* Album Detail & Lightbox & Privacy */}
      <AlbumDetailModal
        album={selectedAlbum}
        isAdminAuthenticated={isAdminAuthenticated}
        onClose={() => setSelectedAlbumId(null)}
        onOpenLightbox={(photos, initialIndex, title) =>
          setLightboxState({ isOpen: true, photos, initialIndex, title })
        }
        onAddPicturesToAlbum={(albumId) => {
          setSelectedAlbumId(null);
          handleOpenComposer('album', albumId);
        }}
        onEditAlbum={(album) => setEditingAlbum(album)}
      />

      <LightboxModal
        isOpen={lightboxState.isOpen}
        photos={lightboxState.photos}
        initialIndex={lightboxState.initialIndex}
        title={lightboxState.title}
        onClose={() => setLightboxState((prev) => ({ ...prev, isOpen: false }))}
      />

      <PrivacyModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
