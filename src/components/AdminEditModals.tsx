import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Inbox,
  LogOut,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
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
import { normalizeThemeName } from '../utils/galleryLogic';
import {
  type UpdateAlbumInput,
  type UpdateStoryInput,
  compressImageToDataUrl,
} from '../utils/localGalleryStore';
import { SafeImage } from './SchoolLogo';

/* ---------------- Inline Admin Bar (Shown in Regular UI When Signed In) ---------------- */
interface AdminBarProps {
  pendingCount: number;
  onOpenQueue: () => void;
  onOpenAddTheme: () => void;
  onOpenSchoolCover: () => void;
  onLogout: () => void;
}

export function AdminBar({
  pendingCount,
  onOpenQueue,
  onOpenAddTheme,
  onOpenSchoolCover,
  onLogout,
}: AdminBarProps) {
  return (
    <div
      role="region"
      aria-label="Administrator controls"
      className="bg-[#1B2A49] text-white border-b border-white/10"
    >
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#F5A623] shrink-0" />
            <span className="font-semibold">Admin Mode Active</span>
            <span className="hidden lg:inline text-white/75">
              — Edit album names, themes, photo titles &amp; subtitles, and cover photos directly in the gallery.
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="sm:hidden inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg border border-white/25 text-white text-[11px] font-medium whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenQueue}
            className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-0 px-2 sm:px-3 py-1.5 rounded-lg bg-[#F5A623] text-[#1B2A49] text-[11px] sm:text-xs font-semibold hover:bg-[#E5951A] transition-colors whitespace-nowrap"
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span>Queue ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddTheme}
            className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-0 px-2 sm:px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Tag className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
            <span>Add Theme</span>
          </button>

          <button
            type="button"
            onClick={onOpenSchoolCover}
            className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-0 px-2 sm:px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
            <span>Cover</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="hidden sm:inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Edit Album, Theme, Cover & Photos Modal ---------------- */
interface EditAlbumModalProps {
  album: Album | null;
  isAuthenticated: boolean;
  themes: string[];
  onClose: () => void;
  onSaveLocal: (
    albumId: string,
    input: UpdateAlbumInput
  ) => { ok: true } | { ok: false; error: string };
}

export function EditAlbumModal({
  album,
  isAuthenticated,
  themes,
  onClose,
  onSaveLocal,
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
      setError(null);
    }
  }, [album, themes]);

  if (!album || !isAuthenticated) return null;

  const availableThemes = Array.from(
    new Set([...themes, ...(theme ? [theme] : [])])
  );

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file);
    if (dataUrl) setCoverUrl(dataUrl);
    e.target.value = '';
  };

  const handleAddPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const results = await Promise.all(files.map((f) => compressImageToDataUrl(f)));
    const added: AlbumPhotoItem[] = results
      .filter((u): u is string => Boolean(u))
      .map((url, idx) => ({
        id: `alb-up-${Date.now()}-${idx}`,
        url,
        title: `Album Moment ${photos.length + idx + 1}`,
        caption: '',
        alt: `${title} photograph ${photos.length + idx + 1}`,
      }));
    setPhotos((prev) => [...prev, ...added].slice(0, 12));
    e.target.value = '';
  };

  const handleUpdatePhotoField = (
    id: string,
    field: 'title' | 'caption',
    value: string
  ) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Album name is required.');
      return;
    }
    const chosenTheme = normalizeThemeName(newThemeInput) || theme;
    setSaving(true);
    try {
      const result = onSaveLocal(album.id, {
        title: title.trim(),
        description: description.trim(),
        theme: chosenTheme,
        academicYear,
        term,
        wing,
        coverUrl,
        photos,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit album: ${album.title}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                Admin Editor · Album, Theme &amp; Photo Captions
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
                Edit Album Details
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close album editor"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] hover:bg-[#FDFBF7] shrink-0"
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

          {/* Album Name & Description */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="edit-album-title"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
                Album Name *
              </label>
              <input
                id="edit-album-title"
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
              />
            </div>

            <div>
              <label
                htmlFor="edit-album-desc"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
                Album Subtitle / Description
              </label>
              <textarea
                id="edit-album-desc"
                rows={2}
                maxLength={280}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
              />
            </div>
          </div>

          {/* Theme + Academic Year + Term + Wing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="edit-album-theme"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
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
              <label
                htmlFor="edit-album-new-theme"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
                Or Create &amp; Assign New Theme
              </label>
              <input
                id="edit-album-new-theme"
                type="text"
                maxLength={40}
                value={newThemeInput}
                onChange={(e) => setNewThemeInput(e.target.value)}
                placeholder="e.g., Eco Stewardship & Gardens"
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
              />
            </div>

            <div>
              <label
                htmlFor="edit-album-year"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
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
                <label
                  htmlFor="edit-album-term"
                  className="block text-xs font-medium text-[#1B2A49] mb-1"
                >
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
                <label
                  htmlFor="edit-album-wing"
                  className="block text-xs font-medium text-[#1B2A49] mb-1"
                >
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

          {/* Cover Photo Picker */}
          <div className="rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10 p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1B2A49]">
                Album Cover Photo
              </span>
              <label className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-white border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#FDFBF7]">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload New Cover</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCoverUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-3">
              <div className="w-full sm:w-36 aspect-[16/9] sm:aspect-[4/3] rounded-lg overflow-hidden border border-[#1B2A49]/15 shrink-0 bg-[#EAE1D2]">
                <SafeImage
                  src={coverUrl}
                  alt="Selected album cover"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-full flex-1 min-w-0 space-y-1.5">
                <p className="text-[11px] text-[#1B2A49]/65">
                  Or pick any campus photo as the cover:
                </p>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {SAMPLE_LIBRARY_PHOTOS.map((sample) => {
                    const active = coverUrl === sample.url;
                    return (
                      <button
                        key={sample.url}
                        type="button"
                        onClick={() => setCoverUrl(sample.url)}
                        title={sample.label}
                        className={`relative w-14 h-11 rounded-lg overflow-hidden border-2 shrink-0 ${
                          active
                            ? 'border-[#0F766E]'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        <SafeImage
                          src={sample.url}
                          alt={sample.label}
                          className="w-full h-full object-cover"
                        />
                        {active && (
                          <span className="absolute inset-0 bg-[#0F766E]/35 flex items-center justify-center text-white">
                            <Check className="w-4 h-4" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Individual Album Photos Title & Subtitle Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1B2A49]">
                Album Photos — Title &amp; Subtitle ({photos.length})
              </span>
              <label className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={handleAddPhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="space-y-2.5">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="flex flex-col sm:flex-row items-start gap-3 p-3 rounded-xl border border-[#1B2A49]/10 bg-[#FDFBF7]/70"
                >
                  <div className="w-full sm:w-24 aspect-[16/9] sm:aspect-[4/3] rounded-lg overflow-hidden bg-[#EAE1D2] shrink-0">
                    <SafeImage
                      src={photo.url}
                      alt={photo.alt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`Photo ${idx + 1} title`}
                        value={photo.title || ''}
                        onChange={(e) =>
                          handleUpdatePhotoField(photo.id, 'title', e.target.value)
                        }
                        placeholder={`Photo ${idx + 1} title`}
                        className="flex-1 min-w-0 h-10 sm:h-9 px-2.5 text-base sm:text-xs font-medium rounded-lg border border-[#1B2A49]/15 bg-white"
                      />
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
                          onClick={() =>
                            setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                          }
                          aria-label={`Remove photo ${idx + 1}`}
                          className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#1B2A49]/15 text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      aria-label={`Photo ${idx + 1} subtitle`}
                      value={photo.caption}
                      onChange={(e) =>
                        handleUpdatePhotoField(photo.id, 'caption', e.target.value)
                      }
                      placeholder="Photo subtitle / description..."
                      className="w-full h-10 sm:h-9 px-2.5 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15 bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#1B2A49]/10 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Album Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Edit Story & Photo Titles/Subtitles Modal ---------------- */
interface EditStoryModalProps {
  story: Story | null;
  isAuthenticated: boolean;
  onClose: () => void;
  onSaveLocal: (
    storyId: string,
    input: UpdateStoryInput
  ) => { ok: true } | { ok: false; error: string };
  onDeleteLocal: (storyId: string) => void;
}

export function EditStoryModal({
  story,
  isAuthenticated,
  onClose,
  onSaveLocal,
  onDeleteLocal,
}: EditStoryModalProps) {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [evidenceQuote, setEvidenceQuote] = useState('');
  const [academicYear, setAcademicYear] = useState('2025–26');
  const [term, setTerm] = useState<AcademicTerm>('Term 2');
  const [stream, setStream] = useState<ActivityStream>('Co-Academics');
  const [wing, setWing] = useState<ClassWing>('Whole School Community');
  const [values, setValues] = useState<CharacterValueId[]>([]);
  const [photos, setPhotos] = useState<StoryPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (story) {
      setTitle(story.title);
      setCaption(story.caption);
      setEvidenceQuote(story.evidenceQuote);
      setAcademicYear(story.academicYear || '2025–26');
      setTerm(story.term);
      setStream(story.stream);
      setWing(story.wing);
      setValues(story.values);
      setPhotos(story.photos.map((p) => ({ ...p })));
      setError(null);
    }
  }, [story]);

  if (!story || !isAuthenticated) return null;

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
    field: 'title' | 'caption',
    value: string
  ) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleAddPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const results = await Promise.all(files.map((f) => compressImageToDataUrl(f)));
    const added: StoryPhoto[] = results
      .filter((u): u is string => Boolean(u))
      .map((url, idx) => ({
        id: `st-up-${Date.now()}-${idx}`,
        url,
        title: `Story Photograph ${photos.length + idx + 1}`,
        caption: '',
        alt: `${title} photograph ${photos.length + idx + 1}`,
      }));
    setPhotos((prev) => [...prev, ...added].slice(0, 10));
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Story title is required.');
      return;
    }
    setSaving(true);
    try {
      const result = onSaveLocal(story.id, {
        title: title.trim(),
        caption: caption.trim(),
        evidenceQuote: evidenceQuote.trim(),
        academicYear,
        term,
        stream,
        wing,
        values,
        photos,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    onDeleteLocal(story.id);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit story: ${story.title}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                Admin Editor · Story &amp; Photo Captions
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
                Edit Story &amp; Photographs
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close story editor"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] hover:bg-[#FDFBF7] shrink-0"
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

          <div>
            <label
              htmlFor="edit-story-title"
              className="block text-xs font-medium text-[#1B2A49] mb-1"
            >
              Story Title *
            </label>
            <input
              id="edit-story-title"
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div>
            <label
              htmlFor="edit-story-caption"
              className="block text-xs font-medium text-[#1B2A49] mb-1"
            >
              Story Subtitle / Caption
            </label>
            <textarea
              id="edit-story-caption"
              rows={2}
              maxLength={320}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div>
            <label
              htmlFor="edit-story-evidence"
              className="block text-xs font-medium text-[#1B2A49] mb-1"
            >
              Learning &amp; Character Evidence
            </label>
            <textarea
              id="edit-story-evidence"
              rows={2}
              maxLength={320}
              value={evidenceQuote}
              onChange={(e) => setEvidenceQuote(e.target.value)}
              className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label
                htmlFor="edit-story-year"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
                Year
              </label>
              <select
                id="edit-story-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full h-11 sm:h-10 px-2.5 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="edit-story-term"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
                Term
              </label>
              <select
                id="edit-story-term"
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
              <label
                htmlFor="edit-story-stream"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
                Stream
              </label>
              <select
                id="edit-story-stream"
                value={stream}
                onChange={(e) => setStream(e.target.value as ActivityStream)}
                className="w-full h-11 sm:h-10 px-2.5 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
              >
                {ACTIVITY_STREAMS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="edit-story-wing"
                className="block text-xs font-medium text-[#1B2A49] mb-1"
              >
                Wing
              </label>
              <select
                id="edit-story-wing"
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

          <div>
            <p className="text-xs font-medium text-[#1B2A49] mb-1.5">
              Character Values (1–3)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CHARACTER_VALUES.map((val) => {
                const selected = values.includes(val.id);
                return (
                  <button
                    key={val.id}
                    type="button"
                    onClick={() => toggleValue(val.id)}
                    className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-medium border ${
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

          {/* Individual Photos Title & Subtitle */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1B2A49]">
                Photo Titles &amp; Subtitles ({photos.length})
              </span>
              <label className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={handleAddPhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="flex flex-col sm:flex-row items-start gap-3 p-3 rounded-xl border border-[#1B2A49]/10 bg-[#FDFBF7]/70"
              >
                <div className="w-full sm:w-24 aspect-[16/9] sm:aspect-[4/3] rounded-lg overflow-hidden bg-[#EAE1D2] shrink-0">
                  <SafeImage
                    src={photo.url}
                    alt={photo.alt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 w-full space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Story photo ${idx + 1} title`}
                      value={photo.title || ''}
                      onChange={(e) =>
                        handleUpdatePhotoField(photo.id, 'title', e.target.value)
                      }
                      placeholder={`Photo ${idx + 1} title`}
                      className="flex-1 min-w-0 h-10 sm:h-9 px-2.5 text-base sm:text-xs font-medium rounded-lg border border-[#1B2A49]/15 bg-white"
                    />
                    {photos.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                        }
                        aria-label={`Remove story photo ${idx + 1}`}
                        className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#1B2A49]/15 text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    aria-label={`Story photo ${idx + 1} subtitle`}
                    value={photo.caption}
                    onChange={(e) =>
                      handleUpdatePhotoField(photo.id, 'caption', e.target.value)
                    }
                    placeholder="Photo subtitle / caption..."
                    className="w-full h-10 sm:h-9 px-2.5 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15 bg-white"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#1B2A49]/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove Story</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Story Changes'}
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
  onSaveLocal: (coverUrl: string) => { ok: true } | { ok: false; error: string };
}

export function EditSchoolCoverModal({
  isOpen,
  currentCoverUrl,
  isAuthenticated,
  onClose,
  onSaveLocal,
}: EditSchoolCoverModalProps) {
  const [selectedUrl, setSelectedUrl] = useState(currentCoverUrl);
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
    const dataUrl = await compressImageToDataUrl(file, 1280, 0.8);
    if (dataUrl) setSelectedUrl(dataUrl);
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = onSaveLocal(selectedUrl);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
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
              <p className="text-xs font-semibold text-[#0F766E]">
                Admin Appearance Control
              </p>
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
            <p
              role="alert"
              className="px-3 py-2 rounded-xl bg-[#FEF2F2] text-xs font-medium text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <div className="aspect-[16/7] w-full rounded-xl overflow-hidden border border-[#1B2A49]/15 bg-[#EAE1D2]">
            <SafeImage
              src={selectedUrl}
              alt="Selected school campus cover"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#1B2A49]/75">
              Choose a school photo or upload a banner:
            </span>
            <label className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Cover</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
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
                    active
                      ? 'border-[#0F766E]'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={sample.url}
                    alt={sample.label}
                    className="w-full h-full object-cover"
                  />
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
              className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63]"
            >
              Save Cover Photo
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Add Theme Modal ---------------- */
interface AddThemeModalProps {
  isOpen: boolean;
  themes: string[];
  isAuthenticated: boolean;
  onClose: () => void;
  onAddThemeLocal: (theme: string) => { ok: true } | { ok: false; error: string };
}

export function AddThemeModal({
  isOpen,
  themes,
  isAuthenticated,
  onClose,
  onAddThemeLocal,
}: AddThemeModalProps) {
  const [themeInput, setThemeInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setThemeInput('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen || !isAuthenticated) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeThemeName(themeInput);
    if (cleaned.length < 2) {
      setError('Theme name must be at least 2 characters.');
      return;
    }
    setError(null);
    const result = onAddThemeLocal(cleaned);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setThemeInput('');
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
              <p className="text-xs font-semibold text-[#0F766E]">
                Admin Curatorial Themes
              </p>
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
              maxLength={40}
              value={themeInput}
              onChange={(e) => setThemeInput(e.target.value)}
              placeholder="e.g., Robotics & Innovation"
              className="flex-1 min-w-0 h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
            />
            <button
              type="submit"
              className="h-11 sm:h-10 px-4 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] whitespace-nowrap shrink-0"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/12 text-xs font-medium text-[#1B2A49]"
                >
                  <span>{t}</span>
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
