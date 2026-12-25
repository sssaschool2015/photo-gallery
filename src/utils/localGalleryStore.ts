import {
  DEFAULT_THEMES,
  INITIAL_ALBUMS,
  INITIAL_MILESTONES,
  INITIAL_STORIES,
  SCHOOL_INFO,
} from '../data/schoolData';
import type {
  AcademicTerm,
  ActivityStream,
  Album,
  AlbumPhotoItem,
  CharacterValueId,
  ClassWing,
  Milestone,
  PendingSubmission,
  ReactionKey,
  Story,
  StoryPhoto,
  SubmissionKind,
} from '../types/gallery';
import {
  convertSubmissionToStory,
  formatReadableDate,
  normalizeThemeName,
  toggleStoryReaction,
  validateSubmissionDraft,
} from './galleryLogic';

export const GALLERY_STORAGE_KEY = 'sai_anandam_gallery_state_v1';

export interface LocalAdminCredential {
  adminId: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface LocalGalleryState {
  version: 1;
  stories: Story[];
  albums: Album[];
  milestones: Milestone[];
  themes: string[];
  schoolCoverUrl: string;
  submissions: PendingSubmission[];
  adminCredential: LocalAdminCredential | null;
}

export interface CreateSubmissionInput {
  kind: SubmissionKind;
  submitterName: string;
  contact: string;
  title: string;
  caption: string;
  evidenceQuote: string;
  isoDate: string;
  academicYear: string;
  term: AcademicTerm;
  month: string;
  stream: ActivityStream;
  wing: ClassWing;
  values: CharacterValueId[];
  targetAlbumId?: string;
  photos: StoryPhoto[];
}

export interface UpdateAlbumInput {
  title: string;
  description: string;
  theme: string;
  academicYear: string;
  term: AcademicTerm;
  wing: ClassWing;
  coverUrl: string;
  photos: AlbumPhotoItem[];
}

export interface UpdateStoryInput {
  title: string;
  caption: string;
  evidenceQuote: string;
  academicYear: string;
  term: AcademicTerm;
  stream: ActivityStream;
  wing: ClassWing;
  values: CharacterValueId[];
  photos: StoryPhoto[];
}

export function createSeedGalleryState(): LocalGalleryState {
  return {
    version: 1,
    stories: INITIAL_STORIES.map((s) => ({
      ...s,
      values: [...s.values],
      photos: s.photos.map((p) => ({ ...p })),
      reactions: { ...s.reactions },
    })),
    albums: INITIAL_ALBUMS.map((a) => ({
      ...a,
      photos: a.photos.map((p) => ({ ...p })),
    })),
    milestones: INITIAL_MILESTONES.map((m) => ({ ...m })),
    themes: [...DEFAULT_THEMES],
    schoolCoverUrl: SCHOOL_INFO.campusImage,
    submissions: [],
    adminCredential: null,
  };
}

export function isSafePhotoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  return false;
}

export function sanitizePhotos<T extends { id: string; url: string; title?: string; caption: string; alt: string }>(
  photos: T[],
  maxCount = 12
): T[] {
  return photos
    .filter((p) => p && typeof p.url === 'string' && isSafePhotoUrl(p.url))
    .slice(0, maxCount)
    .map((p, idx) => ({
      ...p,
      id: p.id || `photo-${Date.now()}-${idx}`,
      url: p.url.trim(),
      title: typeof p.title === 'string' ? p.title.trim().slice(0, 80) : '',
      caption: typeof p.caption === 'string' ? p.caption.trim().slice(0, 220) : '',
      alt: typeof p.alt === 'string' && p.alt.trim() ? p.alt.trim().slice(0, 140) : 'School memory photograph',
    }));
}

export function getPendingCount(state: LocalGalleryState): number {
  return state.submissions.filter((s) => s.status === 'pending').length;
}

