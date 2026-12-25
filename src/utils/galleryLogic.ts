import type {
  AcademicTerm,
  Album,
  CharacterValueInfo,
  FeedFilters,
  Milestone,
  PendingSubmission,
  ReactionKey,
  Story,
  StoryPhoto,
  SubmissionKind,
} from '../types/gallery';

export const DEFAULT_FILTERS: FeedFilters = {
  search: '',
  year: 'All',
  term: 'All',
  stream: 'All',
  month: 'All',
  wing: 'All',
  value: 'All',
  savedOnly: false,
  albumId: undefined,
};

export function filterStories(
  stories: Story[],
  filters: FeedFilters,
  savedIds: string[]
): Story[] {
  const query = filters.search.trim().toLowerCase();

  return stories.filter((story) => {
    if (filters.savedOnly && !savedIds.includes(story.id)) {
      return false;
    }
    if (filters.albumId && story.albumId !== filters.albumId) {
      return false;
    }
    if (filters.year !== 'All' && story.academicYear !== filters.year) {
      return false;
    }
    if (filters.term !== 'All' && story.term !== filters.term) {
      return false;
    }
    if (filters.stream !== 'All' && story.stream !== filters.stream) {
      return false;
    }
    if (filters.month !== 'All' && story.month !== filters.month) {
      return false;
    }
    if (filters.wing !== 'All' && story.wing !== filters.wing) {
      return false;
    }
    if (filters.value !== 'All' && !story.values.includes(filters.value)) {
      return false;
    }
    if (query) {
      const searchable = [
        story.title,
        story.caption,
        story.evidenceQuote,
        story.authorName,
        story.academicYear,
        story.term,
        story.stream,
        story.wing,
        ...story.values,
        ...story.photos.map((p) => `${p.title || ''} ${p.caption}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function filterMilestones(
  milestones: Milestone[],
  termFilter: 'Full Year' | AcademicTerm
): Milestone[] {
  if (termFilter === 'Full Year') {
    return milestones;
  }
  return milestones.filter((m) => m.term === termFilter);
}

export function toggleStoryReaction(
  story: Story,
  reaction: ReactionKey,
  currentlyActive: boolean
): Story {
  const currentCount = story.reactions[reaction] ?? 0;
  const nextCount = currentlyActive ? Math.max(0, currentCount - 1) : currentCount + 1;
  return {
    ...story,
    reactions: {
      ...story.reactions,
      [reaction]: nextCount,
    },
  };
}

export function computeSchoolStats(
  stories: Story[],
  albums: Album[],
  values: CharacterValueInfo[]
) {
  return {
    storiesCount: stories.length,
    albumsCount: albums.length,
    valuesCount: values.length,
  };
}

export function getAuthorInitials(name: string): string {
  const cleaned = name
    .replace(/^(Smt\.|Sri|Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatReadableDate(isoDate: string): {
  dateLabel: string;
  month: string;
  academicYear: string;
} {
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { dateLabel: isoDate, month: 'December', academicYear: '2025–26' };
  }
  const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsLong = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const day = String(parsed.getDate()).padStart(2, '0');
  const mIdx = parsed.getMonth();
  const year = parsed.getFullYear();
  // Indian school academic year runs April -> March
  const startYear = mIdx >= 3 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return {
    dateLabel: `${day} ${monthsShort[mIdx]} ${year}`,
    month: monthsLong[mIdx],
    academicYear: `${startYear}–${endShort}`,
  };
}

export interface SubmissionDraft {
  kind: SubmissionKind;
  submitterName: string;
  contact: string;
  title: string;
  caption: string;
  evidenceQuote: string;
  values: string[];
  photos: StoryPhoto[];
  targetAlbumId?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<'submitterName' | 'contact' | 'title' | 'caption' | 'evidenceQuote' | 'values' | 'photos' | 'targetAlbumId', string>>;
}

export function validateSubmissionDraft(draft: SubmissionDraft): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  if (!draft.submitterName.trim()) {
    errors.submitterName = 'Please enter your name.';
  }

  const contact = draft.contact.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const digitsOnly = contact.replace(/\D/g, '');
  const isPhone = digitsOnly.length === 10;
  if (!contact || (!isEmail && !isPhone)) {
    errors.contact = 'Enter a valid email address or 10-digit phone number.';
  }

  if (draft.kind === 'story') {
    const title = draft.title.trim();
    if (!title) {
      errors.title = 'Please enter a story or event title.';
    } else if (title.length > 80) {
      errors.title = 'Title must be 80 characters or fewer.';
    }

    const caption = draft.caption.trim();
    if (!caption) {
      errors.caption = 'Please share a brief emotion and story caption.';
    } else if (caption.length > 220) {
      errors.caption = 'Caption must be 220 characters or fewer.';
    }

    if (!draft.evidenceQuote.trim()) {
      errors.evidenceQuote = 'Please describe what students learned or demonstrated.';
    }

    if (draft.values.length < 1 || draft.values.length > 3) {
      errors.values = 'Select 1 to 3 Character Values.';
    }
  } else {
    if (!draft.targetAlbumId) {
      errors.targetAlbumId = 'Please choose an album for these photographs.';
    }
  }

  if (draft.photos.length === 0) {
    errors.photos = 'Attach at least 1 photograph (up to 10).';
  } else if (draft.photos.length > 10) {
    errors.photos = 'You can attach at most 10 photographs per submission.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function convertSubmissionToStory(submission: PendingSubmission): Story {
  const { dateLabel, month, academicYear } = formatReadableDate(submission.isoDate);
  return {
    id: `story-${submission.id}`,
    authorName: submission.submitterName,
    authorRole: 'Community Contributor · Verified by Admin',
    authorInitials: getAuthorInitials(submission.submitterName),
    dateLabel,
    isoDate: submission.isoDate,
    month: submission.month || month,
    academicYear: submission.academicYear || academicYear,
    term: submission.term,
    stream: submission.stream,
    wing: submission.wing,
    title: submission.title,
    caption: submission.caption,
    evidenceQuote: submission.evidenceQuote,
    values: submission.values,
    photos: submission.photos,
    reactions: {
      cherish: 1,
      inspired: 0,
      gratitude: 0,
      applause: 0,
    },
  };
}

export function normalizeThemeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 40);
}
