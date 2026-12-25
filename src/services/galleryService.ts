import {
  GoogleAuthProvider,
  type User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_THEMES,
  INITIAL_ALBUMS,
  INITIAL_STORIES,
  SCHOOL_INFO,
} from '../data/schoolData';
import {
  HOST_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  testConnection,
} from '../firebase';
import {
  mapAuthErrorMessage,
  resolveLoginEmail,
  validateSignInCredentials,
  validateSignUpCredentials,
} from '../utils/authHelpers';
import type {
  Album,
  AlbumPhotoItem,
  PendingSubmission,
  ReactionKey,
  Story,
  StoryPhoto,
} from '../types/gallery';
import {
  BP_LIMITS,
  buildAlbumDocument,
  buildStoryDocument,
  buildSubmissionDocument,
  clampReactionMap,
  extractMediaId,
  isMediaRef,
  isSafeCloudUrl,
  sanitizeCloudPhotos,
  sanitizeFirestoreId,
  sanitizeThemesList,
} from '../utils/firestorePayloads';
import { convertSubmissionToStory } from '../utils/galleryLogic';

export interface CloudSettings {
  schoolCoverUrl: string;
  themes: string[];
  seeded: boolean;
}

export interface CreateSubmissionDraft {
  kind: 'story' | 'album';
  submitterName: string;
  contact: string;
  title: string;
  caption: string;
  evidenceQuote: string;
  isoDate: string;
  academicYear: string;
  term: Story['term'];
  month: string;
  stream: Story['stream'];
  wing: Story['wing'];
  values: Story['values'];
  targetAlbumId?: string;
  photos: StoryPhoto[];
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  testConnection();
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<
  { ok: true; user: User } | { ok: false; error: string }
> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    return { ok: true, user: result.user };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    return {
      ok: false,
      error: mapAuthErrorMessage(
        code,
        err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
      ),
    };
  }
}

export async function signInWithIdAndPassword(
  rawId: string,
  password: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const checked = validateSignInCredentials(rawId, password, HOST_EMAIL);
  if (!checked.ok) {
    return checked;
  }
  try {
    const result = await signInWithEmailAndPassword(auth, checked.email, password);
    return { ok: true, user: result.user };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    return {
      ok: false,
      error: mapAuthErrorMessage(
        code,
        err instanceof Error ? err.message : 'Unable to sign in right now.'
      ),
    };
  }
}

export async function registerWithEmailAndPassword(
  rawEmail: string,
  password: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const checked = validateSignUpCredentials(rawEmail, password);
  if (!checked.ok) {
    return checked;
  }
  try {
    const result = await createUserWithEmailAndPassword(auth, checked.email, password);
    try {
      await sendEmailVerification(result.user);
    } catch {
      // Allow account creation to succeed even if verification email is rate-limited
    }
    return { ok: true, user: result.user };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    return {
      ok: false,
      error: mapAuthErrorMessage(
        code,
        err instanceof Error ? err.message : 'Unable to create account right now.'
      ),
    };
  }
}

export async function resendVerificationEmail(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, error: 'Please sign in first.' };
  }
  try {
    await sendEmailVerification(user);
    return { ok: true };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    return {
      ok: false,
      error: mapAuthErrorMessage(code, 'Could not send verification email right now.'),
    };
  }
}

export async function refreshAuthUser(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await user.reload();
  await user.getIdToken(true);
  return auth.currentUser;
}

