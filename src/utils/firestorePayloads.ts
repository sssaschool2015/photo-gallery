import type {
  AcademicTerm,
  ActivityStream,
  Album,
  AlbumPhotoItem,
  CharacterValueId,
  ClassWing,
  PendingSubmission,
  Story,
  StoryPhoto,
  StoryReactions,
} from '../types/gallery';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BP_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  OPTIONAL_ID_PATTERN: /^[a-zA-Z0-9_\-]*$/,
  URL_PATTERN: /^(\/src\/assets\/.+|https?:\/\/.+|media:\/\/[a-zA-Z0-9_\-]+)$/,
  ISO_DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  ID_MAX: 128,
  URL_MAX: 1000,
  MEDIA_DATA_URL_MAX: 450000,
  TITLE_MAX: 120,
  CAPTION_MAX: 400,
  EVIDENCE_MAX: 400,
  DESCRIPTION_MAX: 320,
  THEME_MAX: 60,
  THEMES_MAX_COUNT: 40,
  AUTHOR_NAME_MAX: 80,
  AUTHOR_ROLE_MAX: 80,
  AUTHOR_INITIALS_MAX: 4,
  DATE_LABEL_MAX: 40,
  MONTH_MAX: 20,
  YEAR_MAX: 16,
  SUBMITTER_NAME_MAX: 80,
  CONTACT_MAX: 140,
  PHOTO_TITLE_MAX: 100,
  PHOTO_CAPTION_MAX: 260,
  PHOTO_ALT_MAX: 160,
  STORY_PHOTOS_MAX: 12,
  ALBUM_PHOTOS_MAX: 24,
  SUBMISSION_PHOTOS_MAX: 10,
  VALUES_MAX: 3,
  MAX_REACTION: 1000000,
} as const;

export const ALLOWED_TERMS: readonly AcademicTerm[] = [
  'Term 1',
  'Term 2',
  'Examinations',
  'Annual Day',
];

export const ALLOWED_STREAMS: readonly ActivityStream[] = [
  'Academics',
  'Co-Academics',
  'Seva & Values',
];

export const ALLOWED_WINGS: readonly ClassWing[] = [
  'Whole School Community',
  'Primary Wing (Grades 1–3)',
  'Upper Primary (Grades 4–5)',
  'Middle Wing (Grades 6–8)',
  'Senior Wing (Grades 9–10)',
];

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BP_LIMITS.ID_MAX &&
    BP_LIMITS.ID_PATTERN.test(id)
  );
}

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, BP_LIMITS.ID_MAX);
  if (cleaned.length >= 1 && BP_LIMITS.ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function isSafeCloudUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.length >= 1 &&
    trimmed.length <= BP_LIMITS.URL_MAX &&
    BP_LIMITS.URL_PATTERN.test(trimmed)
  );
}

export function isMediaRef(url: string): boolean {
  return typeof url === 'string' && /^media:\/\/[a-zA-Z0-9_\-]+$/.test(url.trim());
}

export function extractMediaId(url: string): string | null {
  if (!isMediaRef(url)) return null;
  return url.trim().slice('media://'.length);
}

export function sanitizeCloudPhotos<
  T extends { id: string; url: string; title?: string; caption: string; alt: string }
>(photos: T[], maxCount: number): Array<{ id: string; url: string; title: string; caption: string; alt: string }> {
  return photos
    .filter((p) => p && typeof p.url === 'string' && isSafeCloudUrl(p.url))
    .slice(0, maxCount)
    .map((p, idx) => ({
      id: sanitizeFirestoreId(p.id || `photo-${Date.now()}-${idx}`, 'photo'),
      url: p.url.trim().slice(0, BP_LIMITS.URL_MAX),
      title: (typeof p.title === 'string' ? p.title.trim() : '').slice(0, BP_LIMITS.PHOTO_TITLE_MAX),
      caption: (typeof p.caption === 'string' ? p.caption.trim() : '').slice(0, BP_LIMITS.PHOTO_CAPTION_MAX),
      alt: (
        typeof p.alt === 'string' && p.alt.trim()
          ? p.alt.trim()
          : (typeof p.title === 'string' && p.title.trim()) || 'School memory photograph'
      ).slice(0, BP_LIMITS.PHOTO_ALT_MAX),
    }));
}

