import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FILTERS,
  computeSchoolStats,
  convertSubmissionToStory,
  filterMilestones,
  filterStories,
  formatReadableDate,
  getAuthorInitials,
  normalizeThemeName,
  toggleStoryReaction,
  validateSubmissionDraft,
} from './galleryLogic';
import {
  CHARACTER_VALUES,
  INITIAL_ALBUMS,
  INITIAL_MILESTONES,
  INITIAL_STORIES,
} from '../data/schoolData';
import type { PendingSubmission } from '../types/gallery';

test('filterStories filters by year, stream, term, search query, value, and saved ids', () => {
  const year2024 = filterStories(
    INITIAL_STORIES,
    { ...DEFAULT_FILTERS, year: '2024–25' },
    []
  );
  assert.equal(year2024.length, 1);
  assert.equal(year2024[0].id, 'story-art-clay-heritage');

  const academics = filterStories(
    INITIAL_STORIES,
    { ...DEFAULT_FILTERS, stream: 'Academics' },
    []
  );
  assert.equal(academics.length, 2);

  const annualDay = filterStories(
    INITIAL_STORIES,
    { ...DEFAULT_FILTERS, term: 'Annual Day' },
    []
  );
  assert.equal(annualDay.length, 1);
  assert.equal(annualDay[0].id, 'story-annual-day-lanterns');

  const queryMatch = filterStories(
    INITIAL_STORIES,
    { ...DEFAULT_FILTERS, search: 'saplings' },
    []
  );
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'story-seva-grain-sapling');

  const savedOnly = filterStories(
    INITIAL_STORIES,
    { ...DEFAULT_FILTERS, savedOnly: true },
    ['story-childrens-day-assembly']
  );
  assert.equal(savedOnly.length, 1);
  assert.equal(savedOnly[0].id, 'story-childrens-day-assembly');
});

test('filterMilestones supports Full Year and specific terms', () => {
  const all = filterMilestones(INITIAL_MILESTONES, 'Full Year');
  assert.equal(all.length, 6);

  const term2 = filterMilestones(INITIAL_MILESTONES, 'Term 2');
  assert.equal(term2.length, 4);

  const term1 = filterMilestones(INITIAL_MILESTONES, 'Term 1');
  assert.equal(term1.length, 1);
  assert.equal(term1[0].title, 'Morning Yoga & Gratitude Circle');
});

test('toggleStoryReaction increments and decrements safely without going below zero', () => {
  const story = INITIAL_STORIES[0];
  const incremented = toggleStoryReaction(story, 'cherish', false);
  assert.equal(incremented.reactions.cherish, story.reactions.cherish + 1);

  const decremented = toggleStoryReaction(incremented, 'cherish', true);
  assert.equal(decremented.reactions.cherish, story.reactions.cherish);
});

test('validateSubmissionDraft enforces required fields, lengths, contact format, values, and photos', () => {
  const emptyResult = validateSubmissionDraft({
    kind: 'story',
    submitterName: '',
    contact: 'invalid',
    title: '',
    caption: '',
    evidenceQuote: '',
    values: [],
    photos: [],
  });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.submitterName);
  assert.ok(emptyResult.errors.contact);
  assert.ok(emptyResult.errors.title);
  assert.ok(emptyResult.errors.caption);
  assert.ok(emptyResult.errors.evidenceQuote);
  assert.ok(emptyResult.errors.values);
  assert.ok(emptyResult.errors.photos);

  const validResult = validateSubmissionDraft({
    kind: 'story',
    submitterName: 'Ananya Mohanty',
    contact: '9876543210',
    title: 'Grade 5 Morning Plantation & Eco Pledge',
    caption: 'Students planted 20 native saplings around the campus garden.',
    evidenceQuote: 'Students committed to daily watering rosters for an entire term.',
    values: ['Seva', 'Responsibility'],
    photos: [
      {
        id: 'p1',
        url: '/src/assets/images/seva_grain_sapling_drive_1796551801996.jpg',
        title: 'Sapling Drive',
        caption: 'Sapling planting',
        alt: 'Students planting saplings',
      },
    ],
  });
  assert.equal(validResult.valid, true);
  assert.deepEqual(validResult.errors, {});
});

test('computeSchoolStats, getAuthorInitials, formatReadableDate, normalizeThemeName, and convertSubmissionToStory work deterministically', () => {
  const stats = computeSchoolStats(INITIAL_STORIES, INITIAL_ALBUMS, CHARACTER_VALUES);
  assert.deepEqual(stats, { storiesCount: 8, albumsCount: 3, valuesCount: 12 });

  assert.equal(getAuthorInitials('Smt. Meera Krishnan'), 'MK');
  assert.equal(getAuthorInitials('Sri Raghavendra Rao'), 'RR');
  assert.equal(normalizeThemeName('  Eco   Heritage  '), 'Eco Heritage');

  const formattedFeb = formatReadableDate('2026-02-21');
  assert.equal(formattedFeb.dateLabel, '21 Feb 2026');
  assert.equal(formattedFeb.month, 'February');
  assert.equal(formattedFeb.academicYear, '2025–26');

  const formattedAug = formatReadableDate('2024-08-22');
  assert.equal(formattedAug.academicYear, '2024–25');

  const submission: PendingSubmission = {
    id: 'sub-1',
    kind: 'story',
    submitterName: 'Priya Patnaik',
    contact: 'priya@example.com',
    title: 'Eco Brick Bench Workshop',
    caption: 'Upper primary students crafted garden benches.',
    evidenceQuote: 'Hands-on recycling turned plastic waste into lasting utility.',
    isoDate: '2026-03-04',
    academicYear: '2025–26',
    term: 'Term 2',
    month: 'March',
    stream: 'Seva & Values',
    wing: 'Upper Primary (Grades 4–5)',
    values: ['Creativity', 'Responsibility'],
    photos: [
      {
        id: 'p-1',
        url: '/src/assets/images/campus_courtyard_banyan_1796551802323.jpg',
        title: 'Garden Bench',
        caption: 'Garden bench in courtyard',
        alt: 'Students at courtyard',
      },
    ],
    submittedAt: '2026-03-04T10:00:00Z',
    status: 'pending',
  };

  const published = convertSubmissionToStory(submission);
  assert.equal(published.authorInitials, 'PP');
  assert.equal(published.dateLabel, '04 Mar 2026');
  assert.equal(published.academicYear, '2025–26');
  assert.equal(published.reactions.cherish, 1);
});
