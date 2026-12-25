import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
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
  DEFAULT_THEMES,
  INITIAL_ALBUMS,
  INITIAL_MILESTONES,
  INITIAL_STORIES,
  SCHOOL_INFO,
  STORY_HIGHLIGHTS,
} from './data/schoolData';
import { HOST_EMAIL } from './firebase';
import {
  type CloudSettings,
  type CreateSubmissionDraft,
  approveSubmissionInCloud,
  checkIsHostAdmin,
  createAlbumInCloud,
  createStoryInCloud,
  createSubmissionInCloud,
  deleteAlbumInCloud,
  deleteStoryInCloud,
  refreshAuthUser,
  registerWithEmailAndPassword,
  rejectSubmissionInCloud,
  resendVerificationEmail,
  saveSettingsToCloud,
  seedStarterGalleryToCloud,
  sendPasswordResetForId,
  signInWithGoogle,
  signInWithIdAndPassword,
  signOutAccount,
  subscribeAdminSubmissions,
  subscribeAuth,
  subscribePublicAlbums,
  subscribePublicSettings,
  subscribePublicStories,
  updateAlbumInCloud,
  updateStoryInCloud,
  updateStoryReactionInCloud,
} from './services/galleryService';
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

const SAVED_STORAGE_KEY = 'sai_anandam_saved_stories_v1';
const REACTIONS_STORAGE_KEY = 'sai_anandam_reactions_v1';

