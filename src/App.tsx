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
import {
  type CreateSubmissionInput,
  type LocalGalleryState,
  type UpdateAlbumInput,
  type UpdateStoryInput,
  addLocalTheme,
  approveLocalSubmission,
  claimLocalAdmin,
  createLocalSubmission,
  createSeedGalleryState,
  deleteLocalStory,
  getPendingCount,
  loadGalleryState,
  rejectLocalSubmission,
  saveGalleryState,
  toggleLocalReaction,
  updateLocalAlbum,
  updateLocalSchoolCover,
  updateLocalStory,
  verifyLocalAdminLogin,
} from './utils/localGalleryStore';

const SAVED_STORAGE_KEY = 'sai_anandam_saved_stories_v1';
const REACTIONS_STORAGE_KEY = 'sai_anandam_reactions_v1';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [galleryState, setGalleryState] = useState<LocalGalleryState>(() =>
    typeof window !== 'undefined' ? loadGalleryState() : createSeedGalleryState()
  );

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

  // Local Admin session kept strictly in React memory
  const [signedInAdminId, setSignedInAdminId] = useState<string | null>(null);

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

  const commitGalleryState = useCallback(
    (nextState: LocalGalleryState): { ok: boolean; error?: string } => {
      const persisted = saveGalleryState(nextState);
      if (!persisted.ok) {
        return persisted;
      }
      setGalleryState(nextState);
      return { ok: true };
    },
    []
  );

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

  const { stories, albums, milestones, themes, schoolCoverUrl, submissions } = galleryState;
  const pendingCount = useMemo(() => getPendingCount(galleryState), [galleryState]);
  const isAdminAuthenticated = Boolean(signedInAdminId);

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

  const handleReact = (storyId: string, reaction: ReactionKey) => {
    const currentlyActive = Boolean(userReactionsMap[storyId]?.[reaction]);
    setUserReactionsMap((prev) => ({
      ...prev,
      [storyId]: {
        ...(prev[storyId] || {}),
        [reaction]: !currentlyActive,
      },
    }));
    const nextState = toggleLocalReaction(galleryState, storyId, reaction, currentlyActive);
    saveGalleryState(nextState);
    setGalleryState(nextState);
  };

  const handleOpenComposer = (kind: SubmissionKind, albumId?: string) => {
    setSubmissionKind(kind);
    setSubmissionAlbumId(albumId);
    setSubmissionOpen(true);
  };

  const handleCreateSubmission = (input: CreateSubmissionInput) => {
    const result = createLocalSubmission(galleryState, input);
    if (!result.ok) {
      return result;
    }
    const saved = commitGalleryState(result.state);
    if (!saved.ok) {
      return { ok: false as const, error: saved.error || 'Could not save submission.' };
    }
    return { ok: true as const, pendingCount: result.pendingCount };
  };

  const handleAdminClaim = async (adminId: string, password: string) => {
    const result = await claimLocalAdmin(galleryState, adminId, password);
    if (!result.ok) return result;
    const saved = commitGalleryState(result.state);
    if (!saved.ok) {
      return { ok: false as const, error: saved.error || 'Could not save admin credentials.' };
    }
    setSignedInAdminId(result.adminId);
    return { ok: true as const, adminId: result.adminId };
  };

  const handleAdminLogin = async (adminId: string, password: string) => {
    const result = await verifyLocalAdminLogin(galleryState, adminId, password);
    if (!result.ok) return result;
    setSignedInAdminId(result.adminId);
    return { ok: true as const, adminId: result.adminId };
  };

  const handleAdminLogout = () => {
    setSignedInAdminId(null);
    setEditingAlbum(null);
    setEditingStory(null);
    setEditingCoverOpen(false);
    setAddThemeOpen(false);
  };

  const handleApproveSubmission = (id: string) => {
    const result = approveLocalSubmission(galleryState, id);
    if (!result.ok) return;
    commitGalleryState(result.state);
  };

  const handleRejectSubmission = (id: string) => {
    const result = rejectLocalSubmission(galleryState, id);
    commitGalleryState(result.state);
  };

  const handleSaveAlbum = (albumId: string, input: UpdateAlbumInput) => {
    const result = updateLocalAlbum(galleryState, albumId, input);
    if (!result.ok) return result;
    const saved = commitGalleryState(result.state);
    if (!saved.ok) {
      return { ok: false as const, error: saved.error || 'Could not save album changes.' };
    }
    return { ok: true as const };
  };

  const handleSaveStory = (storyId: string, input: UpdateStoryInput) => {
    const result = updateLocalStory(galleryState, storyId, input);
    if (!result.ok) return result;
    const saved = commitGalleryState(result.state);
    if (!saved.ok) {
      return { ok: false as const, error: saved.error || 'Could not save story changes.' };
    }
    return { ok: true as const };
  };

  const handleDeleteStory = (storyId: string) => {
    const nextState = deleteLocalStory(galleryState, storyId);
    commitGalleryState(nextState);
  };

  const handleSaveSchoolCover = (coverUrl: string) => {
    const result = updateLocalSchoolCover(galleryState, coverUrl);
    if (!result.ok) return result;
    const saved = commitGalleryState(result.state);
    if (!saved.ok) {
      return { ok: false as const, error: saved.error || 'Could not save cover photo.' };
    }
    return { ok: true as const };
  };

  const handleAddTheme = (rawTheme: string) => {
    const result = addLocalTheme(galleryState, rawTheme);
    if (!result.ok) return result;
    const saved = commitGalleryState(result.state);
    if (!saved.ok) {
      return { ok: false as const, error: saved.error || 'Could not save new theme.' };
    }
    return { ok: true as const };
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

  return (
    <div className="min-h-dvh flex flex-col bg-[#FDFBF7] text-[#1B2A49] pb-16 md:pb-0">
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

      <main className="flex-1 min-w-0">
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

      <footer className="border-t border-[#1B2A49]/10 bg-[#FDFBF7] mt-8 sm:mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 pb-8 md:pb-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1B2A49]/65 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <SchoolLogo className="w-7 h-7 shrink-0" />
            <p>
              {SCHOOL_INFO.schoolName} · “{SCHOOL_INFO.footerTagline}”
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-xs font-medium text-[#1B2A49]/75 hover:text-[#1B2A49] hover:underline whitespace-nowrap shrink-0 min-h-[36px] flex items-center"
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
        onSubmitLocal={handleCreateSubmission}
      />

      {/* Admin Portal (Sign In & Moderation Queue) */}
      <AdminModal
        isOpen={adminModalOpen}
        isAuthenticated={isAdminAuthenticated}
        needsSetup={!galleryState.adminCredential}
        signedInAdminId={signedInAdminId}
        submissions={submissions}
        stories={stories}
        onClose={() => setAdminModalOpen(false)}
        onClaimAdmin={handleAdminClaim}
        onLoginAdmin={handleAdminLogin}
        onLoggedOut={handleAdminLogout}
        onApproveSubmission={handleApproveSubmission}
        onRejectSubmission={handleRejectSubmission}
        onDeleteStory={handleDeleteStory}
      />

      {/* Admin Inline Edit Modals */}
      <EditAlbumModal
        album={editingAlbum}
        isAuthenticated={isAdminAuthenticated}
        themes={themes}
        onClose={() => setEditingAlbum(null)}
        onSaveLocal={handleSaveAlbum}
      />

      <EditStoryModal
        story={editingStory}
        isAuthenticated={isAdminAuthenticated}
        onClose={() => setEditingStory(null)}
        onSaveLocal={handleSaveStory}
        onDeleteLocal={handleDeleteStory}
      />

      <EditSchoolCoverModal
        isOpen={editingCoverOpen}
        currentCoverUrl={schoolCoverUrl}
        isAuthenticated={isAdminAuthenticated}
        onClose={() => setEditingCoverOpen(false)}
        onSaveLocal={handleSaveSchoolCover}
      />

      <AddThemeModal
        isOpen={addThemeOpen}
        themes={themes}
        isAuthenticated={isAdminAuthenticated}
        onClose={() => setAddThemeOpen(false)}
        onAddThemeLocal={handleAddTheme}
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