export async function sendPasswordResetForId(
  rawId: string
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const email = resolveLoginEmail(rawId, HOST_EMAIL);
  if (!email) {
    return { ok: false, error: 'Enter "sai anandam" or a valid email address first.' };
  }
  try {
    await sendPasswordResetEmail(auth, email);
    return { ok: true, email };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    return {
      ok: false,
      error: mapAuthErrorMessage(code, 'Could not send password reset email right now.'),
    };
  }
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function checkIsHostAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email && user.email.toLowerCase() === HOST_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/* ---------- Cloud Media Upload & Cache (Dedicated Firestore /media Collection) ---------- */

const mediaCache = new Map<string, string>();
const mediaInFlight = new Map<string, Promise<string | null>>();

export function getCachedMediaUrl(url: string): string | null {
  const id = extractMediaId(url);
  if (!id) return url;
  return mediaCache.get(id) ?? null;
}

export function cacheMediaDataUrl(id: string, dataUrl: string): void {
  if (id && dataUrl) {
    mediaCache.set(id, dataUrl);
  }
}

export async function resolveMediaUrl(url: string): Promise<string | null> {
  const id = extractMediaId(url);
  if (!id) return url;
  const cached = mediaCache.get(id);
  if (cached) return cached;
  const pending = mediaInFlight.get(id);
  if (pending) return pending;

  const task = (async () => {
    try {
      const snap = await getDoc(doc(db, 'media', id));
      if (!snap.exists()) return null;
      const dataUrl = snap.data().dataUrl;
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        mediaCache.set(id, dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      mediaInFlight.delete(id);
    }
  })();

  mediaInFlight.set(id, task);
  return task;
}

function loadImageElementFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format. Please choose a JPG, PNG, or WebP photo.'));
      img.onload = () => resolve(img);
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

async function compressFileToJpegDataUrl(file: File): Promise<string> {
  const img = await loadImageElementFromFile(file);
  const attempts = [
    { maxWidth: 960, quality: 0.78 },
    { maxWidth: 960, quality: 0.64 },
    { maxWidth: 760, quality: 0.58 },
    { maxWidth: 600, quality: 0.50 },
    { maxWidth: 480, quality: 0.44 },
  ];
  const safeMaxChars = BP_LIMITS.MEDIA_DATA_URL_MAX - 10000;

  let best = '';
  for (const step of attempts) {
    const scale = img.width > step.maxWidth ? step.maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image compression is not available in this browser.');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', step.quality);
    best = dataUrl;
    if (dataUrl.length <= safeMaxChars) {
      return dataUrl;
    }
  }
  if (best.length > BP_LIMITS.MEDIA_DATA_URL_MAX) {
    throw new Error('This photo is too detailed to upload. Please try a smaller or cropped image.');
  }
  return best;
}

export async function uploadGalleryImage(
  file: File,
  folder: 'stories' | 'albums' | 'covers' | 'submissions'
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, error: 'Please sign in with Google before uploading photos.' };
  }
  if (!user.emailVerified) {
    return { ok: false, error: 'Please verify your email address before uploading photos.' };
  }
  const hasImageMime = file.type.startsWith('image/');
  const hasImageExt = /\.(jpe?g|png|webp|gif|bmp|heic|avif)$/i.test(file.name);
  if (!hasImageMime && !hasImageExt) {
    return { ok: false, error: 'Please choose a JPG, PNG, or WebP image file.' };
  }
  if (file.size > 20 * 1024 * 1024) {
    return { ok: false, error: 'Please choose an image smaller than 20 MB.' };
  }
  try {
    const dataUrl = await compressFileToJpegDataUrl(file);
    const id = sanitizeFirestoreId(
      `img-${folder}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      'img'
    );
    const visibility = folder === 'submissions' ? 'pending' : 'public';
    await setDoc(doc(db, 'media', id), {
      id,
      ownerUid: sanitizeFirestoreId(user.uid, 'user'),
      dataUrl,
      contentType: 'image/jpeg',
      visibility,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    cacheMediaDataUrl(id, dataUrl);
    return { ok: true, url: `media://${id}` };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : '';
    if (rawMsg.includes('permission') || rawMsg.includes('PERMISSION_DENIED')) {
      return {
        ok: false,
        error: 'Upload was blocked by permissions. Make sure you are signed in with the right Google account.',
      };
    }
    return {
      ok: false,
      error: rawMsg || 'Image upload failed. Please try another photo or paste an https:// URL.',
    };
  }
}

/* ---------- Public Real-Time Subscriptions (Zero PII, Bounded) ---------- */

