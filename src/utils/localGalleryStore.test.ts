import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addLocalTheme,
  approveLocalSubmission,
  claimLocalAdmin,
  createLocalSubmission,
  createSeedGalleryState,
  deleteLocalStory,
  getPendingCount,
  hydrateGalleryState,
  isSafePhotoUrl,
  rejectLocalSubmission,
  toggleLocalReaction,
  updateLocalAlbum,
  updateLocalSchoolCover,
  updateLocalStory,
  verifyLocalAdminLogin,
} from './localGalleryStore';

test('isSafePhotoUrl accepts campus assets, https URLs, and image data URLs while rejecting unsafe schemes', () => {
  assert.equal(isSafePhotoUrl('/src/assets/images/sample.jpg'), true);
  assert.equal(isSafePhotoUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafePhotoUrl('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(isSafePhotoUrl('javascript:alert(1)'), false);
  assert.equal(isSafePhotoUrl(''), false);
});

test('local submission creation, approval into stories/albums, and rejection work purely in state', () => {
  const seed = createSeedGalleryState();

  const storySub = createLocalSubmission(seed, {
    kind: 'story',
    submitterName: 'Ananya Mohanty',
    contact: '9876543210',
    title: 'Morning Eco Walk',
    caption: 'Students explored campus trees and labeled botanical species.',
    evidenceQuote: 'Curiosity grew through hands-on nature journaling.',
    isoDate: '2026-01-12',
    academicYear: '2025–26',
    term: 'Term 2',
    month: 'January',
    stream: 'Academics',
    wing: 'Primary Wing (Grades 1–3)',
    values: ['Curiosity'],
    photos: [
      {
        id: 'p-eco',
        url: '/src/assets/images/seva_grain_sapling_drive_1796551801996.jpg',
        title: 'Eco Walk',
        caption: 'Students observing leaves',
        alt: 'Students walking near trees',
      },
    ],
  });

  assert.equal(storySub.ok, true);
  if (!storySub.ok) return;
  assert.equal(getPendingCount(storySub.state), 1);

  const approved = approveLocalSubmission(storySub.state, storySub.submission.id);
  assert.equal(approved.ok, true);
  if (!approved.ok) return;
  assert.equal(approved.pendingCount, 0);
  assert.equal(approved.state.stories.length, seed.stories.length + 1);
  assert.equal(approved.state.stories[0].title, 'Morning Eco Walk');

  const albumSub = createLocalSubmission(approved.state, {
    kind: 'album',
    submitterName: 'Meera Das',
    contact: 'meera@example.com',
    title: '',
    caption: 'Extra festival photo',
    evidenceQuote: '',
    isoDate: '2026-01-15',
    academicYear: '2025–26',
    term: 'Term 2',
    month: 'January',
    stream: 'Co-Academics',
    wing: 'Whole School Community',
    values: [],
    targetAlbumId: seed.albums[0].id,
    photos: [
      {
        id: 'p-alb',
        url: '/src/assets/images/campus_courtyard_banyan_1796551802323.jpg',
        title: 'Courtyard Celebration',
        caption: 'Evening lanterns',
        alt: 'Lanterns in courtyard',
      },
    ],
  });

  assert.equal(albumSub.ok, true);
  if (!albumSub.ok) return;

  const rejected = rejectLocalSubmission(albumSub.state, albumSub.submission.id);
  assert.equal(rejected.pendingCount, 0);
  assert.equal(
    rejected.state.albums[0].photos.length,
    seed.albums[0].photos.length
  );
});

test('local theme, album, story, cover, and reaction mutations persist expected values', () => {
  const seed = createSeedGalleryState();

  const withTheme = addLocalTheme(seed, '  Robotics &   STEM  ');
  assert.equal(withTheme.ok, true);
  if (!withTheme.ok) return;
  assert.equal(withTheme.theme, 'Robotics & STEM');
  assert.ok(withTheme.state.themes.includes('Robotics & STEM'));

  const targetAlbum = withTheme.state.albums[0];
  const updatedAlbum = updateLocalAlbum(withTheme.state, targetAlbum.id, {
    title: 'Annual Heritage Showcase',
    description: 'Updated collection description',
    theme: 'Robotics & STEM',
    academicYear: '2025–26',
    term: targetAlbum.term,
    wing: targetAlbum.wing,
    coverUrl: targetAlbum.coverUrl,
    photos: targetAlbum.photos.map((p, idx) =>
      idx === 0 ? { ...p, title: 'Edited Photo Title', caption: 'Edited Subtitle' } : p
    ),
  });
  assert.equal(updatedAlbum.ok, true);
  if (!updatedAlbum.ok) return;
  assert.equal(updatedAlbum.album.title, 'Annual Heritage Showcase');
  assert.equal(updatedAlbum.album.photos[0].title, 'Edited Photo Title');

  const targetStory = updatedAlbum.state.stories[0];
  const updatedStory = updateLocalStory(updatedAlbum.state, targetStory.id, {
    title: 'Updated Story Title',
    caption: 'Updated story caption',
    evidenceQuote: targetStory.evidenceQuote,
    academicYear: '2026–27',
    term: targetStory.term,
    stream: targetStory.stream,
    wing: targetStory.wing,
    values: targetStory.values,
    photos: targetStory.photos,
  });
  assert.equal(updatedStory.ok, true);
  if (!updatedStory.ok) return;
  assert.equal(updatedStory.story.title, 'Updated Story Title');
  assert.equal(updatedStory.story.academicYear, '2026–27');

  const reacted = toggleLocalReaction(updatedStory.state, targetStory.id, 'cherish', false);
  assert.equal(reacted.stories[0].reactions.cherish, targetStory.reactions.cherish + 1);

  const coverUpdated = updateLocalSchoolCover(
    reacted,
    '/src/assets/images/campus_courtyard_banyan_1796551802323.jpg'
  );
  assert.equal(coverUpdated.ok, true);
  if (!coverUpdated.ok) return;
  assert.equal(
    coverUpdated.state.schoolCoverUrl,
    '/src/assets/images/campus_courtyard_banyan_1796551802323.jpg'
  );

  const deleted = deleteLocalStory(coverUpdated.state, targetStory.id);
  assert.equal(deleted.stories.length, seed.stories.length - 1);

  const hydrated = hydrateGalleryState(JSON.parse(JSON.stringify(deleted)));
  assert.equal(hydrated.stories.length, seed.stories.length - 1);
  assert.equal(hydrated.albums[0].title, 'Annual Heritage Showcase');
  assert.ok(hydrated.themes.includes('Robotics & STEM'));
});

test('claimLocalAdmin and verifyLocalAdminLogin enforce salted hashing and reject wrong passwords', async () => {
  const seed = createSeedGalleryState();
  const claimed = await claimLocalAdmin(seed, 'PrincipalSA', 'secretPass123');
  assert.equal(claimed.ok, true);
  if (!claimed.ok) return;
  assert.equal(claimed.state.adminCredential?.adminId, 'PrincipalSA');
  assert.notEqual(claimed.state.adminCredential?.passwordHash, 'secretPass123');

  const validLogin = await verifyLocalAdminLogin(claimed.state, 'principalsa', 'secretPass123');
  assert.equal(validLogin.ok, true);

  const wrongLogin = await verifyLocalAdminLogin(claimed.state, 'PrincipalSA', 'wrongPass');
  assert.equal(wrongLogin.ok, false);
});
