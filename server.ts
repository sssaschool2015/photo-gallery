import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_THEMES,
  INITIAL_ALBUMS,
  INITIAL_MILESTONES,
  INITIAL_STORIES,
  SCHOOL_INFO,
} from './src/data/schoolData';
import {
  convertSubmissionToStory,
  formatReadableDate,
  normalizeThemeName,
  toggleStoryReaction,
  validateSubmissionDraft,
} from './src/utils/galleryLogic';
import type {
  AcademicTerm,
  ActivityStream,
  Album,
  CharacterValueId,
  ClassWing,
  Milestone,
  PendingSubmission,
  ReactionKey,
  Story,
  StoryPhoto,
  SubmissionKind,
} from './src/types/gallery';

dotenv.config();

interface AdminCredentialRecord {
  adminId: string;
  salt: string;
  hash: string;
}

interface PersistedDatabase {
  stories: Story[];
  albums: Album[];
  milestones: Milestone[];
  themes: string[];
  schoolCoverUrl: string;
  submissions: PendingSubmission[];
  adminCredential: AdminCredentialRecord | null;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'gallery.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const activeTokens = new Map<string, { adminId: string; expiresAt: number }>();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function isSafePhotoUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  if (url.startsWith('/src/assets/images/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(url)) {
    return url.length <= 4_500_000;
  }
  return false;
}

function backfillDb(parsed: Partial<PersistedDatabase>): PersistedDatabase {
  const stories: Story[] = (Array.isArray(parsed.stories) ? parsed.stories : INITIAL_STORIES).map(
    (s) => ({
      ...s,
      academicYear: s.academicYear || formatReadableDate(s.isoDate).academicYear,
    })
  );
  const albums: Album[] = (Array.isArray(parsed.albums) ? parsed.albums : INITIAL_ALBUMS).map(
    (a) => ({
      ...a,
      theme: a.theme || 'Cultural & Heritage',
      academicYear: a.academicYear || '2025–26',
    })
  );
  const milestones: Milestone[] = (
    Array.isArray(parsed.milestones) ? parsed.milestones : INITIAL_MILESTONES
  ).map((m) => ({
    ...m,
    academicYear: m.academicYear || '2025–26',
  }));
  const themes =
    Array.isArray(parsed.themes) && parsed.themes.length > 0
      ? parsed.themes.map((t) => normalizeThemeName(String(t))).filter(Boolean)
      : [...DEFAULT_THEMES];
  const schoolCoverUrl =
    typeof parsed.schoolCoverUrl === 'string' && isSafePhotoUrl(parsed.schoolCoverUrl)
      ? parsed.schoolCoverUrl
      : SCHOOL_INFO.campusImage;

  return {
    stories,
    albums,
    milestones,
    themes,
    schoolCoverUrl,
    submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    adminCredential: parsed.adminCredential ?? null,
  };
}

function readDb(): PersistedDatabase {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    const initial: PersistedDatabase = {
      stories: INITIAL_STORIES,
      albums: INITIAL_ALBUMS,
      milestones: INITIAL_MILESTONES,
      themes: [...DEFAULT_THEMES],
      schoolCoverUrl: SCHOOL_INFO.campusImage,
      submissions: [],
      adminCredential: null,
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    return backfillDb(parsed);
  } catch {
    return {
      stories: INITIAL_STORIES,
      albums: INITIAL_ALBUMS,
      milestones: INITIAL_MILESTONES,
      themes: [...DEFAULT_THEMES],
      schoolCoverUrl: SCHOOL_INFO.campusImage,
      submissions: [],
      adminCredential: null,
    };
  }
}

