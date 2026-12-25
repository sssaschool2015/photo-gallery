import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BP_LIMITS,
  buildAlbumDocument,
  buildStoryDocument,
  buildSubmissionDocument,
  isSafeCloudUrl,
  isValidFirestoreId,
  isValidReactionDelta,
  reorderItems,
  sanitizeCloudPhotos,
  sanitizeThemesList,
} from './src/utils/firestorePayloads';
import { INITIAL_ALBUMS, INITIAL_STORIES } from './src/data/schoolData';

test('ID poisoning guard rejects oversized, path-traversal, and special-char IDs', () => {
  assert.equal(isValidFirestoreId('story-annual-day_2026'), true);
  assert.equal(isValidFirestoreId(''), false);
  assert.equal(isValidFirestoreId('a'.repeat(BP_LIMITS.ID_MAX + 1)), false);
  assert.equal(isValidFirestoreId('../admins/evil'), false);
  assert.equal(isValidFirestoreId('bad id with spaces'), false);
});

test('URL safety guard accepts campus assets, https, and safe media:// pointers while rejecting javascript:, data:, and oversized URLs', () => {
  assert.equal(isSafeCloudUrl('/src/assets/images/campus_courtyard_banyan_1796551802323.jpg'), true);
  assert.equal(isSafeCloudUrl('https://firebasestorage.googleapis.com/v0/b/test/o/a.jpg'), true);
  assert.equal(isSafeCloudUrl('media://img-stories-123_abc'), true);
  assert.equal(isSafeCloudUrl('media://../bad/path'), false);
  assert.equal(isSafeCloudUrl('media://'), false);
  assert.equal(isSafeCloudUrl('javascript:alert(1)'), false);
  assert.equal(isSafeCloudUrl('data:image/png;base64,iVBORw0KGgo='), false);
  assert.equal(isSafeCloudUrl('https://example.com/' + 'x'.repeat(1200)), false);
});

test('buildStoryDocument conforms to blueprint keys and limits (no shadow fields)', () => {
  const ts = { createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' };
  const doc = buildStoryDocument(INITIAL_STORIES[0], 'host-uid-123', ts);
  assert.equal(doc.ownerUid, 'host-uid-123');
  assert.equal(doc.createdAt, 'SERVER_TIME');
  assert.equal(doc.updatedAt, 'SERVER_TIME');
  assert.ok(Array.isArray(doc.photos) && doc.photos.length >= 1 && doc.photos.length <= BP_LIMITS.STORY_PHOTOS_MAX);
  assert.equal('isAdmin' in doc, false);
  assert.equal('isFeatured' in doc, false);
});

test('buildStoryDocument rejects stories containing only unsafe/base64 photos', () => {
  const badStory = {
    ...INITIAL_STORIES[0],
    photos: [{ id: 'p1', url: 'data:image/jpeg;base64,abc', title: 'Bad', caption: '', alt: 'Bad' }],
  };
  assert.throws(() => buildStoryDocument(badStory, 'host-uid', { createdAt: 1, updatedAt: 1 }));
});

test('buildAlbumDocument strips unsafe URLs and keeps bounded photos', () => {
  const doc = buildAlbumDocument(INITIAL_ALBUMS[0], 'host-uid-123', { createdAt: 1, updatedAt: 2 });
  assert.equal(doc.ownerUid, 'host-uid-123');
  assert.ok(typeof doc.coverUrl === 'string' && isSafeCloudUrl(doc.coverUrl));
  assert.ok(Array.isArray(doc.photos) && doc.photos.length <= BP_LIMITS.ALBUM_PHOTOS_MAX);
});

test('buildSubmissionDocument forces pending status and binds authorUid', () => {
  const doc = buildSubmissionDocument(
    {
      id: 'sub-test-1',
      kind: 'story',
      submitterName: 'Parent Name',
      contact: 'parent@example.com',
      title: 'Tree Plantation',
      caption: 'Students planted saplings.',
      evidenceQuote: 'Eco care',
      isoDate: '2026-02-20',
      academicYear: '2025–26',
      term: 'Term 2',
      month: 'February',
      stream: 'Seva & Values',
      wing: 'Primary Wing (Grades 1–3)',
      values: ['Seva'],
      photos: [{ id: 'p1', url: 'https://example.com/a.jpg', title: 'Sapling', caption: '', alt: 'Sapling' }],
    },
    'parent-uid-99',
    { createdAt: 'NOW', updatedAt: 'NOW' }
  );
  assert.equal(doc.status, 'pending');
  assert.equal(doc.authorUid, 'parent-uid-99');
});

test('isValidReactionDelta blocks inflation attacks and allows +/-1 toggle', () => {
  const base = { cherish: 3, inspired: 2, gratitude: 1, applause: 0 };
  assert.equal(isValidReactionDelta({ ...base, cherish: 4 }, base), true);
  assert.equal(isValidReactionDelta({ ...base, cherish: 2 }, base), true);
  assert.equal(isValidReactionDelta({ ...base, cherish: 999 }, base), false);
  assert.equal(isValidReactionDelta({ ...base, applause: -1 }, base), false);
});

test('reorderItems moves photos cleanly without mutating original array', () => {
  const arr = ['a', 'b', 'c'];
  assert.deepEqual(reorderItems(arr, 1, -1), ['b', 'a', 'c']);
  assert.deepEqual(reorderItems(arr, 1, 1), ['a', 'c', 'b']);
  assert.deepEqual(arr, ['a', 'b', 'c']);
});

test('sanitizeCloudPhotos and sanitizeThemesList enforce bounds and deduplication', () => {
  const photos = sanitizeCloudPhotos(
    [
      { id: 'bad id!', url: 'https://example.com/1.jpg', title: 'One', caption: 'Cap', alt: '' },
      { id: 'evil', url: 'javascript:void(0)', title: 'Bad', caption: '', alt: '' },
    ],
    10
  );
  assert.equal(photos.length, 1);
  assert.equal(isValidFirestoreId(photos[0].id), true);

  const themes = sanitizeThemesList(['STEM', 'stem', 'A', 'Arts & Crafts']);
  assert.deepEqual(themes, ['STEM', 'Arts & Crafts']);
});
