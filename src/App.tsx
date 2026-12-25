import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AddThemeModal,
  type EditablePhotoContext,
  EditAlbumModal,
  EditPhotoModal,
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
  PendingSubmission,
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
  addLocalTheme,
  approveLocalSubmission,
  claimLocalAdmin,
  createLocalSubmission,
  deleteLocalStory,
  getPendingCount,
  loadGalleryState,
  rejectLocalSubmission,
  saveGalleryState,
  toggleLocalReaction,
  updateLocalSchoolCover,
  verifyLocalAdminLogin,
} from './utils/localGalleryStore';

const SAVED_STORAGE_KEY = 'sai_anandam_saved_stories_v1';
const REACTIONS_STORAGE_KEY = 'sai_anandam_reactions_v1';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('home');

  // Direct local gallery state (zero email verification or external auth setup)
  const [galleryState, setGalleryState] = useState<LocalGalleryState>(() => loadGalleryState());
  const [hostSessionId, setHostSessionId] = useState<string | null>(null);
  const isHostAdmin = hostSessionId !== null;
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Per-browser saved stories and reaction toggles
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

  // Modals
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [submissionKind, setSubmissionKind] = useState<SubmissionKind>('story');
  const [submissionAlbumId, setSubmissionAlbumId] = useState<string | undefined>(undefined);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [creatingAlbum, setCreatingAlbum] = useState(false);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [creatingStory, setCreatingStory] = useState(false);
  const [editingPhotoCtx, setEditingPhotoCtx] = useState<EditablePhotoContext | null>(null);
  const [editingCoverOpen, setEditingCoverOpen] = useState(false);
  const [addThemeOpen, setAddThemeOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    isOpen: boolean;
    photos: StoryPhoto[];
    initialIndex: number;
    title: string;
    sourceType?: 'story' | 'album';
    parentId?: string;
  }>({
    isOpen: false,
    photos: [],
    initialIndex: 0,
    title: '',
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const persistState = useCallback(
    (next: LocalGalleryState) => {
      setGalleryState(next);
      const res = saveGalleryState(next);
      if (!res.ok && res.error) {
        showToast(res.error);
      }
    },
    [showToast]
  );

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(REACTIONS_STORAGE_KEY, JSON.stringify(userReactionsMap));
    } catch {
      // Ignore storage errors
    }
  }, [userReactionsMap]);

  const { stories, albums, milestones, themes, schoolCoverUrl, submissions, adminCredential } =
    galleryState;

  const pendingCount = useMemo(() => getPendingCount(galleryState), [galleryState]);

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
    persistState(toggleLocalReaction(galleryState, storyId, reaction, currentlyActive));
  };

  const handleOpenComposer = (kind: SubmissionKind, albumId?: string) => {
    setSubmissionKind(kind);
    setSubmissionAlbumId(albumId);
    setSubmissionOpen(true);
  };

  const handleSetupHost = async (
    id: string,
    password: string
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    const res = await claimLocalAdmin(galleryState, id, password);
    if (!res.ok) return res;
    persistState(res.state);
    setHostSessionId(res.adminId);
    setAdminModalOpen(false);
    showToast('Host login saved — Host Mode active');
    return { ok: true };
  };

  const handleHostSignIn = async (
    id: string,
    password: string
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    const res = await verifyLocalAdminLogin(galleryState, id, password);
    if (!res.ok) return res;
    setHostSessionId(res.adminId);
    setAdminModalOpen(false);
    showToast('Signed in to Host Mode');
    return { ok: true };
  };

  const handleSignOut = () => {
    setHostSessionId(null);
    setEditingAlbum(null);
    setCreatingAlbum(false);
    setEditingStory(null);
    setCreatingStory(false);
    setEditingPhotoCtx(null);
    setEditingCoverOpen(false);
    setAddThemeOpen(false);
    showToast('Signed out');
  };

  const handleSubmitContribution = async (draft: CreateSubmissionInput) => {
    const res = createLocalSubmission(galleryState, draft);
    if (!res.ok) {
      throw new Error(res.error);
    }
    persistState(res.state);
    showToast('Submission sent for host approval');
  };

  const handleApproveSubmission = async (sub: PendingSubmission) => {
    const res = approveLocalSubmission(galleryState, sub.id);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    persistState(res.state);
    showToast('Submission approved and published');
  };

  const handleRejectSubmission = async (id: string) => {
    const res = rejectLocalSubmission(galleryState, id);
    persistState(res.state);
    showToast('Submission rejected');
  };

  const handleSaveAlbum = async (album: Album, isNew: boolean, newTheme?: string) => {
    const nextAlbums = isNew
      ? [album, ...galleryState.albums]
      : galleryState.albums.map((a) => (a.id === album.id ? album : a));
    let nextThemes = galleryState.themes;
    if (newTheme && !nextThemes.some((t) => t.toLowerCase() === newTheme.toLowerCase())) {
      nextThemes = [...nextThemes, newTheme];
    }
    if (album.theme && !nextThemes.some((t) => t.toLowerCase() === album.theme.toLowerCase())) {
      nextThemes = [...nextThemes, album.theme];
    }
    persistState({ ...galleryState, albums: nextAlbums, themes: nextThemes });
    showToast(isNew ? 'Album published' : 'Album saved');
  };

  const handleDeleteAlbum = async (albumId: string) => {
    const nextAlbums = galleryState.albums.filter((a) => a.id !== albumId);
    persistState({ ...galleryState, albums: nextAlbums });
    if (selectedAlbumId === albumId) setSelectedAlbumId(null);
    showToast('Album removed');
  };

  const handleSaveStory = async (story: Story, isNew: boolean) => {
    const nextStories = isNew
      ? [story, ...galleryState.stories]
      : galleryState.stories.map((s) => (s.id === story.id ? story : s));
    nextStories.sort((a, b) => (b.isoDate || '').localeCompare(a.isoDate || ''));
    persistState({ ...galleryState, stories: nextStories });
    showToast(isNew ? 'Story published' : 'Story saved');
  };

  const handleDeleteStory = async (storyId: string) => {
    persistState(deleteLocalStory(galleryState, storyId));
    showToast('Story removed');
  };

  const handleSaveSinglePhoto = async (ctx: EditablePhotoContext, updatedPhoto: StoryPhoto) => {
    if (ctx.sourceType === 'story') {
      const nextStories = galleryState.stories.map((s) => {
        if (s.id !== ctx.parentId) return s;
        const nextPhotos = s.photos.map((p) => (p.id === ctx.photo.id ? updatedPhoto : p));
        if (lightboxState.isOpen && lightboxState.parentId === s.id) {
          setLightboxState((prev) => ({ ...prev, photos: nextPhotos }));
        }
        return { ...s, photos: nextPhotos };
      });
      persistState({ ...galleryState, stories: nextStories });
    } else {
      const nextAlbums = galleryState.albums.map((a) => {
        if (a.id !== ctx.parentId) return a;
        const nextPhotos = a.photos.map((p) => (p.id === ctx.photo.id ? updatedPhoto : p));
        const nextCover = a.coverUrl === ctx.photo.url ? updatedPhoto.url : a.coverUrl;
        if (lightboxState.isOpen && lightboxState.parentId === a.id) {
          setLightboxState((prev) => ({ ...prev, photos: nextPhotos }));
        }
        return { ...a, coverUrl: nextCover, photos: nextPhotos };
      });
      persistState({ ...galleryState, albums: nextAlbums });
    }
    showToast('Photograph updated');
  };

  const handleDeleteSinglePhoto = async (ctx: EditablePhotoContext) => {
    if (ctx.sourceType === 'story') {
      const parent = galleryState.stories.find((s) => s.id === ctx.parentId);
      if (!parent || parent.photos.length <= 1) {
        throw new Error('A story must keep at least 1 photograph.');
      }
      const nextPhotos = parent.photos.filter((p) => p.id !== ctx.photo.id);
      const nextStories = galleryState.stories.map((s) =>
        s.id === ctx.parentId ? { ...s, photos: nextPhotos } : s
      );
      persistState({ ...galleryState, stories: nextStories });
      setLightboxState((prev) => ({ ...prev, isOpen: false }));
    } else {
      const parent = galleryState.albums.find((a) => a.id === ctx.parentId);
      if (!parent || parent.photos.length <= 1) {
        throw new Error('An album must keep at least 1 photograph.');
      }
      const nextPhotos = parent.photos.filter((p) => p.id !== ctx.photo.id);
      const nextCover =
        parent.coverUrl === ctx.photo.url ? nextPhotos[0].url : parent.coverUrl;
      const nextAlbums = galleryState.albums.map((a) =>
        a.id === ctx.parentId ? { ...a, coverUrl: nextCover, photos: nextPhotos } : a
      );
      persistState({ ...galleryState, albums: nextAlbums });
      setLightboxState((prev) => ({ ...prev, isOpen: false }));
    }
    showToast('Photograph removed');
  };

  const handleSaveSchoolCover = async (coverUrl: string) => {
    const res = updateLocalSchoolCover(galleryState, coverUrl);
    if (!res.ok) throw new Error(res.error);
    persistState(res.state);
    showToast('School cover updated');
  };

  const handleAddTheme = async (themeName: string) => {
    const res = addLocalTheme(galleryState, themeName);
    if (!res.ok) throw new Error(res.error);
    persistState(res.state);
    showToast(`Theme “${res.theme}” saved`);
  };

  const handleDeleteTheme = async (themeName: string) => {
    const nextThemes = galleryState.themes.filter((t) => t !== themeName);
    persistState({
      ...galleryState,
      themes: nextThemes.length > 0 ? nextThemes : galleryState.themes,
    });
    showToast(`Theme “${themeName}” removed`);
  };

  const handleSelectMilestone = (milestone: Milestone) => {
    setFilters({ ...DEFAULT_FILTERS, term: milestone.term, stream: milestone.stream });
    setActiveNav('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectValueFromPhilosophy = (value: CharacterValueId) => {
    setFilters({ ...DEFAULT_FILTERS, value });
    setActiveNav('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreHighlightInFeed = (hl: StoryHighlight) => {
    if (hl.term) setFilters({ ...DEFAULT_FILTERS, term: hl.term });
    else if (hl.stream) setFilters({ ...DEFAULT_FILTERS, stream: hl.stream });
    else if (hl.value) setFilters({ ...DEFAULT_FILTERS, value: hl.value });
    else if (hl.searchTag) setFilters({ ...DEFAULT_FILTERS, search: hl.searchTag });
    else setFilters(DEFAULT_FILTERS);
    setActiveNav('home');
  };

  const handleMarkHighlightViewed = useCallback((highlightId: string) => {
    setViewedHighlightIds((prev) =>
      prev.includes(highlightId) ? prev : [...prev, highlightId]
    );
  }, []);

  const canDeleteEditingPhoto = useMemo(() => {
    if (!editingPhotoCtx) return false;
    if (editingPhotoCtx.sourceType === 'story') {
      const parent = stories.find((s) => s.id === editingPhotoCtx.parentId);
      return Boolean(parent && parent.photos.length > 1);
    }
    const parent = albums.find((a) => a.id === editingPhotoCtx.parentId);
    return Boolean(parent && parent.photos.length > 1);
  }, [editingPhotoCtx, stories, albums]);

  return (
    <div className="min-h-dvh flex flex-col bg-[#FDFBF7] text-[#1B2A49] pb-16 md:pb-0">
      <Header
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdmin={() => setAdminModalOpen(true)}
        isAdminAuthenticated={isHostAdmin}
        pendingCount={pendingCount}
        hostId={hostSessionId}
        onOpenNewStory={() => {
          setEditingStory(null);
          setCreatingStory(true);
        }}
        onOpenNewAlbum={() => {
          setEditingAlbum(null);
          setCreatingAlbum(true);
        }}
        onOpenAddTheme={() => setAddThemeOpen(true)}
        onOpenSchoolCover={() => setEditingCoverOpen(true)}
        onLogout={handleSignOut}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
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
            isAdminAuthenticated={isHostAdmin}
            pendingCount={pendingCount}
            onOpenNewStory={() => {
              setEditingStory(null);
              setCreatingStory(true);
            }}
            onOpenNewAlbum={() => {
              setEditingAlbum(null);
              setCreatingAlbum(true);
            }}
            onOpenRequests={() => setAdminModalOpen(true)}
            onOpenAddTheme={() => setAddThemeOpen(true)}
            onEditSchoolCover={() => setEditingCoverOpen(true)}
            onEditStory={(story) => {
              setCreatingStory(false);
              setEditingStory(story);
            }}
            onEditPhoto={(story, photo) =>
              setEditingPhotoCtx({
                sourceType: 'story',
                parentId: story.id,
                parentTitle: story.title,
                photo,
              })
            }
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
            onOpenLightbox={(photos, initialIndex, title) => {
              const ownerStory = stories.find((s) => s.title === title);
              setLightboxState({
                isOpen: true,
                photos,
                initialIndex,
                title,
                sourceType: ownerStory ? 'story' : undefined,
                parentId: ownerStory?.id,
              });
            }}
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
            isAdminAuthenticated={isHostAdmin}
            onSelectAlbum={(album) => setSelectedAlbumId(album.id)}
            onAddAlbumPictures={(albumId) => handleOpenComposer('album', albumId)}
            onEditAlbum={(album) => {
              setCreatingAlbum(false);
              setEditingAlbum(album);
            }}
            onNewAlbum={() => {
              setEditingAlbum(null);
              setCreatingAlbum(true);
            }}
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

      {/* Community Submission Modal (no sign-in or verification required) */}
      <SubmissionModal
        isOpen={submissionOpen}
        initialKind={submissionKind}
        initialAlbumId={submissionAlbumId}
        albums={albums}
        onClose={() => setSubmissionOpen(false)}
        onSubmit={handleSubmitContribution}
      />

      {/* Host Administration Portal (direct local Host ID & Password) */}
      <AdminModal
        isOpen={adminModalOpen}
        isHostConfigured={Boolean(adminCredential)}
        isHostSignedIn={isHostAdmin}
        hostId={hostSessionId}
        submissions={submissions}
        stories={stories}
        albums={albums}
        onClose={() => setAdminModalOpen(false)}
        onSetupHost={handleSetupHost}
        onSignIn={handleHostSignIn}
        onSignOut={handleSignOut}
        onApproveSubmission={handleApproveSubmission}
        onRejectSubmission={handleRejectSubmission}
        onEditStory={(story) => {
          setCreatingStory(false);
          setEditingStory(story);
        }}
        onNewStory={() => {
          setEditingStory(null);
          setCreatingStory(true);
        }}
        onDeleteStory={handleDeleteStory}
        onEditAlbum={(album) => {
          setCreatingAlbum(false);
          setEditingAlbum(album);
        }}
        onNewAlbum={() => {
          setEditingAlbum(null);
          setCreatingAlbum(true);
        }}
        onDeleteAlbum={handleDeleteAlbum}
      />

      {/* Host Create / Edit Modals */}
      <EditAlbumModal
        album={editingAlbum}
        isCreating={creatingAlbum}
        isAuthenticated={isHostAdmin}
        themes={themes}
        onClose={() => {
          setEditingAlbum(null);
          setCreatingAlbum(false);
        }}
        onSaveCloud={handleSaveAlbum}
        onDeleteCloud={handleDeleteAlbum}
      />

      <EditStoryModal
        story={editingStory}
        isCreating={creatingStory}
        albums={albums}
        isAuthenticated={isHostAdmin}
        onClose={() => {
          setEditingStory(null);
          setCreatingStory(false);
        }}
        onSaveCloud={handleSaveStory}
        onDeleteCloud={handleDeleteStory}
      />

      <EditPhotoModal
        context={editingPhotoCtx}
        isAuthenticated={isHostAdmin}
        canDelete={canDeleteEditingPhoto}
        onClose={() => setEditingPhotoCtx(null)}
        onSave={handleSaveSinglePhoto}
        onDelete={handleDeleteSinglePhoto}
      />

      <EditSchoolCoverModal
        isOpen={editingCoverOpen}
        currentCoverUrl={schoolCoverUrl}
        isAuthenticated={isHostAdmin}
        onClose={() => setEditingCoverOpen(false)}
        onSaveCloud={handleSaveSchoolCover}
      />

      <AddThemeModal
        isOpen={addThemeOpen}
        themes={themes}
        isAuthenticated={isHostAdmin}
        onClose={() => setAddThemeOpen(false)}
        onAddThemeCloud={handleAddTheme}
        onDeleteThemeCloud={handleDeleteTheme}
      />

      {/* Album Detail & Lightbox & Privacy */}
      <AlbumDetailModal
        album={selectedAlbum}
        isAdminAuthenticated={isHostAdmin}
        onClose={() => setSelectedAlbumId(null)}
        onOpenLightbox={(photos, initialIndex, title) =>
          setLightboxState({
            isOpen: true,
            photos,
            initialIndex,
            title,
            sourceType: 'album',
            parentId: selectedAlbum?.id,
          })
        }
        onAddPicturesToAlbum={(albumId) => {
          setSelectedAlbumId(null);
          handleOpenComposer('album', albumId);
        }}
        onEditAlbum={(album) => {
          setCreatingAlbum(false);
          setEditingAlbum(album);
        }}
        onEditPhoto={(album, photo) =>
          setEditingPhotoCtx({
            sourceType: 'album',
            parentId: album.id,
            parentTitle: album.title,
            photo,
          })
        }
      />

      <LightboxModal
        isOpen={lightboxState.isOpen}
        photos={lightboxState.photos}
        initialIndex={lightboxState.initialIndex}
        title={lightboxState.title}
        isAdminAuthenticated={isHostAdmin}
        onEditPhoto={
          lightboxState.sourceType && lightboxState.parentId
            ? (photo) =>
                setEditingPhotoCtx({
                  sourceType: lightboxState.sourceType!,
                  parentId: lightboxState.parentId!,
                  parentTitle: lightboxState.title,
                  photo,
                })
            : undefined
        }
        onClose={() => setLightboxState((prev) => ({ ...prev, isOpen: false }))}
      />

      <PrivacyModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