export function subscribePublicSettings(
  onUpdate: (settings: CloudSettings | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'meta/settings';
  return onSnapshot(
    doc(db, 'meta', 'settings'),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const data = snap.data();
      onUpdate({
        schoolCoverUrl:
          typeof data.schoolCoverUrl === 'string' && isSafeCloudUrl(data.schoolCoverUrl)
            ? data.schoolCoverUrl
            : SCHOOL_INFO.campusImage,
        themes:
          Array.isArray(data.themes) && data.themes.length > 0
            ? sanitizeThemesList(data.themes as string[])
            : [...DEFAULT_THEMES],
        seeded: Boolean(data.seeded),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export function subscribePublicStories(
  onUpdate: (stories: Story[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'stories';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Story[] = snapshot.docs.map((d) => {
        const data = d.data() as Story;
        return {
          ...data,
          id: d.id,
          academicYear: data.academicYear || '2025–26',
          photos: Array.isArray(data.photos) ? data.photos : [],
          values: Array.isArray(data.values) ? data.values : [],
          reactions: clampReactionMap(data.reactions),
        };
      });
      list.sort((a, b) => (b.isoDate || '').localeCompare(a.isoDate || ''));
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export function subscribePublicAlbums(
  onUpdate: (albums: Album[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'albums';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Album[] = snapshot.docs.map((d) => {
        const data = d.data() as Album;
        return {
          ...data,
          id: d.id,
          theme: data.theme || DEFAULT_THEMES[0],
          academicYear: data.academicYear || '2025–26',
          coverUrl: isSafeCloudUrl(data.coverUrl) ? data.coverUrl : SCHOOL_INFO.campusImage,
          photos: Array.isArray(data.photos) ? data.photos : [],
        };
      });
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

/* ---------- Admin-Only Submissions Listener ---------- */

export function subscribeAdminSubmissions(
  onUpdate: (submissions: PendingSubmission[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'submissions';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: PendingSubmission[] = snapshot.docs.map((d) => {
        const data = d.data() as PendingSubmission;
        return { ...data, id: d.id };
      });
      list.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

/* ---------- Host One-Click Starter Seed ---------- */

export async function seedStarterGalleryToCloud(uid: string): Promise<void> {
  const path = 'meta/settings';
  try {
    const batch = writeBatch(db);
    for (const story of INITIAL_STORIES) {
      const id = sanitizeFirestoreId(story.id, 'story');
      const payload = buildStoryDocument(story, uid, {
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'stories', id), payload);
    }
    for (const album of INITIAL_ALBUMS) {
      const id = sanitizeFirestoreId(album.id, 'album');
      const payload = buildAlbumDocument(album, uid, {
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'albums', id), payload);
    }
    batch.set(doc(db, 'meta', 'settings'), {
      schoolCoverUrl: SCHOOL_INFO.campusImage,
      themes: sanitizeThemesList(DEFAULT_THEMES),
      seeded: true,
      updatedBy: sanitizeFirestoreId(uid, 'host'),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ---------- Settings Mutations (Host/Admin) ---------- */

export async function saveSettingsToCloud(
  settings: CloudSettings,
  uid: string
): Promise<void> {
  const path = 'meta/settings';
  try {
    await setDoc(doc(db, 'meta', 'settings'), {
      schoolCoverUrl: isSafeCloudUrl(settings.schoolCoverUrl)
        ? settings.schoolCoverUrl.trim()
        : SCHOOL_INFO.campusImage,
      themes: sanitizeThemesList(
        settings.themes.length > 0 ? settings.themes : DEFAULT_THEMES
      ),
      seeded: true,
      updatedBy: sanitizeFirestoreId(uid, 'host'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ---------- Stories CRUD (Host/Admin) ---------- */

export async function createStoryInCloud(story: Story, uid: string): Promise<void> {
  const id = sanitizeFirestoreId(story.id, 'story');
  const path = `stories/${id}`;
  try {
    const payload = buildStoryDocument({ ...story, id }, uid, {
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'stories', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStoryInCloud(
  story: Story,
  existingOwnerUid?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as host to edit stories.');
  const id = sanitizeFirestoreId(story.id, 'story');
  const path = `stories/${id}`;
  try {
    const refDoc = doc(db, 'stories', id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await createStoryInCloud(story, uid);
      return;
    }
    const current = snap.data();
    const ownerUid = existingOwnerUid || current.ownerUid || uid;
    const payload = buildStoryDocument({ ...story, id }, ownerUid, {
      createdAt: current.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (current.albumId && !story.albumId) {
      payload.albumId = '';
    }
    await updateDoc(refDoc, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStoryInCloud(storyId: string): Promise<void> {
  const id = sanitizeFirestoreId(storyId, 'story');
  const path = `stories/${id}`;
  try {
    await deleteDoc(doc(db, 'stories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateStoryReactionInCloud(
  story: Story,
  reaction: ReactionKey,
  currentlyActive: boolean
): Promise<void> {
  if (!auth.currentUser?.emailVerified) return;
  const id = sanitizeFirestoreId(story.id, 'story');
  const path = `stories/${id}`;
  const current = clampReactionMap(story.reactions);
  const nextVal = Math.max(
    0,
    Math.min(BP_LIMITS.MAX_REACTION, current[reaction] + (currentlyActive ? -1 : 1))
  );
  const nextReactions = { ...current, [reaction]: nextVal };
  try {
    await updateDoc(doc(db, 'stories', id), {
      reactions: nextReactions,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/* ---------- Albums CRUD (Host/Admin) ---------- */

export async function createAlbumInCloud(album: Album, uid: string): Promise<void> {
  const id = sanitizeFirestoreId(album.id, 'album');
  const path = `albums/${id}`;
  try {
    const payload = buildAlbumDocument({ ...album, id }, uid, {
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'albums', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAlbumInCloud(album: Album): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as host to edit albums.');
  const id = sanitizeFirestoreId(album.id, 'album');
  const path = `albums/${id}`;
  try {
    const refDoc = doc(db, 'albums', id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await createAlbumInCloud(album, uid);
      return;
    }
    const current = snap.data();
    const payload = buildAlbumDocument({ ...album, id }, current.ownerUid || uid, {
      createdAt: current.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(refDoc, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAlbumInCloud(albumId: string): Promise<void> {
  const id = sanitizeFirestoreId(albumId, 'album');
  const path = `albums/${id}`;
  try {
    await deleteDoc(doc(db, 'albums', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------- Submissions Queue ---------- */

export async function createSubmissionInCloud(
  draft: CreateSubmissionDraft,
  uid: string
): Promise<void> {
  const id = sanitizeFirestoreId(`sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'sub');
  const path = `submissions/${id}`;
  try {
    const payload = buildSubmissionDocument({ ...draft, id }, uid, {
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'submissions', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approveSubmissionInCloud(
  sub: PendingSubmission,
  albums: Album[],
  hostUid: string
): Promise<void> {
  const subPath = `submissions/${sub.id}`;
  try {
    const batch = writeBatch(db);
    if (sub.kind === 'story') {
      const newStory = convertSubmissionToStory(sub);
      const storyId = sanitizeFirestoreId(newStory.id, 'story');
      const payload = buildStoryDocument({ ...newStory, id: storyId }, hostUid, {
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'stories', storyId), payload);
    } else if (sub.targetAlbumId) {
      const album = albums.find((a) => a.id === sub.targetAlbumId);
      if (album) {
        const addedPhotos: AlbumPhotoItem[] = sanitizeCloudPhotos(
          sub.photos.map((p, idx) => ({
            id: sanitizeFirestoreId(`${album.id}-sub-${sub.id}-${idx}`, 'photo'),
            url: p.url,
            title: p.title || `${sub.submitterName} Contribution`,
            caption: p.caption || sub.caption,
            alt: p.alt || album.title,
          })),
          BP_LIMITS.ALBUM_PHOTOS_MAX
        );
        const mergedPhotos = [...addedPhotos, ...album.photos].slice(0, BP_LIMITS.ALBUM_PHOTOS_MAX);
        const refAlbum = doc(db, 'albums', album.id);
        const snapAlbum = await getDoc(refAlbum);
        const ownerUid = snapAlbum.exists() ? snapAlbum.data().ownerUid || hostUid : hostUid;
        const createdAt = snapAlbum.exists()
          ? snapAlbum.data().createdAt || serverTimestamp()
          : serverTimestamp();
        const payload = buildAlbumDocument({ ...album, photos: mergedPhotos }, ownerUid, {
          createdAt,
          updatedAt: serverTimestamp(),
        });
        batch.set(refAlbum, payload);
      }
    }
    batch.update(doc(db, 'submissions', sub.id), {
      status: 'approved',
      updatedAt: serverTimestamp(),
    });
    // Promote any uploaded pending media assets to public visibility atomically on approval
    for (const p of sub.photos) {
      if (isMediaRef(p.url)) {
        const mediaId = extractMediaId(p.url);
        if (mediaId) {
          const mediaRef = doc(db, 'media', mediaId);
          const mediaSnap = await getDoc(mediaRef);
          if (mediaSnap.exists() && mediaSnap.data().visibility === 'pending') {
            batch.update(mediaRef, {
              visibility: 'public',
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, subPath);
  }
}

export async function rejectSubmissionInCloud(subId: string): Promise<void> {
  const id = sanitizeFirestoreId(subId, 'sub');
  const path = `submissions/${id}`;
  try {
    await updateDoc(doc(db, 'submissions', id), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