export function hydrateGalleryState(raw: unknown): LocalGalleryState {
  const seed = createSeedGalleryState();
  if (!raw || typeof raw !== 'object') return seed;
  const candidate = raw as Partial<LocalGalleryState>;

  const stories =
    Array.isArray(candidate.stories) && candidate.stories.length > 0
      ? candidate.stories.map((s) => ({
          ...s,
          academicYear: s.academicYear || '2025–26',
          photos: sanitizePhotos(Array.isArray(s.photos) ? s.photos : [], 12),
        }))
      : seed.stories;

  const albums =
    Array.isArray(candidate.albums) && candidate.albums.length > 0
      ? candidate.albums.map((a) => ({
          ...a,
          theme: a.theme || DEFAULT_THEMES[0],
          academicYear: a.academicYear || '2025–26',
          coverUrl:
            typeof a.coverUrl === 'string' && isSafePhotoUrl(a.coverUrl)
              ? a.coverUrl
              : SCHOOL_INFO.campusImage,
          photos: sanitizePhotos(Array.isArray(a.photos) ? a.photos : [], 20),
        }))
      : seed.albums;

  const milestones =
    Array.isArray(candidate.milestones) && candidate.milestones.length > 0
      ? candidate.milestones
      : seed.milestones;

  const mergedThemes = Array.from(
    new Set([
      ...(Array.isArray(candidate.themes) ? candidate.themes : DEFAULT_THEMES),
      ...albums.map((a) => a.theme).filter(Boolean),
    ])
  );

  const schoolCoverUrl =
    typeof candidate.schoolCoverUrl === 'string' && isSafePhotoUrl(candidate.schoolCoverUrl)
      ? candidate.schoolCoverUrl
      : seed.schoolCoverUrl;

  const submissions = Array.isArray(candidate.submissions)
    ? candidate.submissions
    : [];

  const adminCredential =
    candidate.adminCredential &&
    typeof candidate.adminCredential.adminId === 'string' &&
    typeof candidate.adminCredential.salt === 'string' &&
    typeof candidate.adminCredential.passwordHash === 'string'
      ? candidate.adminCredential
      : null;

  return {
    version: 1,
    stories,
    albums,
    milestones,
    themes: mergedThemes.length > 0 ? mergedThemes : [...DEFAULT_THEMES],
    schoolCoverUrl,
    submissions,
    adminCredential,
  };
}

export function loadGalleryState(): LocalGalleryState {
  try {
    const raw = window.localStorage.getItem(GALLERY_STORAGE_KEY);
    if (!raw) return createSeedGalleryState();
    return hydrateGalleryState(JSON.parse(raw));
  } catch {
    return createSeedGalleryState();
  }
}

export function saveGalleryState(state: LocalGalleryState): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'QuotaExceededError' || err.code === 22)) {
      return {
        ok: false,
        error: 'Device storage is full. Try removing old uploaded photos or selecting smaller images.',
      };
    }
    return {
      ok: false,
      error: 'Could not save changes to this browser storage.',
    };
  }
}

/* ---------- Pure State Mutations ---------- */

export function toggleLocalReaction(
  state: LocalGalleryState,
  storyId: string,
  reaction: ReactionKey,
  currentlyActive: boolean
): LocalGalleryState {
  return {
    ...state,
    stories: state.stories.map((story) =>
      story.id === storyId ? toggleStoryReaction(story, reaction, currentlyActive) : story
    ),
  };
}

export function createLocalSubmission(
  state: LocalGalleryState,
  input: CreateSubmissionInput
):
  | { ok: true; state: LocalGalleryState; submission: PendingSubmission; pendingCount: number }
  | { ok: false; error: string; errors?: Record<string, string> } {
  const safePhotos = sanitizePhotos(input.photos, 10);
  const validation = validateSubmissionDraft({
    kind: input.kind,
    submitterName: input.submitterName,
    contact: input.contact,
    title: input.title,
    caption: input.caption,
    evidenceQuote: input.evidenceQuote,
    values: input.values,
    photos: safePhotos,
    targetAlbumId: input.kind === 'album' ? input.targetAlbumId : undefined,
  });

  if (!validation.valid) {
    return {
      ok: false,
      error: 'Please review the highlighted fields before submitting.',
      errors: validation.errors as Record<string, string>,
    };
  }

  const formatted = formatReadableDate(input.isoDate);
  const targetAlbum = input.targetAlbumId
    ? state.albums.find((a) => a.id === input.targetAlbumId)
    : undefined;

  const submission: PendingSubmission = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: input.kind,
    submitterName: input.submitterName.trim(),
    contact: input.contact.trim(),
    title:
      input.kind === 'album'
        ? targetAlbum?.title || 'Album Photo Contribution'
        : input.title.trim(),
    caption: input.caption.trim(),
    evidenceQuote: input.evidenceQuote.trim(),
    isoDate: input.isoDate,
    academicYear: input.academicYear || formatted.academicYear,
    term: input.term,
    month: input.month || formatted.month,
    stream: input.stream,
    wing: input.wing,
    values: input.values.slice(0, 3),
    targetAlbumId: input.kind === 'album' ? input.targetAlbumId : undefined,
    photos: safePhotos,
    submittedAt: new Date().toISOString(),
    status: 'pending',
  };

  const nextState: LocalGalleryState = {
    ...state,
    submissions: [submission, ...state.submissions],
  };

  return {
    ok: true,
    state: nextState,
    submission,
    pendingCount: getPendingCount(nextState),
  };
}

