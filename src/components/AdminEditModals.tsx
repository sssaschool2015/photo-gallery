import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  FolderPlus,
  ImagePlus,
  Inbox,
  Link2,
  LogOut,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACADEMIC_MONTHS,
  ACADEMIC_TERMS,
  ACADEMIC_YEARS,
  ACTIVITY_STREAMS,
  CHARACTER_VALUES,
  CLASS_WINGS,
  SAMPLE_LIBRARY_PHOTOS,
} from '../data/schoolData';
import type {
  AcademicTerm,
  ActivityStream,
  Album,
  AlbumPhotoItem,
  CharacterValueId,
  ClassWing,
  Story,
  StoryPhoto,
} from '../types/gallery';
import { uploadGalleryImage } from '../services/galleryService';
import {
  isSafeCloudUrl,
  makeInitials,
  reorderItems,
  sanitizeFirestoreId,
} from '../utils/firestorePayloads';
import { formatReadableDate, normalizeThemeName } from '../utils/galleryLogic';
import { SafeImage } from './SchoolLogo';

/* ---------------- Inline Host Admin Bar ---------------- */
interface AdminBarProps {
  pendingCount: number;
  hostEmail?: string | null;
  onOpenQueue: () => void;
  onOpenNewStory: () => void;
  onOpenNewAlbum: () => void;
  onOpenAddTheme: () => void;
  onOpenSchoolCover: () => void;
  onLogout: () => void;
}