export function sanitizeThemesList(themes: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of themes) {
    const cleaned = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, BP_LIMITS.THEME_MAX);
    if (cleaned.length < 2) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= BP_LIMITS.THEMES_MAX_COUNT) break;
  }
  return result;
}

export function makeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0 && !/^(smt|sri|mr|mrs|ms|dr)\.?$/i.test(p));
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function clampReactionMap(raw?: Partial<StoryReactions>): StoryReactions {
  const clamp = (n: unknown) => {
    const num = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0;
    return Math.min(BP_LIMITS.MAX_REACTION, Math.max(0, num));
  };
  return {
    cherish: clamp(raw?.cherish),
    inspired: clamp(raw?.inspired),
    gratitude: clamp(raw?.gratitude),
    applause: clamp(raw?.applause),
  };
}

export function isValidReactionDelta(nextR: StoryReactions, prevR: StoryReactions): boolean {
  const keys: (keyof StoryReactions)[] = ['cherish', 'inspired', 'gratitude', 'applause'];
  return keys.every((k) => {
    const val = nextR[k];
    const diff = val - prevR[k];
    return Number.isInteger(val) && val >= 0 && val <= BP_LIMITS.MAX_REACTION && diff >= -1 && diff <= 1;
  });
}

export function buildStoryDocument(
  story: Story,
  ownerUid: string,
  timestamps: { createdAt: unknown; updatedAt: unknown }
): Record<string, unknown> {
  const id = sanitizeFirestoreId(story.id, 'story');
  const photos = sanitizeCloudPhotos(story.photos, BP_LIMITS.STORY_PHOTOS_MAX);
  if (photos.length === 0) {
    throw new Error('At least one valid photo URL (https:// or campus photo) is required.');
  }
  const isoDate = BP_LIMITS.ISO_DATE_PATTERN.test(story.isoDate)
    ? story.isoDate
    : new Date().toISOString().slice(0, 10);
  const values: CharacterValueId[] =
    story.values.length > 0 ? story.values.slice(0, BP_LIMITS.VALUES_MAX) : ['Unity & Oneness'];
  const docData: Record<string, unknown> = {
    id,
    ownerUid: sanitizeFirestoreId(ownerUid, 'user'),
    authorName: (story.authorName.trim() || 'School Administration').slice(0, BP_LIMITS.AUTHOR_NAME_MAX),
    authorRole: (story.authorRole.trim() || 'School Host').slice(0, BP_LIMITS.AUTHOR_ROLE_MAX),
    authorInitials: (story.authorInitials.trim() || makeInitials(story.authorName)).slice(
      0,
      BP_LIMITS.AUTHOR_INITIALS_MAX
    ),
    dateLabel: (story.dateLabel.trim() || isoDate).slice(0, BP_LIMITS.DATE_LABEL_MAX),
    isoDate,
    month: (story.month.trim() || 'January').slice(0, BP_LIMITS.MONTH_MAX),
    academicYear: (story.academicYear.trim() || '2025–26').slice(0, BP_LIMITS.YEAR_MAX),
    term: ALLOWED_TERMS.includes(story.term) ? story.term : 'Term 2',
    stream: ALLOWED_STREAMS.includes(story.stream) ? story.stream : 'Co-Academics',
    wing: ALLOWED_WINGS.includes(story.wing) ? story.wing : 'Whole School Community',
    title: story.title.trim().slice(0, BP_LIMITS.TITLE_MAX),
    caption: story.caption.trim().slice(0, BP_LIMITS.CAPTION_MAX),
    evidenceQuote: story.evidenceQuote.trim().slice(0, BP_LIMITS.EVIDENCE_MAX),
    values: values.map((v) => v.slice(0, 30)),
    photos,
    reactions: clampReactionMap(story.reactions),
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  };
  if (story.albumId && BP_LIMITS.OPTIONAL_ID_PATTERN.test(story.albumId)) {
    docData.albumId = story.albumId.slice(0, BP_LIMITS.ID_MAX);
  }
  return docData;
}