export function approveLocalSubmission(
  state: LocalGalleryState,
  submissionId: string
): { ok: true; state: LocalGalleryState; pendingCount: number } | { ok: false; error: string } {
  const target = state.submissions.find((s) => s.id === submissionId);
  if (!target) {
    return { ok: false, error: 'Submission not found.' };
  }
  if (target.status !== 'pending') {
    return { ok: true, state, pendingCount: getPendingCount(state) };
  }

  let nextStories = state.stories;
  let nextAlbums = state.albums;

  if (target.kind === 'story') {
    const newStory = convertSubmissionToStory(target);
    nextStories = [newStory, ...state.stories];
  } else if (target.targetAlbumId) {
    nextAlbums = state.albums.map((album) => {
      if (album.id !== target.targetAlbumId) return album;
      const addedPhotos: AlbumPhotoItem[] = target.photos.map((p, idx) => ({
        id: `${album.id}-sub-${target.id}-${idx}`,
        url: p.url,
        title: p.title || `${target.submitterName} Contribution`,
        caption: p.caption || target.caption,
        alt: p.alt || album.title,
      }));
      return {
        ...album,
        photos: [...addedPhotos, ...album.photos].slice(0, 24),
      };
    });
  }

  const nextState: LocalGalleryState = {
    ...state,
    stories: nextStories,
    albums: nextAlbums,
    submissions: state.submissions.map((s) =>
      s.id === submissionId ? { ...s, status: 'approved' } : s
    ),
  };

  return {
    ok: true,
    state: nextState,
    pendingCount: getPendingCount(nextState),
  };
}

export function rejectLocalSubmission(
  state: LocalGalleryState,
  submissionId: string
): { ok: true; state: LocalGalleryState; pendingCount: number } {
  const nextState: LocalGalleryState = {
    ...state,
    submissions: state.submissions.map((s) =>
      s.id === submissionId ? { ...s, status: 'rejected' } : s
    ),
  };
  return {
    ok: true,
    state: nextState,
    pendingCount: getPendingCount(nextState),
  };
}

export function addLocalTheme(
  state: LocalGalleryState,
  rawTheme: string
): { ok: true; state: LocalGalleryState; theme: string } | { ok: false; error: string } {
  const cleaned = normalizeThemeName(rawTheme);
  if (cleaned.length < 2) {
    return { ok: false, error: 'Theme name must be at least 2 characters.' };
  }
  const exists = state.themes.some((t) => t.toLowerCase() === cleaned.toLowerCase());
  const nextThemes = exists ? state.themes : [...state.themes, cleaned];
  return {
    ok: true,
    theme: cleaned,
    state: {
      ...state,
      themes: nextThemes,
    },
  };
}

export function updateLocalSchoolCover(
  state: LocalGalleryState,
  coverUrl: string
): { ok: true; state: LocalGalleryState; schoolCoverUrl: string } | { ok: false; error: string } {
  if (!isSafePhotoUrl(coverUrl)) {
    return { ok: false, error: 'Please select or upload a valid image.' };
  }
  const trimmed = coverUrl.trim();
  return {
    ok: true,
    schoolCoverUrl: trimmed,
    state: {
      ...state,
      schoolCoverUrl: trimmed,
    },
  };
}

