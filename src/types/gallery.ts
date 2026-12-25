export type NavSection = 'home' | 'journey' | 'albums' | 'philosophy';

export type AcademicTerm = 'Term 1' | 'Term 2' | 'Examinations' | 'Annual Day';

export type ActivityStream = 'Academics' | 'Co-Academics' | 'Seva & Values';

export type ClassWing =
  | 'Whole School Community'
  | 'Primary Wing (Grades 1–3)'
  | 'Upper Primary (Grades 4–5)'
  | 'Middle Wing (Grades 6–8)'
  | 'Senior Wing (Grades 9–10)';

export type CharacterValueId =
  | 'Perseverance'
  | 'Confidence Boost'
  | 'Unity & Oneness'
  | 'Seva'
  | 'Curiosity'
  | 'Creativity'
  | 'Discipline'
  | 'Responsibility'
  | 'Compassion'
  | 'Teamwork'
  | 'Self-confidence'
  | 'Leadership';

export type ReactionKey = 'cherish' | 'inspired' | 'gratitude' | 'applause';

export interface StoryPhoto {
  id: string;
  url: string;
  title?: string;
  caption: string;
  alt: string;
}

export interface StoryReactions {
  cherish: number;
  inspired: number;
  gratitude: number;
  applause: number;
}

export interface Story {
  id: string;
  authorName: string;
  authorRole: string;
  authorInitials: string;
  dateLabel: string;
  isoDate: string;
  month: string;
  academicYear: string;
  term: AcademicTerm;
  stream: ActivityStream;
  wing: ClassWing;
  title: string;
  caption: string;
  evidenceQuote: string;
  values: CharacterValueId[];
  photos: StoryPhoto[];
  reactions: StoryReactions;
  albumId?: string;
}

export interface AlbumPhotoItem {
  id: string;
  url: string;
  title?: string;
  caption: string;
  alt: string;
}

export interface Album {
  id: string;
  title: string;
  description: string;
  theme: string;
  academicYear: string;
  term: AcademicTerm;
  wing: ClassWing;
  coverUrl: string;
  photos: AlbumPhotoItem[];
}

export interface Milestone {
  id: string;
  orderLabel: string;
  title: string;
  academicYear: string;
  term: AcademicTerm;
  month: string;
  stream: ActivityStream;
  value: CharacterValueId;
  summary: string;
  imageUrl: string;
  searchTag: string;
}

export interface CharacterValueInfo {
  id: CharacterValueId;
  definition: string;
  outcome: string;
  accentTone: 'teal' | 'amber' | 'navy';
}

export interface StoryHighlightSlide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  academicYear: string;
  value: CharacterValueId;
  storyId?: string;
}

export interface StoryHighlight {
  id: string;
  label: string;
  imageUrl: string;
  term?: AcademicTerm;
  stream?: ActivityStream;
  value?: CharacterValueId;
  searchTag: string;
  slides: StoryHighlightSlide[];
}

export interface FeedFilters {
  search: string;
  year: 'All' | string;
  term: 'All' | AcademicTerm;
  stream: 'All' | ActivityStream;
  month: 'All' | string;
  wing: 'All' | ClassWing;
  value: 'All' | CharacterValueId;
  savedOnly: boolean;
  albumId?: string;
}

export type SubmissionKind = 'story' | 'album';

export interface PendingSubmission {
  id: string;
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
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface GalleryStatePayload {
  stories: Story[];
  albums: Album[];
  milestones: Milestone[];
  themes: string[];
  schoolCoverUrl: string;
  pendingCount?: number;
}