function extractFriendlyError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : fallback;
  try {
    const parsed = JSON.parse(msg) as { error?: string };
    return parsed.error || fallback;
  } catch {
    return msg || fallback;
  }
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('home');

  // Firebase Auth & Host state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isHostAdmin, setIsHostAdmin] = useState(false);
  const closeAdminOnSignInRef = useRef(false);

  // Live Firestore collections (fall back smoothly to bundled showcase before host seeds cloud)
  const [cloudSettings, setCloudSettings] = useState<CloudSettings | null>(null);
  const [cloudStories, setCloudStories] = useState<Story[]>([]);
  const [cloudAlbums, setCloudAlbums] = useState<Album[]>([]);
  const [submissions, setSubmissions] = useState<PendingSubmission[]>([]);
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
    }, 3600);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = subscribeAuth(async (user) => {
      setAuthUser(user);
      if (user && user.emailVerified) {
        const host = await checkIsHostAdmin(user);
        setIsHostAdmin(host);
        if (host && closeAdminOnSignInRef.current) {
          closeAdminOnSignInRef.current = false;
          setAdminModalOpen(false);
          showToast('Signed in to Host Mode');
        }
      } else {
        setIsHostAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [showToast]);

  // Public Firestore real-time listeners (zero PII, safe for all visitors)
  useEffect(() => {
    const unsubSettings = subscribePublicSettings(
      (settings) => setCloudSettings(settings),
      (err) => showToast(extractFriendlyError(err, 'Unable to sync school settings.'))
    );
    const unsubStories = subscribePublicStories(
      (list) => setCloudStories(list),
      (err) => showToast(extractFriendlyError(err, 'Unable to sync stories.'))
    );
    const unsubAlbums = subscribePublicAlbums(
      (list) => setCloudAlbums(list),
      (err) => showToast(extractFriendlyError(err, 'Unable to sync albums.'))
    );
    return () => {
      unsubSettings();
      unsubStories();
      unsubAlbums();
    };
  }, [showToast]);

  // Admin-only submissions queue listener (strictly gated so visitors never trigger PERMISSION_DENIED)
  useEffect(() => {
    if (!authReady || !isHostAdmin) {
      setSubmissions([]);
      return;
    }
    const unsub = subscribeAdminSubmissions(
      (list) => setSubmissions(list),
      (err) => showToast(extractFriendlyError(err, 'Unable to load visitor requests.'))
    );
    return () => unsub();
  }, [authReady, isHostAdmin, showToast]);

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

  const cloudHasData = Boolean(
    cloudSettings?.seeded || cloudStories.length > 0 || cloudAlbums.length > 0
  );

  // Display live cloud data once seeded/populated; otherwise fall back cleanly to bundled starter gallery
  const stories = cloudHasData ? cloudStories : INITIAL_STORIES;
  const albums = cloudHasData ? cloudAlbums : INITIAL_ALBUMS;
  const themes =
    cloudSettings && cloudSettings.themes.length > 0 ? cloudSettings.themes : DEFAULT_THEMES;
  const schoolCoverUrl = cloudSettings?.schoolCoverUrl || SCHOOL_INFO.campusImage;
  const milestones = INITIAL_MILESTONES;

  const isVerifiedUser = Boolean(authUser?.emailVerified);

  const pendingCount = useMemo(
    () => submissions.filter((s) => s.status === 'pending').length,
    [submissions]
  );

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

    const cloudStory = cloudStories.find((s) => s.id === storyId);
    if (cloudStory && authUser?.emailVerified) {
      try {
        await updateStoryReactionInCloud(cloudStory, reaction, currentlyActive);
      } catch (err) {
        showToast(extractFriendlyError(err, 'Could not sync reaction.'));
      }
    }
  };

  const handleOpenComposer = (kind: SubmissionKind, albumId?: string) => {
    setSubmissionKind(kind);
    setSubmissionAlbumId(albumId);
    setSubmissionOpen(true);
  };

  const handleSignInGoogle = async (): Promise<
    { ok: true } | { ok: false; error: string }
  > => {
    closeAdminOnSignInRef.current = adminModalOpen;
    const res = await signInWithGoogle();
    if (!res.ok) {
      closeAdminOnSignInRef.current = false;
      return res;
    }
    return { ok: true };
  };

  const handleSignInEmail = async (
    id: string,
    password: string
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    closeAdminOnSignInRef.current = adminModalOpen;
    const res = await signInWithIdAndPassword(id, password);
    if (!res.ok) {
      closeAdminOnSignInRef.current = false;
      return res;
    }
    return { ok: true };
  };

  const handleRegisterEmail = async (
    email: string,
    password: string
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    const res = await registerWithEmailAndPassword(email, password);
    if (!res.ok) return res;
    return { ok: true };
  };

  const handleRefreshAuth = async () => {
    const refreshed = await refreshAuthUser();
    setAuthUser(refreshed ? ({ ...refreshed } as User) : null);
    if (refreshed?.emailVerified) {
      const host = await checkIsHostAdmin(refreshed);
      setIsHostAdmin(host);
      if (host && adminModalOpen) {
        setAdminModalOpen(false);
        showToast('Signed in to Host Mode');
      }
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setIsHostAdmin(false);
    setSubmissions([]);
    setEditingAlbum(null);
    setCreatingAlbum(false);
    setEditingStory(null);
    setCreatingStory(false);
    setEditingPhotoCtx(null);
    setEditingCoverOpen(false);
    setAddThemeOpen(false);
    showToast('Signed out');
  };

  const handleSeedStarterGallery = async () => {
    if (!authUser) throw new Error('Sign in as host first.');
    await seedStarterGalleryToCloud(authUser.uid);
    showToast('Starter gallery published to the live cloud');
  };

  const handleSubmitContribution = async (draft: CreateSubmissionDraft) => {
    if (!authUser || !authUser.emailVerified) {
      throw new Error('Please sign in with Google to submit your request.');
    }
    await createSubmissionInCloud(draft, authUser.uid);
    showToast('Request sent to the school host queue');
  };

  const handleApproveSubmission = async (sub: PendingSubmission) => {
    if (!authUser) throw new Error('Sign in as host first.');
    await approveSubmissionInCloud(sub, albums, authUser.uid);
    showToast('Submission approved and published live');
  };

  const handleRejectSubmission = async (id: string) => {
    await rejectSubmissionInCloud(id);
    showToast('Submission rejected');
  };

  const ensureCloudSeededBeforeFirstEdit = async () => {
    if (!cloudHasData && authUser) {
      await seedStarterGalleryToCloud(authUser.uid);
    }
  };

  const handleSaveAlbum = async (album: Album, isNew: boolean, newTheme?: string) => {
    if (!authUser) throw new Error('Sign in as host to edit albums.');
    if (!isNew) {
      await ensureCloudSeededBeforeFirstEdit();
      await updateAlbumInCloud(album);
    } else {
      await createAlbumInCloud(album, authUser.uid);
    }
    const themesToEnsure = [newTheme, album.theme].filter(
      (t): t is string => Boolean(t && t.trim())
    );
    const missing = themesToEnsure.filter(
      (t) => !themes.some((existing) => existing.toLowerCase() === t.toLowerCase())
    );
    if (missing.length > 0) {
      await saveSettingsToCloud(
        { schoolCoverUrl, themes: [...themes, ...missing], seeded: true },
        authUser.uid
      );
    }
    showToast(isNew ? 'Album published live' : 'Album saved to cloud');
  };

  const handleDeleteAlbum = async (albumId: string) => {
    await ensureCloudSeededBeforeFirstEdit();
    await deleteAlbumInCloud(albumId);
    if (selectedAlbumId === albumId) setSelectedAlbumId(null);
    showToast('Album removed from cloud');
  };

  const handleSaveStory = async (story: Story, isNew: boolean) => {
    if (!authUser) throw new Error('Sign in as host to edit stories.');
    if (!isNew) {
      await ensureCloudSeededBeforeFirstEdit();
      await updateStoryInCloud(story);
    } else {
      await createStoryInCloud(story, authUser.uid);
    }
    showToast(isNew ? 'Story published live' : 'Story saved to cloud');
  };

  const handleDeleteStory = async (storyId: string) => {
    await ensureCloudSeededBeforeFirstEdit();
    await deleteStoryInCloud(storyId);
    showToast('Story removed from cloud');
  };

  const handleSaveSinglePhoto = async (ctx: EditablePhotoContext, updatedPhoto: StoryPhoto) => {
    await ensureCloudSeededBeforeFirstEdit();
    if (ctx.sourceType === 'story') {
      const parent = stories.find((s) => s.id === ctx.parentId);
      if (!parent) throw new Error('Story not found.');
      const nextPhotos = parent.photos.map((p) => (p.id === ctx.photo.id ? updatedPhoto : p));
      await updateStoryInCloud({ ...parent, photos: nextPhotos });
      if (lightboxState.isOpen && lightboxState.parentId === parent.id) {
        setLightboxState((prev) => ({ ...prev, photos: nextPhotos }));
      }
    } else {
      const parent = albums.find((a) => a.id === ctx.parentId);
      if (!parent) throw new Error('Album not found.');
      const nextPhotos = parent.photos.map((p) => (p.id === ctx.photo.id ? updatedPhoto : p));
      const nextCover = parent.coverUrl === ctx.photo.url ? updatedPhoto.url : parent.coverUrl;
      await updateAlbumInCloud({ ...parent, coverUrl: nextCover, photos: nextPhotos });
      if (lightboxState.isOpen && lightboxState.parentId === parent.id) {
        setLightboxState((prev) => ({ ...prev, photos: nextPhotos }));
      }
    }
    showToast('Photograph updated live');
  };

  const handleDeleteSinglePhoto = async (ctx: EditablePhotoContext) => {
    await ensureCloudSeededBeforeFirstEdit();
    if (ctx.sourceType === 'story') {
      const parent = stories.find((s) => s.id === ctx.parentId);
      if (!parent || parent.photos.length <= 1) {
        throw new Error('A story must keep at least 1 photograph.');
      }
      const nextPhotos = parent.photos.filter((p) => p.id !== ctx.photo.id);
      await updateStoryInCloud({ ...parent, photos: nextPhotos });
      setLightboxState((prev) => ({ ...prev, isOpen: false }));
    } else {
      const parent = albums.find((a) => a.id === ctx.parentId);
      if (!parent || parent.photos.length <= 1) {
        throw new Error('An album must keep at least 1 photograph.');
      }
      const nextPhotos = parent.photos.filter((p) => p.id !== ctx.photo.id);
      const nextCover =
        parent.coverUrl === ctx.photo.url ? nextPhotos[0].url : parent.coverUrl;
      await updateAlbumInCloud({ ...parent, coverUrl: nextCover, photos: nextPhotos });
      setLightboxState((prev) => ({ ...prev, isOpen: false }));
    }
    showToast('Photograph removed from cloud');
  };

  const handleSaveSchoolCover = async (coverUrl: string) => {
    if (!authUser) throw new Error('Sign in as host to update the cover photo.');
    await saveSettingsToCloud({ schoolCoverUrl: coverUrl, themes, seeded: true }, authUser.uid);
    showToast('School cover updated live');
  };

  const handleAddTheme = async (themeName: string) => {
    if (!authUser) throw new Error('Sign in as host to manage themes.');
    if (themes.some((t) => t.toLowerCase() === themeName.toLowerCase())) {
      throw new Error('That theme already exists.');
    }
    const nextThemes = [...themes, themeName];
    await saveSettingsToCloud({ schoolCoverUrl, themes: nextThemes, seeded: true }, authUser.uid);
    showToast(`Theme “${themeName}” saved live`);
  };

  const handleDeleteTheme = async (themeName: string) => {
    if (!authUser) throw new Error('Sign in as host to manage themes.');
    const nextThemes = themes.filter((t) => t !== themeName);
    if (nextThemes.length === 0) throw new Error('At least one active theme is required.');
    await saveSettingsToCloud({ schoolCoverUrl, themes: nextThemes, seeded: true }, authUser.uid);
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
        hostId={authUser?.email || null}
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
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold shadow-lg max-w-[92vw] text-center"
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

      {/* Community Submission Modal (Cloud queue with verified Google Sign-In) */}
      <SubmissionModal
        isOpen={submissionOpen}
        initialKind={submissionKind}
        initialAlbumId={submissionAlbumId}
        albums={albums}
        authUser={authUser}
        isVerifiedUser={isVerifiedUser}
        onSignInGoogle={handleSignInGoogle}
        onResendVerification={resendVerificationEmail}
        onRefreshAuth={handleRefreshAuth}
        onClose={() => setSubmissionOpen(false)}
        onSubmit={handleSubmitContribution}
      />

      {/* Host Administration Portal (Firebase Auth + live Firestore requests queue) */}
      <AdminModal
        isOpen={adminModalOpen}
        authUser={authUser}
        isVerifiedUser={isVerifiedUser}
        isHostSignedIn={isHostAdmin}
        hostEmail={HOST_EMAIL}
        cloudHasData={cloudHasData}
        submissions={submissions}
        stories={stories}
        albums={albums}
        onClose={() => setAdminModalOpen(false)}
        onSignInGoogle={handleSignInGoogle}
        onSignInEmail={handleSignInEmail}
        onRegisterEmail={handleRegisterEmail}
        onResendVerification={resendVerificationEmail}
        onRefreshAuth={handleRefreshAuth}
        onResetPassword={sendPasswordResetForId}
        onSignOut={handleSignOut}
        onSeedStarterGallery={handleSeedStarterGallery}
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