export function AdminBar({
  pendingCount,
  hostEmail,
  onOpenQueue,
  onOpenNewStory,
  onOpenNewAlbum,
  onOpenAddTheme,
  onOpenSchoolCover,
  onLogout,
}: AdminBarProps) {
  return (
    <div
      role="region"
      aria-label="Host editing controls"
      className="bg-[#1B2A49] text-white border-b border-white/10"
    >
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div className="flex items-center justify-between gap-2 text-xs shrink-0 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#F5A623] shrink-0" />
            <span className="font-semibold whitespace-nowrap">Host Mode</span>
            {hostEmail && (
              <span className="hidden lg:inline text-white/70 truncate max-w-[260px]">
                · {hostEmail}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="md:hidden inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg border border-white/25 text-white text-[11px] font-medium whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 md:flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenNewStory}
            className="inline-flex items-center justify-center gap-1 min-h-[36px] md:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5 shrink-0" />
            <span>New Story</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewAlbum}
            className="inline-flex items-center justify-center gap-1 min-h-[36px] md:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
            <span>New Album</span>
          </button>

          <button
            type="button"
            onClick={onOpenQueue}
            className="inline-flex items-center justify-center gap-1 min-h-[36px] md:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#F5A623] text-[#1B2A49] text-[11px] sm:text-xs font-semibold hover:bg-[#E5951A] transition-colors whitespace-nowrap"
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span>Queue ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddTheme}
            className="inline-flex items-center justify-center gap-1 min-h-[36px] md:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Tag className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
            <span>Themes</span>
          </button>

          <button
            type="button"
            onClick={onOpenSchoolCover}
            className="inline-flex items-center justify-center gap-1 min-h-[36px] md:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
            <span>Cover</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="hidden md:inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Edit Single Photo Modal (Used from Feed, Album Detail & Lightbox) ---------------- */
export interface EditablePhotoContext {
  sourceType: 'story' | 'album';
  parentId: string;
  parentTitle: string;
  photo: StoryPhoto;
}

interface EditPhotoModalProps {
  context: EditablePhotoContext | null;
  isAuthenticated: boolean;
  canDelete: boolean;
  onClose: () => void;
  onSave: (context: EditablePhotoContext, updatedPhoto: StoryPhoto) => Promise<void>;
  onDelete: (context: EditablePhotoContext) => Promise<void>;
}

export function EditPhotoModal({
  context,
  isAuthenticated,
  canDelete,
  onClose,
  onSave,
  onDelete,
}: EditPhotoModalProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [alt, setAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (context) {
      setUrl(context.photo.url);
      setTitle(context.photo.title || '');
      setCaption(context.photo.caption || '');
      setAlt(context.photo.alt || '');
      setError(null);
    }
  }, [context]);

  if (!context || !isAuthenticated) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const folder = context.sourceType === 'album' ? 'albums' : 'stories';
      const res = await uploadGalleryImage(file, folder);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setUrl(res.url);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isSafeCloudUrl(url)) {
      setError('Please enter a valid https:// image URL, upload a photo, or choose one from the campus library.');
      return;
    }
    setSaving(true);
    try {
      await onSave(context, {
        id: context.photo.id,
        url: url.trim(),
        title: title.trim(),
        caption: caption.trim(),
        alt: alt.trim() || title.trim() || context.parentTitle,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save photo.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setError(null);
    setSaving(true);
    try {
      await onDelete(context);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete photo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit photo in ${context.parentTitle}`}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#1B2A49]/65 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F766E]">
                Host Photo Editor · {context.parentTitle}
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                Edit Photograph
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo editor"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] shrink-0"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {error && (
            <p
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-[#1B2A49]/15 bg-[#EAE1D2]">
            <SafeImage src={url} alt={alt || title || 'Preview'} className="w-full h-full object-cover" />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="single-photo-url" className="text-xs font-medium text-[#1B2A49]">
                Photo URL (or upload below)
              </label>
              <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploading}
                  onChange={handleUpload}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="relative">
              <Link2 className="w-3.5 h-3.5 text-[#1B2A49]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="single-photo-url"
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://... or /src/assets/images/..."
                className="w-full h-11 sm:h-10 pl-8 pr-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {SAMPLE_LIBRARY_PHOTOS.map((sample) => (
                <button
                  key={sample.url}
                  type="button"
                  onClick={() => {
                    setUrl(sample.url);
                    if (!alt) setAlt(sample.alt);
                  }}
                  title={sample.label}
                  className={`relative w-12 h-9 rounded-lg overflow-hidden border-2 shrink-0 ${
                    url === sample.url ? 'border-[#0F766E]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={sample.url} alt={sample.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="single-photo-title" className="block text-xs font-medium text-[#1B2A49] mb-1">
              Photo Title
            </label>
            <input
              id="single-photo-title"
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div>
            <label htmlFor="single-photo-caption" className="block text-xs font-medium text-[#1B2A49] mb-1">
              Photo Subtitle / Caption
            </label>
            <textarea
              id="single-photo-caption"
              rows={2}
              maxLength={260}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div>
            <label htmlFor="single-photo-alt" className="block text-xs font-medium text-[#1B2A49] mb-1">
              Accessibility Description (Alt Text)
            </label>
            <input
              id="single-photo-alt"
              type="text"
              maxLength={160}
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div className="pt-3 border-t border-[#1B2A49]/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
            {canDelete ? (
              <button
                type="button"
                onClick={handleRemove}
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Photo</span>
              </button>
            ) : (
              <span className="text-[11px] text-[#1B2A49]/55">
                Keep at least 1 photo in this item.
              </span>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Photo'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Create / Edit Album Modal ---------------- */
interface EditAlbumModalProps {
  album: Album | null;
  isCreating?: boolean;
  isAuthenticated: boolean;
  themes: string[];
  onClose: () => void;
  onSaveCloud: (album: Album, isNew: boolean, newTheme?: string) => Promise<void>;
  onDeleteCloud?: (albumId: string) => Promise<void>;
}

export function EditAlbumModal({
  album,
  isCreating = false,
  isAuthenticated,
  themes,
  onClose,
  onSaveCloud,
  onDeleteCloud,
}: EditAlbumModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [theme, setTheme] = useState('');
  const [newThemeInput, setNewThemeInput] = useState('');
  const [academicYear, setAcademicYear] = useState('2025–26');
  const [term, setTerm] = useState<AcademicTerm>('Term 2');
  const [wing, setWing] = useState<ClassWing>('Whole School Community');
  const [coverUrl, setCoverUrl] = useState('');
  const [photos, setPhotos] = useState<AlbumPhotoItem[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (album) {
      setTitle(album.title);
      setDescription(album.description);
      setTheme(album.theme || themes[0] || 'Cultural & Heritage');
      setNewThemeInput('');
      setAcademicYear(album.academicYear || '2025–26');
      setTerm(album.term);
      setWing(album.wing);
      setCoverUrl(album.coverUrl);
      setPhotos(album.photos.map((p) => ({ ...p })));
      setNewPhotoUrl('');
      setError(null);
    } else if (isCreating) {
      setTitle('');
      setDescription('');
      setTheme(themes[0] || 'Cultural & Heritage');
      setNewThemeInput('');
      setAcademicYear(ACADEMIC_YEARS[0] || '2025–26');
      setTerm('Term 2');
      setWing('Whole School Community');
      setCoverUrl(SAMPLE_LIBRARY_PHOTOS[0].url);
      setPhotos([
        {
          id: sanitizeFirestoreId(`alb-p-${Date.now()}`, 'photo'),
          url: SAMPLE_LIBRARY_PHOTOS[0].url,
          title: 'Album Opening Photograph',
          caption: '',
          alt: SAMPLE_LIBRARY_PHOTOS[0].alt,
        },
      ]);
      setNewPhotoUrl('');
      setError(null);
    }
  }, [album, isCreating, themes]);

  if ((!album && !isCreating) || !isAuthenticated) return null;

  const availableThemes = Array.from(new Set([...themes, ...(theme ? [theme] : [])]));

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const res = await uploadGalleryImage(file, 'albums');
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCoverUrl(res.url);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      const added: AlbumPhotoItem[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const res = await uploadGalleryImage(files[i], 'albums');
        if (!res.ok) {
          setError(res.error);
          break;
        }
        added.push({
          id: sanitizeFirestoreId(`alb-up-${Date.now()}-${i}`, 'photo'),
          url: res.url,
          title: `Album Moment ${photos.length + added.length + 1}`,
          caption: '',
          alt: `${title || 'Album'} photograph`,
        });
      }
      if (added.length > 0) {
        setPhotos((prev) => [...prev, ...added].slice(0, 24));
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddPhotoByUrl = () => {
    if (!isSafeCloudUrl(newPhotoUrl)) {
      setError('Enter a valid https:// image URL or /src/assets/... path.');
      return;
    }
    setError(null);
    setPhotos((prev) =>
      [
        ...prev,
        {
          id: sanitizeFirestoreId(`alb-url-${Date.now()}`, 'photo'),
          url: newPhotoUrl.trim(),
          title: `Album Moment ${prev.length + 1}`,
          caption: '',
          alt: `${title || 'Album'} photograph`,
        },
      ].slice(0, 24)
    );
    setNewPhotoUrl('');
  };

  const handleUpdatePhotoField = (
    id: string,
    field: 'title' | 'caption' | 'url' | 'alt',
    value: string
  ) => {
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Album name is required.');
      return;
    }
    const validPhotos = photos.filter((p) => isSafeCloudUrl(p.url));
    if (validPhotos.length === 0) {
      setError('Please include at least 1 valid photograph URL.');
      return;
    }
    const customTheme = normalizeThemeName(newThemeInput);
    const chosenTheme = customTheme || theme;
    const id = album?.id || sanitizeFirestoreId(`album-${Date.now()}`, 'album');

    setSaving(true);
    try {
      await onSaveCloud(
        {
          id,
          title: title.trim(),
          description: description.trim(),
          theme: chosenTheme,
          academicYear,
          term,
          wing,
          coverUrl: isSafeCloudUrl(coverUrl) ? coverUrl.trim() : validPhotos[0].url,
          photos: validPhotos,
        },
        !album,
        customTheme || undefined
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save album.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!album || !onDeleteCloud) return;
    setSaving(true);
    try {
      await onDeleteCloud(album.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete album.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={album ? `Edit album: ${album.title}` : 'Create New Album'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                Host Editor · Album, Theme, Cover &amp; Every Photo
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
                {album ? 'Edit Album Details' : 'Create New Album'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close album editor"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] shrink-0"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {error && (
            <p
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <div className="space-y-3">
            <div>
              <label htmlFor="edit-album-title" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Album Name *
              </label>
              <input
                id="edit-album-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Cultural Harmony & Children's Day"
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl border border-[#1B2A49]/15"
              />
            </div>

            <div>
              <label htmlFor="edit-album-desc" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Album Subtitle / Description
              </label>
              <textarea
                id="edit-album-desc"
                rows={2}
                maxLength={320}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="edit-album-theme" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Album Theme
              </label>
              <select
                id="edit-album-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {availableThemes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="edit-album-new-theme" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Or Create &amp; Assign New Theme
              </label>
              <input
                id="edit-album-new-theme"
                type="text"
                maxLength={60}
                value={newThemeInput}
                onChange={(e) => setNewThemeInput(e.target.value)}
                placeholder="e.g., Eco Stewardship & Gardens"
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
              />
            </div>

            <div>
              <label htmlFor="edit-album-year" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Academic Year
              </label>
              <select
                id="edit-album-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="edit-album-term" className="block text-xs font-medium text-[#1B2A49] mb-1">
                  Term
                </label>
                <select
                  id="edit-album-term"
                  value={term}
                  onChange={(e) => setTerm(e.target.value as AcademicTerm)}
                  className="w-full h-11 sm:h-10 px-2.5 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
                >
                  {ACADEMIC_TERMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-album-wing" className="block text-xs font-medium text-[#1B2A49] mb-1">
                  Class / Wing
                </label>
                <select
                  id="edit-album-wing"
                  value={wing}
                  onChange={(e) => setWing(e.target.value as ClassWing)}
                  className="w-full h-11 sm:h-10 px-2.5 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
                >
                  {CLASS_WINGS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Album Cover Photo */}
          <div className="rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10 p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1B2A49]">Album Cover Photo</span>
              <label className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-white border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#FDFBF7]">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Cover'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploading}
                  onChange={handleCoverUpload}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="flex flex-col sm:flex-row items-start gap-3">
              <div className="w-full sm:w-36 aspect-[16/9] sm:aspect-[4/3] rounded-lg overflow-hidden border border-[#1B2A49]/15 shrink-0 bg-[#EAE1D2]">
                <SafeImage src={coverUrl} alt="Selected album cover" className="w-full h-full object-cover" />
              </div>
              <div className="w-full flex-1 min-w-0 space-y-2">
                <input
                  type="text"
                  aria-label="Album cover photo URL"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="https://... or /src/assets/images/..."
                  className="w-full h-10 sm:h-9 px-2.5 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15 bg-white"
                />
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {SAMPLE_LIBRARY_PHOTOS.map((sample) => {
                    const active = coverUrl === sample.url;
                    return (
                      <button
                        key={sample.url}
                        type="button"
                        onClick={() => setCoverUrl(sample.url)}
                        title={sample.label}
                        className={`relative w-12 h-9 rounded-lg overflow-hidden border-2 shrink-0 ${
                          active ? 'border-[#0F766E]' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        <SafeImage src={sample.url} alt={sample.label} className="w-full h-full object-cover" />
                        {active && (
                          <span className="absolute inset-0 bg-[#0F766E]/35 flex items-center justify-center text-white">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Album Photos Manager */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1B2A49]">
                Album Photos ({photos.length}/24)
              </span>
              <label className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
                <Plus className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={uploading}
                  onChange={handleAddPhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Add photo URL to album"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Paste direct https:// image URL to add..."
                className="flex-1 min-w-0 h-10 sm:h-9 px-3 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15"
              />
              <button
                type="button"
                onClick={handleAddPhotoByUrl}
                className="h-10 sm:h-9 px-3 rounded-lg bg-[#1B2A49] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Add URL
              </button>
            </div>

            <div className="space-y-2.5">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="flex flex-col sm:flex-row items-start gap-3 p-3 rounded-xl border border-[#1B2A49]/10 bg-[#FDFBF7]/70"
                >
                  <div className="w-full sm:w-24 aspect-[16/9] sm:aspect-[4/3] rounded-lg overflow-hidden bg-[#EAE1D2] shrink-0">
                    <SafeImage src={photo.url} alt={photo.alt} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                      <input
                        type="text"
                        aria-label={`Photo ${idx + 1} title`}
                        value={photo.title || ''}
                        onChange={(e) => handleUpdatePhotoField(photo.id, 'title', e.target.value)}
                        placeholder={`Photo ${idx + 1} title`}
                        className="flex-1 min-w-[140px] h-10 sm:h-9 px-2.5 text-base sm:text-xs font-medium rounded-lg border border-[#1B2A49]/15 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => reorderItems(prev, idx, -1))}
                        disabled={idx === 0}
                        aria-label={`Move photo ${idx + 1} up`}
                        className="w-9 h-10 sm:h-9 rounded-lg border border-[#1B2A49]/15 bg-white disabled:opacity-35 flex items-center justify-center shrink-0"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => reorderItems(prev, idx, 1))}
                        disabled={idx === photos.length - 1}
                        aria-label={`Move photo ${idx + 1} down`}
                        className="w-9 h-10 sm:h-9 rounded-lg border border-[#1B2A49]/15 bg-white disabled:opacity-35 flex items-center justify-center shrink-0"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoverUrl(photo.url)}
                        className="px-2.5 h-10 sm:h-9 rounded-lg border border-[#1B2A49]/15 bg-white text-[11px] font-medium text-[#1B2A49] hover:border-[#0F766E] whitespace-nowrap shrink-0"
                      >
                        Set Cover
                      </button>
                      {photos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="w-9 h-10 sm:h-9 rounded-lg border border-[#1B2A49]/15 text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      aria-label={`Photo ${idx + 1} subtitle`}
                      value={photo.caption}
                      onChange={(e) => handleUpdatePhotoField(photo.id, 'caption', e.target.value)}
                      placeholder="Photo subtitle / description..."
                      className="w-full h-10 sm:h-9 px-2.5 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15 bg-white"
                    />
                    <input
                      type="text"
                      aria-label={`Photo ${idx + 1} URL`}
                      value={photo.url}
                      onChange={(e) => handleUpdatePhotoField(photo.id, 'url', e.target.value)}
                      placeholder="Image URL..."
                      className="w-full h-9 px-2.5 text-[11px] text-[#1B2A49]/75 rounded-lg border border-[#1B2A49]/10 bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[#1B2A49]/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
            {album && onDeleteCloud ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Album</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
              >
                {saving ? 'Saving...' : album ? 'Save Album Changes' : 'Publish Album'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Create / Edit Story Modal ---------------- */
interface EditStoryModalProps {
  story: Story | null;
  isCreating?: boolean;
  albums: Album[];
  isAuthenticated: boolean;
  onClose: () => void;
  onSaveCloud: (story: Story, isNew: boolean) => Promise<void>;
  onDeleteCloud?: (storyId: string) => Promise<void>;
}

export function EditStoryModal({
  story,
  isCreating = false,
  albums,
  isAuthenticated,
  onClose,
  onSaveCloud,
  onDeleteCloud,
}: EditStoryModalProps) {
  const [authorName, setAuthorName] = useState('School Administration');
  const [authorRole, setAuthorRole] = useState('School Host');
  const [isoDate, setIsoDate] = useState(new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [evidenceQuote, setEvidenceQuote] = useState('');
  const [academicYear, setAcademicYear] = useState('2025–26');
  const [term, setTerm] = useState<AcademicTerm>('Term 2');
  const [stream, setStream] = useState<ActivityStream>('Co-Academics');
  const [wing, setWing] = useState<ClassWing>('Whole School Community');
  const [albumId, setAlbumId] = useState<string>('');
  const [values, setValues] = useState<CharacterValueId[]>(['Unity & Oneness']);
  const [photos, setPhotos] = useState<StoryPhoto[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (story) {
      setAuthorName(story.authorName);
      setAuthorRole(story.authorRole);
      setIsoDate(story.isoDate);
      setTitle(story.title);
      setCaption(story.caption);
      setEvidenceQuote(story.evidenceQuote);
      setAcademicYear(story.academicYear || '2025–26');
      setTerm(story.term);
      setStream(story.stream);
      setWing(story.wing);
      setAlbumId(story.albumId || '');
      setValues(story.values.length > 0 ? story.values : ['Unity & Oneness']);
      setPhotos(story.photos.map((p) => ({ ...p })));
      setNewPhotoUrl('');
      setError(null);
    } else if (isCreating) {
      const today = new Date().toISOString().slice(0, 10);
      setAuthorName('School Administration');
      setAuthorRole('School Host');
      setIsoDate(today);
      setTitle('');
      setCaption('');
      setEvidenceQuote('');
      setAcademicYear(ACADEMIC_YEARS[0] || '2025–26');
      setTerm('Term 2');
      setStream('Co-Academics');
      setWing('Whole School Community');
      setAlbumId(albums[0]?.id || '');
      setValues(['Unity & Oneness']);
      setPhotos([
        {
          id: sanitizeFirestoreId(`st-p-${Date.now()}`, 'photo'),
          url: SAMPLE_LIBRARY_PHOTOS[0].url,
          title: 'Featured Photograph',
          caption: '',
          alt: SAMPLE_LIBRARY_PHOTOS[0].alt,
        },
      ]);
      setNewPhotoUrl('');
      setError(null);
    }
  }, [story, isCreating, albums]);

  if ((!story && !isCreating) || !isAuthenticated) return null;

  const toggleValue = (val: CharacterValueId) => {
    setValues((prev) => {
      if (prev.includes(val)) {
        return prev.length > 1 ? prev.filter((v) => v !== val) : prev;
      }
      if (prev.length >= 3) return [...prev.slice(1), val];
      return [...prev, val];
    });
  };

  const handleUpdatePhotoField = (
    id: string,
    field: 'title' | 'caption' | 'url' | 'alt',
    value: string
  ) => {
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const handleAddPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      const added: StoryPhoto[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const res = await uploadGalleryImage(files[i], 'stories');
        if (!res.ok) {
          setError(res.error);
          break;
        }
        added.push({
          id: sanitizeFirestoreId(`st-up-${Date.now()}-${i}`, 'photo'),
          url: res.url,
          title: `Story Photograph ${photos.length + added.length + 1}`,
          caption: '',
          alt: `${title || 'Story'} photograph`,
        });
      }
      if (added.length > 0) {
        setPhotos((prev) => [...prev, ...added].slice(0, 12));
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddPhotoByUrl = () => {
    if (!isSafeCloudUrl(newPhotoUrl)) {
      setError('Enter a valid https:// image URL or /src/assets/... path.');
      return;
    }
    setError(null);
    setPhotos((prev) =>
      [
        ...prev,
        {
          id: sanitizeFirestoreId(`st-url-${Date.now()}`, 'photo'),
          url: newPhotoUrl.trim(),
          title: `Story Photograph ${prev.length + 1}`,
          caption: '',
          alt: `${title || 'Story'} photograph`,
        },
      ].slice(0, 12)
    );
    setNewPhotoUrl('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Story title is required.');
      return;
    }
    const validPhotos = photos.filter((p) => isSafeCloudUrl(p.url));
    if (validPhotos.length === 0) {
      setError('Please include at least 1 valid photograph URL.');
      return;
    }
    const formatted = formatReadableDate(isoDate);
    const id = story?.id || sanitizeFirestoreId(`story-${Date.now()}`, 'story');

    setSaving(true);
    try {
      await onSaveCloud(
        {
          id,
          authorName: authorName.trim() || 'School Administration',
          authorRole: authorRole.trim() || 'School Host',
          authorInitials: makeInitials(authorName || 'School Administration'),
          isoDate,
          dateLabel: formatted.dateLabel || isoDate,
          month: formatted.month || ACADEMIC_MONTHS[0],
          academicYear: academicYear || formatted.academicYear || '2025–26',
          term,
          stream,
          wing,
          title: title.trim(),
          caption: caption.trim(),
          evidenceQuote: evidenceQuote.trim(),
          values,
          photos: validPhotos,
          reactions: story?.reactions || {
            cherish: 0,
            inspired: 0,
            gratitude: 0,
            applause: 0,
          },
          ...(albumId ? { albumId } : {}),
        },
        !story
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save story.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!story || !onDeleteCloud) return;
    setSaving(true);
    try {
      await onDeleteCloud(story.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove story.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={story ? `Edit story: ${story.title}` : 'Create New Story'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                Host Editor · Story Details &amp; Every Photograph
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
                {story ? 'Edit Story & Photographs' : 'Publish New Story'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close story editor"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] shrink-0"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {error && (
            <p
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="edit-story-author" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Author Name
              </label>
              <input
                id="edit-story-author"
                type="text"
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
              />
            </div>
            <div>
              <label htmlFor="edit-story-role" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Author Role
              </label>
              <input
                id="edit-story-role"
                type="text"
                maxLength={80}
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                className="w-full h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
              />
            </div>
            <div>
              <label htmlFor="edit-story-date" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Event Date
              </label>
              <input
                id="edit-story-date"
                type="date"
                value={isoDate}
                onChange={(e) => setIsoDate(e.target.value)}
                className="w-full h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-story-title" className="block text-xs font-medium text-[#1B2A49] mb-1">
              Story Title *
            </label>
            <input
              id="edit-story-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Annual Day Lanterns: Harmony in Rhythm"
              className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div>
            <label htmlFor="edit-story-caption" className="block text-xs font-medium text-[#1B2A49] mb-1">
              Story Subtitle / Caption
            </label>
            <textarea
              id="edit-story-caption"
              rows={2}
              maxLength={400}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div>
            <label htmlFor="edit-story-evidence" className="block text-xs font-medium text-[#1B2A49] mb-1">
              Learning &amp; Character Evidence
            </label>
            <textarea
              id="edit-story-evidence"
              rows={2}
              maxLength={400}
              value={evidenceQuote}
              onChange={(e) => setEvidenceQuote(e.target.value)}
              className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div>
              <label htmlFor="edit-story-year" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Year
              </label>
              <select
                id="edit-story-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-story-term" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Term
              </label>
              <select
                id="edit-story-term"
                value={term}
                onChange={(e) => setTerm(e.target.value as AcademicTerm)}
                className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {ACADEMIC_TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-story-stream" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Stream
              </label>
              <select
                id="edit-story-stream"
                value={stream}
                onChange={(e) => setStream(e.target.value as ActivityStream)}
                className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {ACTIVITY_STREAMS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-story-wing" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Wing
              </label>
              <select
                id="edit-story-wing"
                value={wing}
                onChange={(e) => setWing(e.target.value as ClassWing)}
                className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {CLASS_WINGS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="edit-story-album" className="block text-xs font-medium text-[#1B2A49] mb-1">
                Album
              </label>
              <select
                id="edit-story-album"
                value={albumId}
                onChange={(e) => setAlbumId(e.target.value)}
                className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                <option value="">None</option>
                {albums.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#1B2A49] mb-1.5">Character Values (1–3)</p>
            <div className="flex flex-wrap gap-1.5">
              {CHARACTER_VALUES.map((val) => {
                const selected = values.includes(val.id);
                return (
                  <button
                    key={val.id}
                    type="button"
                    onClick={() => toggleValue(val.id)}
                    className={`min-h-[34px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                      selected
                        ? 'bg-[#1B2A49] text-white border-[#1B2A49]'
                        : 'bg-white text-[#1B2A49]/80 border-[#1B2A49]/15'
                    }`}
                  >
                    {val.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Story Photos Manager */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1B2A49]">
                Story Photographs ({photos.length}/12)
              </span>
              <label className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
                <Plus className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={uploading}
                  onChange={handleAddPhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Add photo URL to story"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Paste direct https:// image URL to add..."
                className="flex-1 min-w-0 h-10 sm:h-9 px-3 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15"
              />
              <button
                type="button"
                onClick={handleAddPhotoByUrl}
                className="h-10 sm:h-9 px-3 rounded-lg bg-[#1B2A49] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Add URL
              </button>
            </div>

            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="flex flex-col sm:flex-row items-start gap-3 p-3 rounded-xl border border-[#1B2A49]/10 bg-[#FDFBF7]/70"
              >
                <div className="w-full sm:w-24 aspect-[16/9] sm:aspect-[4/3] rounded-lg overflow-hidden bg-[#EAE1D2] shrink-0">
                  <SafeImage src={photo.url} alt={photo.alt} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 w-full space-y-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label={`Story photo ${idx + 1} title`}
                      value={photo.title || ''}
                      onChange={(e) => handleUpdatePhotoField(photo.id, 'title', e.target.value)}
                      placeholder={`Photo ${idx + 1} title`}
                      className="flex-1 min-w-0 h-10 sm:h-9 px-2.5 text-base sm:text-xs font-medium rounded-lg border border-[#1B2A49]/15 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => reorderItems(prev, idx, -1))}
                      disabled={idx === 0}
                      aria-label={`Move story photo ${idx + 1} up`}
                      className="w-9 h-10 sm:h-9 rounded-lg border border-[#1B2A49]/15 bg-white disabled:opacity-35 flex items-center justify-center shrink-0"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => reorderItems(prev, idx, 1))}
                      disabled={idx === photos.length - 1}
                      aria-label={`Move story photo ${idx + 1} down`}
                      className="w-9 h-10 sm:h-9 rounded-lg border border-[#1B2A49]/15 bg-white disabled:opacity-35 flex items-center justify-center shrink-0"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {photos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                        aria-label={`Remove story photo ${idx + 1}`}
                        className="w-9 h-10 sm:h-9 rounded-lg border border-[#1B2A49]/15 text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    aria-label={`Story photo ${idx + 1} subtitle`}
                    value={photo.caption}
                    onChange={(e) => handleUpdatePhotoField(photo.id, 'caption', e.target.value)}
                    placeholder="Photo subtitle / caption..."
                    className="w-full h-10 sm:h-9 px-2.5 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15 bg-white"
                  />
                  <input
                    type="text"
                    aria-label={`Story photo ${idx + 1} URL`}
                    value={photo.url}
                    onChange={(e) => handleUpdatePhotoField(photo.id, 'url', e.target.value)}
                    placeholder="Image URL..."
                    className="w-full h-9 px-2.5 text-[11px] text-[#1B2A49]/75 rounded-lg border border-[#1B2A49]/10 bg-white"
                  />
                </div>
              </div>
            ))}
          </div>

          {error && (
            <p
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-[#1B2A49]/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
            {story && onDeleteCloud ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Story</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
              >
                {saving ? 'Saving...' : story ? 'Save Story Changes' : 'Publish Story'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Edit School Campus Cover Modal ---------------- */
interface EditSchoolCoverModalProps {
  isOpen: boolean;
  currentCoverUrl: string;
  isAuthenticated: boolean;
  onClose: () => void;
  onSaveCloud: (coverUrl: string) => Promise<void>;
}

export function EditSchoolCoverModal({
  isOpen,
  currentCoverUrl,
  isAuthenticated,
  onClose,
  onSaveCloud,
}: EditSchoolCoverModalProps) {
  const [selectedUrl, setSelectedUrl] = useState(currentCoverUrl);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedUrl(currentCoverUrl);
      setError(null);
    }
  }, [isOpen, currentCoverUrl]);

  if (!isOpen || !isAuthenticated) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const res = await uploadGalleryImage(file, 'covers');
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSelectedUrl(res.url);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isSafeCloudUrl(selectedUrl)) {
      setError('Please enter a valid https:// URL or choose a campus photo.');
      return;
    }
    setSaving(true);
    try {
      await onSaveCloud(selectedUrl.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update cover photo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Change School Cover Photo"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-xl overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">Host Appearance Control</p>
              <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                Change School Cover Photo
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cover editor"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49]"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-6 space-y-4">
          {error && (
            <p role="alert" className="px-3 py-2 rounded-xl bg-[#FEF2F2] text-xs font-medium text-[#991B1B]">
              {error}
            </p>
          )}

          <div className="aspect-[16/7] w-full rounded-xl overflow-hidden border border-[#1B2A49]/15 bg-[#EAE1D2]">
            <SafeImage src={selectedUrl} alt="Selected school campus cover" className="w-full h-full object-cover" />
          </div>

          <input
            type="text"
            aria-label="School cover photo URL"
            value={selectedUrl}
            onChange={(e) => setSelectedUrl(e.target.value)}
            placeholder="Paste https:// image URL..."
            className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#1B2A49]/75">
              Pick a campus photo or upload a banner:
            </span>
            <label className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Cover'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploading}
                onChange={handleUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto p-0.5">
            {SAMPLE_LIBRARY_PHOTOS.map((sample) => {
              const active = selectedUrl === sample.url;
              return (
                <button
                  key={sample.url}
                  type="button"
                  onClick={() => setSelectedUrl(sample.url)}
                  title={sample.label}
                  className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 ${
                    active ? 'border-[#0F766E]' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={sample.url} alt={sample.label} className="w-full h-full object-cover" />
                  {active && (
                    <span className="absolute inset-0 bg-[#0F766E]/35 flex items-center justify-center text-white">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Cover Photo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Add / Manage Themes Modal ---------------- */
interface AddThemeModalProps {
  isOpen: boolean;
  themes: string[];
  isAuthenticated: boolean;
  onClose: () => void;
  onAddThemeCloud: (theme: string) => Promise<void>;
  onDeleteThemeCloud: (theme: string) => Promise<void>;
}

export function AddThemeModal({
  isOpen,
  themes,
  isAuthenticated,
  onClose,
  onAddThemeCloud,
  onDeleteThemeCloud,
}: AddThemeModalProps) {
  const [themeInput, setThemeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setThemeInput('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen || !isAuthenticated) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeThemeName(themeInput);
    if (cleaned.length < 2) {
      setError('Theme name must be at least 2 characters.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onAddThemeCloud(cleaned);
      setThemeInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save theme.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (theme: string) => {
    if (themes.length <= 1) {
      setError('At least one active theme is required.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onDeleteThemeCloud(theme);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove theme.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manage Gallery Themes"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-md overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">Host Curatorial Themes</p>
              <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                Add &amp; Manage Themes
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close theme manager"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49]"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              aria-label="New theme name"
              maxLength={60}
              value={themeInput}
              onChange={(e) => setThemeInput(e.target.value)}
              placeholder="e.g., Robotics & Innovation"
              className="flex-1 min-w-0 h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-11 sm:h-10 px-4 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              Add Theme
            </button>
          </form>

          {error && (
            <p role="alert" className="text-xs text-[#991B1B] font-medium">
              {error}
            </p>
          )}

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#1B2A49]/70">
              Active Album Themes ({themes.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {themes.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/12 text-xs font-medium text-[#1B2A49]"
                >
                  <span>{t}</span>
                  {themes.length > 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(t)}
                      aria-label={`Remove theme ${t}`}
                      className="text-[#1B2A49]/45 hover:text-[#991B1B]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] sm:min-h-0 px-4 py-2 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/12 text-xs font-semibold text-[#1B2A49]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
