import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { ReactionKey, Story, StoryHighlight } from '../types/gallery';
import { getValueIcon } from './RightSidebar';
import { SafeImage, SchoolLogo } from './SchoolLogo';

interface InstagramStoryModalProps {
  highlights: StoryHighlight[];
  activeHighlightIndex: number | null;
  stories: Story[];
  userReactionsMap: Record<string, Partial<Record<ReactionKey, boolean>>>;
  onClose: () => void;
  onChangeHighlight: (nextIndex: number) => void;
  onMarkViewed: (highlightId: string) => void;
  onReact: (storyId: string, reaction: ReactionKey) => void;
  onExploreHighlightInFeed: (highlight: StoryHighlight) => void;
}

const SLIDE_DURATION_MS = 5000;

export function InstagramStoryModal({
  highlights,
  activeHighlightIndex,
  stories,
  userReactionsMap,
  onClose,
  onChangeHighlight,
  onMarkViewed,
  onReact,
  onExploreHighlightInFeed,
}: InstagramStoryModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const highlight =
    activeHighlightIndex !== null && highlights[activeHighlightIndex]
      ? highlights[activeHighlightIndex]
      : null;

  const slides = highlight?.slides ?? [];
  const currentSlide = slides[slideIndex] ?? slides[0];

  useEffect(() => {
    if (activeHighlightIndex !== null && highlight) {
      setSlideIndex(0);
      setProgress(0);
      setPaused(false);
      onMarkViewed(highlight.id);
    }
  }, [activeHighlightIndex, highlight?.id, onMarkViewed]);

  const goNext = useCallback(() => {
    if (!highlight || activeHighlightIndex === null) return;
    if (slideIndex + 1 < slides.length) {
      setSlideIndex((prev) => prev + 1);
      setProgress(0);
    } else if (activeHighlightIndex + 1 < highlights.length) {
      onChangeHighlight(activeHighlightIndex + 1);
    } else {
      onClose();
    }
  }, [highlight, activeHighlightIndex, slideIndex, slides.length, highlights.length, onChangeHighlight, onClose]);

  const goPrev = useCallback(() => {
    if (!highlight || activeHighlightIndex === null) return;
    if (slideIndex > 0) {
      setSlideIndex((prev) => prev - 1);
      setProgress(0);
    } else if (activeHighlightIndex > 0) {
      onChangeHighlight(activeHighlightIndex - 1);
    } else {
      setProgress(0);
    }
  }, [highlight, activeHighlightIndex, slideIndex, onChangeHighlight]);

  useEffect(() => {
    if (!highlight || !currentSlide || paused) return;
    const stepMs = 50;
    const increment = (stepMs / SLIDE_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev + increment >= 100 ? 100 : prev + increment));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [highlight, currentSlide?.id, paused]);

  useEffect(() => {
    if (progress >= 100 && highlight) {
      goNext();
    }
  }, [progress, highlight, goNext]);

  useEffect(() => {
    if (activeHighlightIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeHighlightIndex, onClose, goNext, goPrev]);

  if (activeHighlightIndex === null || !highlight || !currentSlide) return null;

  const linkedStory = currentSlide.storyId
    ? stories.find((s) => s.id === currentSlide.storyId)
    : undefined;
  const isCherished = linkedStory
    ? Boolean(userReactionsMap[linkedStory.id]?.cherish)
    : false;
  const ValueIcon = getValueIcon(currentSlide.value);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (deltaX < -50) {
      goNext();
    } else if (deltaX > 50) {
      goPrev();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Story highlight: ${highlight.label}`}
      className="fixed inset-0 z-50 bg-[#0B1120] sm:bg-[#0B1120]/95 sm:backdrop-blur-sm flex items-center justify-center p-0 sm:p-6"
    >
      {/* Desktop Previous Highlight Arrow */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous story slide"
        className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white mr-4 transition-colors shrink-0"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Full-bleed on phones, 9:16 card on desktop */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full h-dvh sm:h-[88vh] sm:max-w-[420px] sm:max-h-[760px] rounded-none sm:rounded-3xl overflow-hidden bg-[#1B2A49] shadow-2xl border-0 sm:border sm:border-white/15 flex flex-col select-none"
      >
        {/* Background Photo */}
        <SafeImage
          src={currentSlide.imageUrl}
          alt={currentSlide.title}
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Top & Bottom Contrast Scrims */}
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/80 via-black/35 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/92 via-black/55 to-transparent pointer-events-none" />

        {/* Segmented Progress Bars + Header */}
        <div className="relative z-20 px-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] space-y-3">
          <div className="flex items-center gap-1.5" aria-label="Story slide progress">
            {slides.map((sl, idx) => {
              const pct =
                idx < slideIndex ? 100 : idx === slideIndex ? Math.min(100, progress) : 0;
              return (
                <button
                  key={sl.id}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}: ${sl.title}`}
                  onClick={() => {
                    setSlideIndex(idx);
                    setProgress(0);
                  }}
                  className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden"
                >
                  <span
                    className="block h-full bg-white rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white p-0.5 shrink-0 shadow">
                <SchoolLogo className="w-full h-full" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate leading-tight">
                  {highlight.label}
                </p>
                <p className="text-[11px] text-white/80 tabular-nums truncate">
                  {currentSlide.dateLabel} · {currentSlide.academicYear}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play story' : 'Pause story'}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white transition-colors"
              >
                {paused ? <Play className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> : <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close story viewer"
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white transition-colors"
              >
                <X className="w-5 h-5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Left & Right Tap Navigation Zones */}
        <div className="relative z-10 flex-1 grid grid-cols-2">
          <button
            type="button"
            onClick={goPrev}
            onMouseDown={() => setPaused(true)}
            onMouseUp={() => setPaused(false)}
            aria-label="Previous slide tap area"
            className="w-full h-full focus:outline-none"
          />
          <button
            type="button"
            onClick={goNext}
            onMouseDown={() => setPaused(true)}
            onMouseUp={() => setPaused(false)}
            aria-label="Next slide tap area"
            className="w-full h-full focus:outline-none"
          />
        </div>

        {/* Bottom Caption & Actions */}
        <div className="relative z-20 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 space-y-3 text-white">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-xs text-[11px] font-semibold">
            <ValueIcon className="w-3.5 h-3.5 text-[#F5A623]" />
            <span>{currentSlide.value}</span>
          </div>

          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold leading-tight text-white">
              {currentSlide.title}
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              {currentSlide.subtitle}
            </p>
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            {linkedStory ? (
              <button
                type="button"
                onClick={() => onReact(linkedStory.id, 'cherish')}
                aria-pressed={isCherished}
                className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  isCherished
                    ? 'bg-[#F5A623] text-[#1B2A49]'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                <Heart className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${isCherished ? 'fill-current' : ''}`} />
                <span>
                  {isCherished ? 'Cherished' : 'Cherish'} ·{' '}
                  <span className="tabular-nums">{linkedStory.reactions.cherish}</span>
                </span>
              </button>
            ) : (
              <span className="text-[11px] text-white/70">
                {slideIndex + 1} / {slides.length}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                onExploreHighlightInFeed(highlight);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-white text-[#1B2A49] text-xs font-semibold hover:bg-[#FAF6EE] transition-colors"
            >
              <span>View in Feed</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Next Highlight Arrow */}
      <button
        type="button"
        onClick={goNext}
        aria-label="Next story slide"
        className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white ml-4 transition-colors shrink-0"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
