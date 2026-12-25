import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  HandHeart,
  Heart,
  Layers,
  LayoutGrid,
  Pencil,
  Share2,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import type {
  AcademicTerm,
  ActivityStream,
  CharacterValueId,
  ClassWing,
  ReactionKey,
  Story,
  StoryPhoto,
} from '../types/gallery';
import { getValueIcon } from './RightSidebar';
import { SafeImage } from './SchoolLogo';

interface StoryCardProps {
  story: Story;
  isSaved: boolean;
  userReactions: Partial<Record<ReactionKey, boolean>>;
  isAdminAuthenticated?: boolean;
  onEditStory?: (story: Story) => void;
  onEditPhoto?: (story: Story, photo: StoryPhoto) => void;
  onToggleSave: (storyId: string) => void;
  onReact: (storyId: string, reaction: ReactionKey) => void;
  onOpenLightbox: (photos: StoryPhoto[], initialIndex: number, title: string) => void;
  onFilterYear: (year: string) => void;
  onFilterTerm: (term: AcademicTerm) => void;
  onFilterStream: (stream: ActivityStream) => void;
  onFilterWing: (wing: ClassWing) => void;
  onFilterValue: (value: CharacterValueId) => void;
  onFilterAuthor: (authorName: string) => void;
}

const REACTION_ITEMS: {
  key: ReactionKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'cherish', label: 'Cherish', icon: Heart },
  { key: 'inspired', label: 'Inspired', icon: Sparkles },
  { key: 'gratitude', label: 'Gratitude', icon: HandHeart },
  { key: 'applause', label: 'Applause', icon: ThumbsUp },
];

