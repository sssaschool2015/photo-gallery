import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Album, StoryPhoto } from '../types/gallery';
import { SafeImage } from './SchoolLogo';

/* ---------------- Lightbox Modal ---------------- */
interface LightboxModalProps {
  isOpen: boolean;
  photos: StoryPhoto[];
  initialIndex: number;
  title: string;
  isAdminAuthenticated?: boolean;
  onEditPhoto?: (photo: StoryPhoto) => void;
  onClose: () => void;
}

export function LightboxModal({
  isOpen,
  photos,
  initialIndex,
  title,
  isAdminAuthenticated = false,
  onEditPhoto,
  onClose,
}: LightboxModalProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setIndex(initialIndex);
    setZoom(1);
  }, [initialIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setIndex((i) => (i + 1) % photos.length);
        setZoom(1);
      }
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setIndex((i) => (i - 1 + photos.length) % photos.length);
        setZoom(1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, photos.length, onClose]);

  if (!isOpen || photos.length === 0) return null;

  const active = photos[index] || photos[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: ${title}`}
      className="fixed inset-0 z-50 h-dvh bg-[#0F172A]/95 text-white flex flex-col"
    >
      {/* Top Bar */}
      <div className="px-4 sm:px-6 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5 flex items-center justify-between gap-3 border-b border-white/10">
        <div className="min-w-0">
          <p className="text-xs text-white/65 tabular-nums">
            Photo {index + 1} of {photos.length}
          </p>
          <p className="text-sm font-medium text-white truncate">{title}</p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isAdminAuthenticated && onEditPhoto && (
            <button
              type="button"
              onClick={() => onEditPhoto(active)}
              aria-label="Edit this photograph"
              className="inline-flex items-center gap-1 h-9 sm:h-8 px-2.5 rounded-lg bg-[#F5A623] text-[#1B2A49] text-xs font-semibold hover:bg-[#E5951A] whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Edit Photo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-medium tabular-nums min-w-[32px] text-center">
            {zoom}x
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 ml-1"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Main Stage */}
      <div className="relative flex-1 flex items-center justify-center p-4 sm:p-10 overflow-hidden">
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setIndex((i) => (i - 1 + photos.length) % photos.length);
              setZoom(1);
            }}
            aria-label="Previous photograph"
            className="absolute left-3 sm:left-6 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          className={`max-w-5xl max-h-full overflow-hidden rounded-xl flex items-center justify-center transition-transform duration-200 ${
            zoom >= 2
              ? 'scale-150'
              : zoom >= 1.5
              ? 'scale-125'
              : zoom >= 1.25
              ? 'scale-110'
              : 'scale-100'
          }`}
        >
          <SafeImage
            src={active.url}
            alt={active.alt}
            className="max-h-[65vh] w-auto object-contain rounded-xl"
          />
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setIndex((i) => (i + 1) % photos.length);
              setZoom(1);
            }}
            aria-label="Next photograph"
            className="absolute right-3 sm:right-6 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Title, Subtitle & Thumbnail Strip */}
      <div className="px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#0F172A]/80 space-y-3 text-center">
        {(active.title || active.caption) && (
          <div className="space-y-0.5 max-w-2xl mx-auto">
            {active.title && (
              <p className="text-sm font-semibold text-white">{active.title}</p>
            )}
            {active.caption && (
              <p className="text-xs sm:text-sm text-white/85">{active.caption}</p>
            )}
          </div>
        )}
        {photos.length > 1 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar">
            {photos.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setIndex(idx);
                  setZoom(1);
                }}
                aria-label={`Select photograph ${idx + 1}`}
                className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                  idx === index
                    ? 'border-[#F5A623] scale-105'
                    : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <SafeImage src={p.url} alt={p.alt} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Album Detail Modal ---------------- */
interface AlbumDetailModalProps {
  album: Album | null;
  isAdminAuthenticated?: boolean;
  onClose: () => void;
  onOpenLightbox: (photos: StoryPhoto[], initialIndex: number, title: string) => void;
  onAddPicturesToAlbum: (albumId: string) => void;
  onEditAlbum?: (album: Album) => void;
  onEditPhoto?: (album: Album, photo: StoryPhoto) => void;
}

export function AlbumDetailModal({
  album,
  isAdminAuthenticated = false,
  onClose,
  onOpenLightbox,
  onAddPicturesToAlbum,
  onEditAlbum,
  onEditPhoto,
}: AlbumDetailModalProps) {
  if (!album) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={album.title}
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-3xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col overflow-hidden pb-safe">
        <div className="p-4 sm:p-6 border-b border-[#1B2A49]/10 flex flex-col gap-3">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <p className="text-xs text-[#1B2A49]/65 tabular-nums">
                <span className="font-semibold text-[#0F766E]">{album.theme}</span> ·{' '}
                {album.academicYear} · {album.term} · {album.photos.length} photos
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
                {album.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#1B2A49]/70">{album.description}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close album dialog"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] hover:bg-[#FDFBF7] shrink-0"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdminAuthenticated && onEditAlbum && (
              <button
                type="button"
                onClick={() => onEditAlbum(album)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] transition-colors whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5 text-[#F5A623]" />
                <span>Edit Album &amp; Photos</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onAddPicturesToAlbum(album.id)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-[#F5A623] text-[#1B2A49] text-xs font-semibold hover:bg-[#E5951A] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Pictures</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {album.photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="relative rounded-xl overflow-hidden bg-[#FDFBF7] border border-[#1B2A49]/10 group flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onOpenLightbox(album.photos, idx, album.title)}
                  aria-label={`Open album photograph ${idx + 1}: ${photo.title || photo.alt}`}
                  className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49] flex flex-col flex-1"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE1D2]">
                    <SafeImage
                      src={photo.url}
                      alt={photo.alt}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  {(photo.title || photo.caption) && (
                    <div className="p-2.5 space-y-0.5">
                      {photo.title && (
                        <p className="text-xs font-semibold text-[#1B2A49] line-clamp-1">
                          {photo.title}
                        </p>
                      )}
                      {photo.caption && (
                        <p className="text-[11px] text-[#1B2A49]/65 line-clamp-2">
                          {photo.caption}
                        </p>
                      )}
                    </div>
                  )}
                </button>
                {isAdminAuthenticated && onEditPhoto && (
                  <button
                    type="button"
                    onClick={() => onEditPhoto(album, photo)}
                    aria-label={`Edit album photo ${idx + 1}: ${photo.title || photo.alt}`}
                    className="absolute top-2 right-2 inline-flex items-center gap-1 h-8 px-2 rounded-lg bg-[#1B2A49]/90 hover:bg-[#1B2A49] text-white text-[11px] font-semibold shadow-sm"
                  >
                    <Pencil className="w-3 h-3 text-[#F5A623]" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Child-First Privacy Modal ---------------- */
interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyModal({ isOpen, onClose }: PrivacyModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Child-First Privacy & Parental Consent Charter"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-lg p-5 sm:p-6 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
            <ShieldCheck className="w-4 h-4" />
            <span>Safeguarding &amp; Consent Standard</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#1B2A49]/60 hover:text-[#1B2A49] hover:bg-[#FDFBF7]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
          Child-First Privacy &amp; Parental Consent
        </h2>

        <ul className="space-y-2.5 text-xs sm:text-sm text-[#1B2A49]/75 leading-relaxed">
          <li>
            <strong className="text-[#1B2A49]">Mandatory Admin Review:</strong> Every submitted story and album photograph is held in the moderation queue until verified for parental consent.
          </li>
          <li>
            <strong className="text-[#1B2A49]">No Student Naming or Face Tagging:</strong> Public and family views never attach individual student names, roll numbers, or open comment boxes.
          </li>
          <li>
            <strong className="text-[#1B2A49]">Immediate Takedown Respect:</strong> Parents may request immediate review or removal of any image through School Administration.
          </li>
        </ul>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63]"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
}