export function buildAlbumDocument(
  album: Album,
  ownerUid: string,
  timestamps: { createdAt: unknown; updatedAt: unknown }
): Record<string, unknown> {
  const id = sanitizeFirestoreId(album.id, 'album');
  const photos = sanitizeCloudPhotos(album.photos, BP_LIMITS.ALBUM_PHOTOS_MAX);
  if (photos.length === 0) {
    throw new Error('At least one valid photo URL (https:// or campus photo) is required.');
  }
  const coverUrl = isSafeCloudUrl(album.coverUrl) ? album.coverUrl.trim() : photos[0].url;
  return {
    id,
    ownerUid: sanitizeFirestoreId(ownerUid, 'user'),
    title: album.title.trim().slice(0, BP_LIMITS.TITLE_MAX),
    description: album.description.trim().slice(0, BP_LIMITS.DESCRIPTION_MAX),
    theme: (album.theme.trim() || 'Cultural & Heritage').slice(0, BP_LIMITS.THEME_MAX),
    academicYear: (album.academicYear.trim() || '2025–26').slice(0, BP_LIMITS.YEAR_MAX),
    term: ALLOWED_TERMS.includes(album.term) ? album.term : 'Term 2',
    wing: ALLOWED_WINGS.includes(album.wing) ? album.wing : 'Whole School Community',
    coverUrl: coverUrl.slice(0, BP_LIMITS.URL_MAX),
    photos,
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  };
}

export function buildSubmissionDocument(
  sub: Omit<PendingSubmission, 'status' | 'submittedAt'> & { id: string },
  authorUid: string,
  timestamps: { createdAt: unknown; updatedAt: unknown }
): Record<string, unknown> {
  const id = sanitizeFirestoreId(sub.id, 'sub');
  const photos = sanitizeCloudPhotos(sub.photos, BP_LIMITS.SUBMISSION_PHOTOS_MAX);
  if (photos.length === 0) {
    throw new Error('At least one valid photo URL is required.');
  }
  const isoDate = BP_LIMITS.ISO_DATE_PATTERN.test(sub.isoDate)
    ? sub.isoDate
    : new Date().toISOString().slice(0, 10);
  const docData: Record<string, unknown> = {
    id,
    authorUid: sanitizeFirestoreId(authorUid, 'user'),
    kind: sub.kind === 'album' ? 'album' : 'story',
    submitterName: sub.submitterName.trim().slice(0, BP_LIMITS.SUBMITTER_NAME_MAX),
    contact: sub.contact.trim().slice(0, BP_LIMITS.CONTACT_MAX),
    title: sub.title.trim().slice(0, BP_LIMITS.TITLE_MAX),
    caption: sub.caption.trim().slice(0, BP_LIMITS.CAPTION_MAX),
    evidenceQuote: sub.evidenceQuote.trim().slice(0, BP_LIMITS.EVIDENCE_MAX),
    isoDate,
    academicYear: (sub.academicYear.trim() || '2025–26').slice(0, BP_LIMITS.YEAR_MAX),
    term: ALLOWED_TERMS.includes(sub.term) ? sub.term : 'Term 2',
    month: (sub.month.trim() || 'January').slice(0, BP_LIMITS.MONTH_MAX),
    stream: ALLOWED_STREAMS.includes(sub.stream) ? sub.stream : 'Co-Academics',
    wing: ALLOWED_WINGS.includes(sub.wing) ? sub.wing : 'Whole School Community',
    values: sub.values.slice(0, BP_LIMITS.VALUES_MAX).map((v) => v.slice(0, 30)),
    photos,
    submittedAt: new Date().toISOString().slice(0, 40),
    status: 'pending',
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  };
  if (sub.kind === 'album' && sub.targetAlbumId && BP_LIMITS.OPTIONAL_ID_PATTERN.test(sub.targetAlbumId)) {
    docData.targetAlbumId = sub.targetAlbumId.slice(0, BP_LIMITS.ID_MAX);
  }
  return docData;
}

export function reorderItems<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

export type CloudPhotoItem = StoryPhoto | AlbumPhotoItem;