function writeDb(db: PersistedDatabase) {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function issueToken(adminId: string): string {
  const payload = `${adminId}:${Date.now()}:${crypto.randomBytes(16).toString('hex')}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  const token = `${Buffer.from(payload).toString('base64url')}.${sig}`;
  activeTokens.set(token, {
    adminId,
    expiresAt: Date.now() + 12 * 60 * 60 * 1000,
  });
  return token;
}

function sanitizePhotos(rawPhotos: unknown): StoryPhoto[] {
  if (!Array.isArray(rawPhotos)) return [];
  return rawPhotos
    .slice(0, 12)
    .map((item, idx): StoryPhoto | null => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const url = typeof obj.url === 'string' ? obj.url : '';
      if (!isSafePhotoUrl(url)) return null;
      const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 100) : '';
      const caption = typeof obj.caption === 'string' ? obj.caption.trim().slice(0, 220) : '';
      const alt =
        typeof obj.alt === 'string' && obj.alt.trim()
          ? obj.alt.trim().slice(0, 140)
          : title || caption || `School gallery photograph ${idx + 1}`;
      return {
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.slice(0, 60)
            : `photo-${crypto.randomUUID()}`,
        url,
        ...(title ? { title } : {}),
        caption,
        alt,
      };
    })
    .filter((p): p is StoryPhoto => p !== null);
}

function getAuthSession(req: express.Request): { adminId: string } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const record = activeTokens.get(token);
  if (!record) return null;
  if (record.expiresAt < Date.now()) {
    activeTokens.delete(token);
    return null;
  }
  return { adminId: record.adminId };
}

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_ID?.trim() && process.env.ADMIN_PASSWORD?.trim());
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/gallery', (_req, res) => {
    const db = readDb();
    const pendingCount = db.submissions.filter((s) => s.status === 'pending').length;
    res.json({
      stories: db.stories,
      albums: db.albums,
      milestones: db.milestones,
      themes: db.themes,
      schoolCoverUrl: db.schoolCoverUrl,
      pendingCount,
    });
  });

  app.post('/api/stories/:id/react', (req, res) => {
    const { id } = req.params;
    const { reaction, active } = req.body as { reaction?: ReactionKey; active?: boolean };
    const allowed: ReactionKey[] = ['cherish', 'inspired', 'gratitude', 'applause'];
    if (!reaction || !allowed.includes(reaction)) {
      res.status(400).json({ error: 'Invalid reaction type.' });
      return;
    }
    const db = readDb();
    const idx = db.stories.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    const updated = toggleStoryReaction(db.stories[idx], reaction, Boolean(active));
    db.stories[idx] = updated;
    writeDb(db);
    res.json({ story: updated });
  });

  app.post('/api/submissions', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const kind: SubmissionKind = body.kind === 'album' ? 'album' : 'story';
    const submitterName = typeof body.submitterName === 'string' ? body.submitterName.trim() : '';
    const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const caption = typeof body.caption === 'string' ? body.caption.trim() : '';
    const evidenceQuote = typeof body.evidenceQuote === 'string' ? body.evidenceQuote.trim() : '';
    const isoDate =
      typeof body.isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.isoDate)
        ? body.isoDate
        : new Date().toISOString().slice(0, 10);
    const term = (typeof body.term === 'string' ? body.term : 'Term 2') as AcademicTerm;
    const stream = (typeof body.stream === 'string' ? body.stream : 'Co-Academics') as ActivityStream;
    const wing = (typeof body.wing === 'string'
      ? body.wing
      : 'Whole School Community') as ClassWing;
    const targetAlbumId =
      typeof body.targetAlbumId === 'string' ? body.targetAlbumId.trim() : undefined;
    const values = Array.isArray(body.values)
      ? body.values.filter((v): v is CharacterValueId => typeof v === 'string').slice(0, 3)
      : [];
    const photos = sanitizePhotos(body.photos);

    const validation = validateSubmissionDraft({
      kind,
      submitterName,
      contact,
      title,
      caption,
      evidenceQuote,
      values,
      photos,
      targetAlbumId,
    });

    if (!validation.valid) {
      res.status(400).json({ error: 'Please fix the highlighted fields.', errors: validation.errors });
      return;
    }

    const db = readDb();
    if (kind === 'album' && !db.albums.some((a) => a.id === targetAlbumId)) {
      res.status(400).json({ error: 'Selected album does not exist.' });
      return;
    }

    const parsedDate = formatReadableDate(isoDate);
    const academicYear =
      typeof body.academicYear === 'string' && body.academicYear.trim()
        ? body.academicYear.trim().slice(0, 20)
        : parsedDate.academicYear;

    const submission: PendingSubmission = {
      id: crypto.randomUUID().slice(0, 10),
      kind,
      submitterName,
      contact,
      title: kind === 'album' ? title || 'Album Photo Addition' : title,
      caption,
      evidenceQuote,
      isoDate,
      academicYear,
      term,
      month:
        typeof body.month === 'string' && body.month.trim()
          ? body.month.trim()
          : parsedDate.month,
      stream,
      wing,
      values,
      targetAlbumId,
      photos,
      submittedAt: new Date().toISOString(),
      status: 'pending',
    };

    db.submissions.unshift(submission);
    writeDb(db);
    res.status(201).json({
      submission,
      pendingCount: db.submissions.filter((s) => s.status === 'pending').length,
    });
  });

  app.get('/api/admin/status', (req, res) => {
    const db = readDb();
    const session = getAuthSession(req);
    const envConfigured = isEnvAdminConfigured();
    const needsSetup = !envConfigured && !db.adminCredential;
    res.json({
      authenticated: Boolean(session),
      adminId: session?.adminId ?? null,
      needsSetup,
      envConfigured,
      pendingCount: db.submissions.filter((s) => s.status === 'pending').length,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const db = readDb();
    if (isEnvAdminConfigured() || db.adminCredential) {
      res.status(409).json({ error: 'Admin access has already been configured.' });
      return;
    }
    const { adminId, password } = req.body as { adminId?: string; password?: string };
    const cleanId = typeof adminId === 'string' ? adminId.trim() : '';
    const cleanPw = typeof password === 'string' ? password : '';
    if (cleanId.length < 3) {
      res.status(400).json({ error: 'Admin ID must be at least 3 characters.' });
      return;
    }
    if (cleanPw.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(cleanPw, salt);
    db.adminCredential = { adminId: cleanId, salt, hash };
    writeDb(db);
    const token = issueToken(cleanId);
    res.status(201).json({ token, adminId: cleanId });
  });

  app.post('/api/admin/login', (req, res) => {
    const { adminId, password } = req.body as { adminId?: string; password?: string };
    const cleanId = typeof adminId === 'string' ? adminId.trim() : '';
    const cleanPw = typeof password === 'string' ? password : '';
    const db = readDb();

    if (isEnvAdminConfigured()) {
      const envId = process.env.ADMIN_ID!.trim();
      const envPw = process.env.ADMIN_PASSWORD!;
      if (cleanId === envId && cleanPw === envPw) {
        const token = issueToken(cleanId);
        res.json({ token, adminId: cleanId });
        return;
      }
      res.status(401).json({ error: 'Invalid Admin ID or password.' });
      return;
    }

    if (!db.adminCredential) {
      res.status(409).json({ error: 'Admin account needs first-run setup.' });
      return;
    }

    if (
      cleanId === db.adminCredential.adminId &&
      verifyPassword(cleanPw, db.adminCredential.salt, db.adminCredential.hash)
    ) {
      const token = issueToken(cleanId);
      res.json({ token, adminId: cleanId });
      return;
    }

    res.status(401).json({ error: 'Invalid Admin ID or password.' });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeTokens.delete(authHeader.slice('Bearer '.length).trim());
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/submissions', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const db = readDb();
    res.json({ submissions: db.submissions });
  });

  app.post('/api/admin/submissions/:id/approve', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { id } = req.params;
    const db = readDb();
    const subIdx = db.submissions.findIndex((s) => s.id === id);
    if (subIdx === -1) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    const submission = db.submissions[subIdx];
    if (submission.status !== 'pending') {
      res.status(400).json({ error: 'Submission already processed.' });
      return;
    }
    submission.status = 'approved';

    if (submission.kind === 'story') {
      const newStory = convertSubmissionToStory(submission);
      db.stories.unshift(newStory);
    } else if (submission.kind === 'album' && submission.targetAlbumId) {
      const albIdx = db.albums.findIndex((a) => a.id === submission.targetAlbumId);
      if (albIdx !== -1) {
        const addedPhotos = submission.photos.map((p) => ({
          id: p.id,
          url: p.url,
          ...(p.title ? { title: p.title } : {}),
          caption: p.caption || submission.caption || `Contributed by ${submission.submitterName}`,
          alt: p.alt,
        }));
        db.albums[albIdx] = {
          ...db.albums[albIdx],
          photos: [...addedPhotos, ...db.albums[albIdx].photos],
        };
      }
    }

    writeDb(db);
    res.json({
      stories: db.stories,
      albums: db.albums,
      submissions: db.submissions,
      pendingCount: db.submissions.filter((s) => s.status === 'pending').length,
    });
  });

  app.post('/api/admin/submissions/:id/reject', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { id } = req.params;
    const db = readDb();
    const sub = db.submissions.find((s) => s.id === id);
    if (!sub) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    sub.status = 'rejected';
    writeDb(db);
    res.json({
      submissions: db.submissions,
      pendingCount: db.submissions.filter((s) => s.status === 'pending').length,
    });
  });

  app.put('/api/admin/school-cover', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { coverUrl } = req.body as { coverUrl?: string };
    if (typeof coverUrl !== 'string' || !isSafePhotoUrl(coverUrl)) {
      res.status(400).json({ error: 'Please select or upload a valid cover photograph.' });
      return;
    }
    const db = readDb();
    db.schoolCoverUrl = coverUrl;
    writeDb(db);
    res.json({ schoolCoverUrl: db.schoolCoverUrl });
  });

  app.post('/api/admin/themes', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { theme } = req.body as { theme?: string };
    const normalized = typeof theme === 'string' ? normalizeThemeName(theme) : '';
    if (normalized.length < 2) {
      res.status(400).json({ error: 'Theme name must be at least 2 characters.' });
      return;
    }
    const db = readDb();
    const exists = db.themes.some((t) => t.toLowerCase() === normalized.toLowerCase());
    if (!exists) {
      db.themes.push(normalized);
      writeDb(db);
    }
    res.status(exists ? 200 : 201).json({ themes: db.themes, theme: normalized });
  });

  app.patch('/api/admin/albums/:id', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { id } = req.params;
    const body = req.body as Record<string, unknown>;
    const db = readDb();
    const idx = db.albums.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Album not found.' });
      return;
    }

    const current = db.albums[idx];
    const nextTitle =
      typeof body.title === 'string' ? body.title.trim().slice(0, 100) : current.title;
    if (!nextTitle) {
      res.status(400).json({ error: 'Album title cannot be empty.' });
      return;
    }
    const nextDescription =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 280)
        : current.description;
    const nextThemeRaw =
      typeof body.theme === 'string' ? normalizeThemeName(body.theme) : current.theme;
    const nextTheme = nextThemeRaw || current.theme;

    if (
      nextTheme &&
      !db.themes.some((t) => t.toLowerCase() === nextTheme.toLowerCase())
    ) {
      db.themes.push(nextTheme);
    }

    const nextYear =
      typeof body.academicYear === 'string' && body.academicYear.trim()
        ? body.academicYear.trim().slice(0, 20)
        : current.academicYear;
    const nextTerm =
      typeof body.term === 'string' && body.term.trim()
        ? (body.term.trim() as AcademicTerm)
        : current.term;
    const nextWing =
      typeof body.wing === 'string' && body.wing.trim()
        ? (body.wing.trim() as ClassWing)
        : current.wing;
    const nextCoverUrl =
      typeof body.coverUrl === 'string' && isSafePhotoUrl(body.coverUrl)
        ? body.coverUrl
        : current.coverUrl;
    const nextPhotos = Array.isArray(body.photos)
      ? sanitizePhotos(body.photos)
      : current.photos;

    const updatedAlbum: Album = {
      ...current,
      title: nextTitle,
      description: nextDescription,
      theme: nextTheme,
      academicYear: nextYear,
      term: nextTerm,
      wing: nextWing,
      coverUrl: nextCoverUrl,
      photos: nextPhotos.length > 0 ? nextPhotos : current.photos,
    };

    db.albums[idx] = updatedAlbum;
    writeDb(db);
    res.json({
      album: updatedAlbum,
      albums: db.albums,
      themes: db.themes,
    });
  });

  app.patch('/api/admin/stories/:id', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { id } = req.params;
    const body = req.body as Record<string, unknown>;
    const db = readDb();
    const idx = db.stories.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }

    const current = db.stories[idx];
    const nextTitle =
      typeof body.title === 'string' ? body.title.trim().slice(0, 100) : current.title;
    if (!nextTitle) {
      res.status(400).json({ error: 'Story title cannot be empty.' });
      return;
    }
    const nextCaption =
      typeof body.caption === 'string' ? body.caption.trim().slice(0, 320) : current.caption;
    const nextEvidence =
      typeof body.evidenceQuote === 'string'
        ? body.evidenceQuote.trim().slice(0, 320)
        : current.evidenceQuote;
    const nextYear =
      typeof body.academicYear === 'string' && body.academicYear.trim()
        ? body.academicYear.trim().slice(0, 20)
        : current.academicYear;
    const nextTerm =
      typeof body.term === 'string' && body.term.trim()
        ? (body.term.trim() as AcademicTerm)
        : current.term;
    const nextStream =
      typeof body.stream === 'string' && body.stream.trim()
        ? (body.stream.trim() as ActivityStream)
        : current.stream;
    const nextWing =
      typeof body.wing === 'string' && body.wing.trim()
        ? (body.wing.trim() as ClassWing)
        : current.wing;
    const nextValues =
      Array.isArray(body.values) && body.values.length > 0
        ? body.values.filter((v): v is CharacterValueId => typeof v === 'string').slice(0, 3)
        : current.values;
    const nextPhotos = Array.isArray(body.photos)
      ? sanitizePhotos(body.photos)
      : current.photos;

    const updatedStory: Story = {
      ...current,
      title: nextTitle,
      caption: nextCaption,
      evidenceQuote: nextEvidence,
      academicYear: nextYear,
      term: nextTerm,
      stream: nextStream,
      wing: nextWing,
      values: nextValues.length > 0 ? nextValues : current.values,
      photos: nextPhotos.length > 0 ? nextPhotos : current.photos,
    };

    db.stories[idx] = updatedStory;
    writeDb(db);
    res.json({
      story: updatedStory,
      stories: db.stories,
    });
  });

  app.delete('/api/admin/stories/:id', (req, res) => {
    const session = getAuthSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const { id } = req.params;
    const db = readDb();
    const nextStories = db.stories.filter((s) => s.id !== id);
    if (nextStories.length === db.stories.length) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    db.stories = nextStories;
    writeDb(db);
    res.json({ stories: db.stories });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Sai Anandam School Photo server listening on http://localhost:${port}`);
  });
}

startServer();