export function updateLocalAlbum(
  state: LocalGalleryState,
  albumId: string,
  input: UpdateAlbumInput
): { ok: true; state: LocalGalleryState; album: Album } | { ok: false; error: string } {
  const existing = state.albums.find((a) => a.id === albumId);
  if (!existing) {
    return { ok: false, error: 'Album not found.' };
  }
  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: 'Album name is required.' };
  }

  const nextTheme = normalizeThemeName(input.theme) || existing.theme;
  const safePhotos = sanitizePhotos(input.photos, 20);
  if (safePhotos.length === 0) {
    return { ok: false, error: 'Album must keep at least 1 valid photograph.' };
  }
  const nextCover = isSafePhotoUrl(input.coverUrl)
    ? input.coverUrl.trim()
    : safePhotos[0].url;

  const updatedAlbum: Album = {
    ...existing,
    title: title.slice(0, 100),
    description: input.description.trim().slice(0, 280),
    theme: nextTheme,
    academicYear: input.academicYear || existing.academicYear,
    term: input.term || existing.term,
    wing: input.wing || existing.wing,
    coverUrl: nextCover,
    photos: safePhotos,
  };

  const hasTheme = state.themes.some((t) => t.toLowerCase() === nextTheme.toLowerCase());
  const nextThemes = hasTheme ? state.themes : [...state.themes, nextTheme];

  return {
    ok: true,
    album: updatedAlbum,
    state: {
      ...state,
      themes: nextThemes,
      albums: state.albums.map((a) => (a.id === albumId ? updatedAlbum : a)),
    },
  };
}

export function updateLocalStory(
  state: LocalGalleryState,
  storyId: string,
  input: UpdateStoryInput
): { ok: true; state: LocalGalleryState; story: Story } | { ok: false; error: string } {
  const existing = state.stories.find((s) => s.id === storyId);
  if (!existing) {
    return { ok: false, error: 'Story not found.' };
  }
  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: 'Story title is required.' };
  }
  const safePhotos = sanitizePhotos(input.photos, 10);
  if (safePhotos.length === 0) {
    return { ok: false, error: 'Story must keep at least 1 valid photograph.' };
  }

  const updatedStory: Story = {
    ...existing,
    title: title.slice(0, 100),
    caption: input.caption.trim().slice(0, 320),
    evidenceQuote: input.evidenceQuote.trim().slice(0, 320),
    academicYear: input.academicYear || existing.academicYear,
    term: input.term || existing.term,
    stream: input.stream || existing.stream,
    wing: input.wing || existing.wing,
    values: input.values.length > 0 ? input.values.slice(0, 3) : existing.values,
    photos: safePhotos,
  };

  return {
    ok: true,
    story: updatedStory,
    state: {
      ...state,
      stories: state.stories.map((s) => (s.id === storyId ? updatedStory : s)),
    },
  };
}

export function deleteLocalStory(
  state: LocalGalleryState,
  storyId: string
): LocalGalleryState {
  return {
    ...state,
    stories: state.stories.filter((s) => s.id !== storyId),
  };
}

/* ---------- Browser-Local Admin Auth (Salted SHA-256 via Web Crypto) ---------- */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const buf = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < buf.length; i += 1) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(buf);
}

export async function hashAdminPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
  // Fallback FNV-1a style digest for non-secure test contexts without SubtleCrypto
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export async function claimLocalAdmin(
  state: LocalGalleryState,
  adminIdRaw: string,
  password: string
): Promise<
  | { ok: true; state: LocalGalleryState; adminId: string }
  | { ok: false; error: string }
> {
  if (state.adminCredential) {
    return { ok: false, error: 'Admin account is already configured on this device.' };
  }
  const adminId = adminIdRaw.trim();
  if (adminId.length < 3) {
    return { ok: false, error: 'Admin ID must be at least 3 characters.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const salt = generateSalt();
  const passwordHash = await hashAdminPassword(password, salt);
  const credential: LocalAdminCredential = {
    adminId,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  return {
    ok: true,
    adminId,
    state: {
      ...state,
      adminCredential: credential,
    },
  };
}

export async function verifyLocalAdminLogin(
  state: LocalGalleryState,
  adminIdRaw: string,
  password: string
): Promise<{ ok: true; adminId: string } | { ok: false; error: string }> {
  const cred = state.adminCredential;
  if (!cred) {
    return { ok: false, error: 'No admin account has been set up on this device yet.' };
  }
  const adminId = adminIdRaw.trim();
  const computed = await hashAdminPassword(password, cred.salt);
  if (adminId.toLowerCase() !== cred.adminId.toLowerCase() || computed !== cred.passwordHash) {
    return { ok: false, error: 'Invalid Admin ID or password.' };
  }
  return { ok: true, adminId: cred.adminId };
}

/* ---------- Client-Side Image Compression for Phone Uploads ---------- */

export function compressImageToDataUrl(
  file: File,
  maxWidth = 1080,
  quality = 0.78
): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