export function StoryCard({
  story,
  isSaved,
  userReactions,
  isAdminAuthenticated = false,
  onEditStory,
  onEditPhoto,
  onToggleSave,
  onReact,
  onOpenLightbox,
  onFilterYear,
  onFilterTerm,
  onFilterStream,
  onFilterWing,
  onFilterValue,
  onFilterAuthor,
}: StoryCardProps) {
  const [carouselMode, setCarouselMode] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  const photos = story.photos;
  const totalPhotos = photos.length;

  const handleShare = async () => {
    const shareText = `${story.title} — Sri Sathya Sai Anandam School (${story.dateLabel})`;
    const shareUrl = `${window.location.origin}/?story=${encodeURIComponent(story.id)}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      }
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  const renderPhotoOverlay = (photo: StoryPhoto) => {
    if (!photo.title && !photo.caption) return null;
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2.5 sm:px-3 py-2 sm:py-2.5 text-left opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
        {photo.title && (
          <p className="text-[11px] sm:text-xs font-semibold text-white truncate">
            {photo.title}
          </p>
        )}
        {photo.caption && (
          <p className="hidden sm:block text-[11px] text-white/85 line-clamp-1">
            {photo.caption}
          </p>
        )}
      </div>
    );
  };

  const renderGridPhotos = () => {
    if (totalPhotos === 1) {
      return (
        <div className="space-y-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => onOpenLightbox(photos, 0, story.title)}
              aria-label={`Open photograph 1 of 1: ${photos[0].alt}`}
              className="relative block w-full aspect-[16/10] rounded-xl overflow-hidden bg-[#EAE1D2] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]"
            >
              <SafeImage
                src={photos[0].url}
                alt={photos[0].alt}
                className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-300"
              />
            </button>
            {isAdminAuthenticated && onEditPhoto && (
              <button
                type="button"
                onClick={() => onEditPhoto(story, photos[0])}
                aria-label={`Edit photograph ${photos[0].title || photos[0].alt}`}
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#1B2A49]/90 text-white text-[11px] font-semibold shadow-sm hover:bg-[#1B2A49]"
              >
                <Pencil className="w-3 h-3 text-[#F5A623]" />
                <span>Edit Photo</span>
              </button>
            )}
          </div>
          {(photos[0].title || photos[0].caption) && (
            <div className="px-1">
              {photos[0].title && (
                <p className="text-xs font-semibold text-[#1B2A49]">{photos[0].title}</p>
              )}
              {photos[0].caption && (
                <p className="text-xs text-[#1B2A49]/65">{photos[0].caption}</p>
              )}
            </div>
          )}
        </div>
      );
    }

    if (totalPhotos === 2) {
      return (
        <div className="grid grid-cols-2 gap-2.5">
          {photos.map((photo, idx) => (
            <div key={photo.id} className="relative">
              <button
                type="button"
                onClick={() => onOpenLightbox(photos, idx, story.title)}
                aria-label={`Open photograph ${idx + 1} of ${totalPhotos}: ${photo.alt}`}
                className="relative block w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#EAE1D2] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]"
              >
                <SafeImage
                  src={photo.url}
                  alt={photo.alt}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
                {renderPhotoOverlay(photo)}
              </button>
              {isAdminAuthenticated && onEditPhoto && (
                <button
                  type="button"
                  onClick={() => onEditPhoto(story, photo)}
                  aria-label={`Edit photograph ${idx + 1} in ${story.title}`}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-[#1B2A49]/90 text-white text-[10.5px] font-semibold shadow-sm hover:bg-[#1B2A49]"
                >
                  <Pencil className="w-3 h-3 text-[#F5A623]" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (totalPhotos === 3) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-2">
            <button
              type="button"
              onClick={() => onOpenLightbox(photos, 0, story.title)}
              aria-label={`Open photograph 1 of 3: ${photos[0].alt}`}
              className="relative block w-full aspect-[4/3] sm:aspect-auto sm:h-full rounded-xl overflow-hidden bg-[#EAE1D2] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]"
            >
              <SafeImage
                src={photos[0].url}
                alt={photos[0].alt}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              {renderPhotoOverlay(photos[0])}
            </button>
            {isAdminAuthenticated && onEditPhoto && (
              <button
                type="button"
                onClick={() => onEditPhoto(story, photos[0])}
                aria-label={`Edit photograph 1 in ${story.title}`}
                className="absolute top-2 right-2 inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-[#1B2A49]/90 text-white text-[10.5px] font-semibold shadow-sm hover:bg-[#1B2A49]"
              >
                <Pencil className="w-3 h-3 text-[#F5A623]" />
                <span>Edit</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-1 gap-2.5">
            {photos.slice(1, 3).map((photo, idx) => (
              <div key={photo.id} className="relative">
                <button
                  type="button"
                  onClick={() => onOpenLightbox(photos, idx + 1, story.title)}
                  aria-label={`Open photograph ${idx + 2} of 3: ${photo.alt}`}
                  className="relative block w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#EAE1D2] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]"
                >
                  <SafeImage
                    src={photo.url}
                    alt={photo.alt}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  {renderPhotoOverlay(photo)}
                </button>
                {isAdminAuthenticated && onEditPhoto && (
                  <button
                    type="button"
                    onClick={() => onEditPhoto(story, photo)}
                    aria-label={`Edit photograph ${idx + 2} in ${story.title}`}
                    className="absolute top-2 right-2 inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-[#1B2A49]/90 text-white text-[10.5px] font-semibold shadow-sm hover:bg-[#1B2A49]"
                  >
                    <Pencil className="w-3 h-3 text-[#F5A623]" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    const visiblePhotos = photos.slice(0, 4);
    const remaining = totalPhotos - 4;
    return (
      <div className="grid grid-cols-2 gap-2.5">
        {visiblePhotos.map((photo, idx) => (
          <div key={photo.id} className="relative">
            <button
              type="button"
              onClick={() => onOpenLightbox(photos, idx, story.title)}
              aria-label={`Open photograph ${idx + 1} of ${totalPhotos}: ${photo.alt}`}
              className="relative block w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#EAE1D2] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]"
            >
              <SafeImage
                src={photo.url}
                alt={photo.alt}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              {idx === 3 && remaining > 0 ? (
                <span className="absolute inset-0 bg-[#1B2A49]/55 text-white font-semibold text-lg flex items-center justify-center tabular-nums">
                  +{remaining}
                </span>
              ) : (
                renderPhotoOverlay(photo)
              )}
            </button>
            {isAdminAuthenticated && onEditPhoto && !(idx === 3 && remaining > 0) && (
              <button
                type="button"
                onClick={() => onEditPhoto(story, photo)}
                aria-label={`Edit photograph ${idx + 1} in ${story.title}`}
                className="absolute top-2 right-2 inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-[#1B2A49]/90 text-white text-[10.5px] font-semibold shadow-sm hover:bg-[#1B2A49]"
              >
                <Pencil className="w-3 h-3 text-[#F5A623]" />
                <span>Edit</span>
              </button>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderCarousel = () => {
    const activePhoto = photos[carouselIndex] || photos[0];
    return (
      <div className="space-y-2.5">
        <div className="relative rounded-xl overflow-hidden bg-[#1B2A49] aspect-[16/10]">
          <button
            type="button"
            onClick={() => onOpenLightbox(photos, carouselIndex, story.title)}
            aria-label={`Open photograph ${carouselIndex + 1} of ${totalPhotos}: ${activePhoto.alt}`}
            className="block w-full h-full"
          >
            <SafeImage
              src={activePhoto.url}
              alt={activePhoto.alt}
              className="w-full h-full object-cover"
            />
          </button>
          {totalPhotos > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photograph"
                onClick={() =>
                  setCarouselIndex((prev) => (prev - 1 + totalPhotos) % totalPhotos)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#1B2A49] shadow-md flex items-center justify-center hover:bg-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next photograph"
                onClick={() => setCarouselIndex((prev) => (prev + 1) % totalPhotos)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#1B2A49] shadow-md flex items-center justify-center hover:bg-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#1B2A49]/80 text-white text-[11px] font-medium tabular-nums">
                {carouselIndex + 1} / {totalPhotos}
              </span>
            </>
          )}
          {isAdminAuthenticated && onEditPhoto && (
            <button
              type="button"
              onClick={() => onEditPhoto(story, activePhoto)}
              aria-label={`Edit carousel photograph ${carouselIndex + 1}`}
              className="absolute top-3 left-3 inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#1B2A49]/90 text-white text-[11px] font-semibold shadow-sm hover:bg-[#1B2A49]"
            >
              <Pencil className="w-3 h-3 text-[#F5A623]" />
              <span>Edit Photo</span>
            </button>
          )}
        </div>
        {(activePhoto.title || activePhoto.caption) && (
          <div className="px-1 space-y-0.5">
            {activePhoto.title && (
              <p className="text-xs font-semibold text-[#1B2A49]">{activePhoto.title}</p>
            )}
            {activePhoto.caption && (
              <p className="text-xs text-[#1B2A49]/70">{activePhoto.caption}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <article className="bg-white rounded-2xl border border-[#1B2A49]/10 p-4 sm:p-6 shadow-[0_1px_3px_rgba(27,42,73,0.04)] space-y-3.5 sm:space-y-4">
      {/* Author & Metadata Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onFilterAuthor(story.authorName)}
            className="w-10 h-10 rounded-full bg-[#1B2A49] text-white text-xs font-bold flex items-center justify-center shrink-0 hover:bg-[#273B63] transition-colors"
          >
            {story.authorInitials}
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <button
                type="button"
                onClick={() => onFilterAuthor(story.authorName)}
                className="text-sm font-semibold text-[#1B2A49] hover:underline"
              >
                {story.authorName}
              </button>
              <span className="text-xs text-[#1B2A49]/55">{story.authorRole}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#1B2A49]/60">
              <time dateTime={story.isoDate} className="tabular-nums">
                {story.dateLabel}
              </time>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onFilterYear(story.academicYear)}
                className="font-medium text-[#1B2A49]/80 hover:text-[#1B2A49] hover:underline tabular-nums"
              >
                {story.academicYear}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onFilterTerm(story.term)}
                className="hover:text-[#1B2A49] hover:underline"
              >
                {story.term}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onFilterStream(story.stream)}
                className="text-[#0F766E] font-medium hover:underline"
              >
                {story.stream}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onFilterWing(story.wing)}
                className="hover:text-[#1B2A49] hover:underline"
              >
                {story.wing}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAdminAuthenticated && onEditStory && (
            <button
              type="button"
              onClick={() => onEditStory(story)}
              aria-label={`Edit story ${story.title}`}
              className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-[#1B2A49]/15 bg-[#FAF6EE] text-[#1B2A49] text-xs font-semibold hover:bg-[#F3EBD9] transition-colors"
            >
              <Pencil className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-[#0F766E]" />
              <span>Edit</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleSave(story.id)}
            aria-label={isSaved ? 'Remove story from saved' : 'Save story'}
            aria-pressed={isSaved}
            className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 rounded-lg flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/25 ${
              isSaved
                ? 'text-[#D97706] bg-[#FEF3C7]/70'
                : 'text-[#1B2A49]/45 hover:text-[#1B2A49] hover:bg-[#FDFBF7]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Story Title & Caption */}
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-[#1B2A49] leading-tight text-balance">
          {story.title}
        </h2>
        <p className="text-sm text-[#1B2A49]/80 leading-relaxed">{story.caption}</p>
      </div>

      {/* Photo Header & View Toggle */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#1B2A49]/55">
          <span className="tabular-nums">
            Showing {totalPhotos} {totalPhotos === 1 ? 'photograph' : 'photographs'}
          </span>
          {totalPhotos > 1 && (
            <button
              type="button"
              onClick={() => setCarouselMode((prev) => !prev)}
              className="inline-flex items-center gap-1.5 font-medium text-[#1B2A49]/70 hover:text-[#1B2A49] transition-colors whitespace-nowrap shrink-0"
            >
              {carouselMode ? (
                <>
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grid View</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5" />
                  <span>Carousel View</span>
                </>
              )}
            </button>
          )}
        </div>

        {carouselMode ? renderCarousel() : renderGridPhotos()}
      </div>

      {/* Reactions & Share Bar */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Story reactions"
          className="flex flex-wrap items-center gap-1.5"
        >
          {REACTION_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = Boolean(userReactions[key]);
            const count = story.reactions[key] ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onReact(story.id, key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FEF3C7]/80 border-[#F5A623] text-[#1B2A49]'
                    : 'bg-[#FDFBF7] border-[#1B2A49]/10 text-[#1B2A49]/75 hover:border-[#1B2A49]/25 hover:text-[#1B2A49]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    active ? 'text-[#D97706]' : 'text-[#1B2A49]/55'
                  }`}
                />
                <span>{label}</span>
                <span className="tabular-nums font-semibold">{count}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-medium text-[#1B2A49]/70 hover:text-[#1B2A49] hover:bg-[#FDFBF7] border border-transparent hover:border-[#1B2A49]/10 transition-colors whitespace-nowrap shrink-0"
        >
          {copiedShare ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#0F766E]" />
              <span className="text-[#0F766E]">Link copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>

      {/* Learning & Character Evidence Box */}
      <div className="rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/8 p-4 space-y-3">
        <div>
          <p className="text-[11px] font-semibold text-[#0F766E] tracking-wide mb-1">
            Learning &amp; Character Evidence
          </p>
          <p className="text-sm italic text-[#1B2A49]/85 leading-relaxed">
            “{story.evidenceQuote}”
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {story.values.map((val) => {
            const Icon = getValueIcon(val);
            return (
              <button
                key={val}
                type="button"
                onClick={() => onFilterValue(val)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#1B2A49]/10 text-xs font-medium text-[#1B2A49] hover:border-[#0F766E]/40 hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0"
              >
                <Icon className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>{val}</span>
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
