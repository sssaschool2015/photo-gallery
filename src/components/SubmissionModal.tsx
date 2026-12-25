import React, { useEffect, useState } from 'react';
import { CheckCircle2, FolderPlus, ImagePlus, Trash2, Upload, X } from 'lucide-react';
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
  CharacterValueId,
  ClassWing,
  StoryPhoto,
  SubmissionKind,
} from '../types/gallery';
import { formatReadableDate, validateSubmissionDraft } from '../utils/galleryLogic';
import { SafeImage } from './SchoolLogo';

interface SubmissionModalProps {
  isOpen: boolean;
  initialKind: SubmissionKind;
  initialAlbumId?: string;
  albums: Album[];
  onClose: () => void;
  onSubmitted: (pendingCount: number) => void;
}

export function SubmissionModal({
  isOpen,
  initialKind,
  initialAlbumId,
  albums,
  onClose,
  onSubmitted,
}: SubmissionModalProps) {
  const [kind, setKind] = useState<SubmissionKind>(initialKind);
  const [submitterName, setSubmitterName] = useState('');
  const [contact, setContact] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [evidenceQuote, setEvidenceQuote] = useState('');
  const [isoDate, setIsoDate] = useState(new Date().toISOString().slice(0, 10));
  const [academicYear, setAcademicYear] = useState<string>(ACADEMIC_YEARS[0] || '2025–26');
  const [term, setTerm] = useState<AcademicTerm>('Term 2');
  const [month, setMonth] = useState('December');
  const [stream, setStream] = useState<ActivityStream>('Co-Academics');
  const [wing, setWing] = useState<ClassWing>('Whole School Community');
  const [values, setValues] = useState<CharacterValueId[]>([]);
  const [targetAlbumId, setTargetAlbumId] = useState<string>(
    initialAlbumId || albums[0]?.id || ''
  );
  const [photos, setPhotos] = useState<StoryPhoto[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setKind(initialKind);
      setTargetAlbumId(initialAlbumId || albums[0]?.id || '');
      setErrors({});
      setServerError(null);
      setSubmittedSuccess(false);
    }
  }, [isOpen, initialKind, initialAlbumId, albums]);

  if (!isOpen) return null;

  const toggleValue = (val: CharacterValueId) => {
    setValues((prev) => {
      if (prev.includes(val)) {
        return prev.filter((v) => v !== val);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), val];
      }
      return [...prev, val];
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 10 - photos.length);
    const chosen = files.slice(0, remainingSlots);

    const readPromises = chosen.map(
      (file, idx) =>
        new Promise<StoryPhoto | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = typeof reader.result === 'string' ? reader.result : '';
            if (!result) {
              resolve(null);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '');
            resolve({
              id: `upload-${Date.now()}-${idx}`,
              url: result,
              title: baseName,
              caption: '',
              alt: baseName,
            });
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
    );

    const loaded = (await Promise.all(readPromises)).filter(
      (p): p is StoryPhoto => p !== null
    );
    setPhotos((prev) => [...prev, ...loaded].slice(0, 10));
    e.target.value = '';
  };

  const handleAddSamplePhoto = (sample: { label: string; url: string; alt: string }) => {
    if (photos.length >= 10) return;
    setPhotos((prev) => [
      ...prev,
      {
        id: `sample-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: sample.url,
        title: sample.label,
        caption: sample.alt,
        alt: sample.alt,
      },
    ]);
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleDateChange = (nextIso: string) => {
    setIsoDate(nextIso);
    const formatted = formatReadableDate(nextIso);
    if (formatted.month) setMonth(formatted.month);
    if (formatted.academicYear) setAcademicYear(formatted.academicYear);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const validation = validateSubmissionDraft({
      kind,
      submitterName,
      contact,
      title,
      caption,
      evidenceQuote,
      values,
      photos,
      targetAlbumId: kind === 'album' ? targetAlbumId : undefined,
    });

    if (!validation.valid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          submitterName,
          contact,
          title,
          caption,
          evidenceQuote,
          isoDate,
          academicYear,
          term,
          month,
          stream,
          wing,
          values,
          targetAlbumId: kind === 'album' ? targetAlbumId : undefined,
          photos,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.errors) setErrors(data.errors);
        setServerError(data.error || 'Could not submit request.');
        return;
      }
      setSubmittedSuccess(true);
      onSubmitted(data.pendingCount ?? 1);
      setSubmitterName('');
      setContact('');
      setTitle('');
      setCaption('');
      setEvidenceQuote('');
      setValues([]);
      setPhotos([]);
    } catch {
      setServerError('Network error while sending submission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send Story or Album Pictures"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-3 sm:p-5"
    >
      <div className="bg-white rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#1B2A49]/10 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">
              Community Contribution · Pending Admin Approval
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
              Send Story or Album Pictures
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#1B2A49]/60 hover:text-[#1B2A49] hover:bg-[#FDFBF7]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {submittedSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-semibold text-[#1B2A49]">
                  Sent for Admin Review
                </h3>
                <p className="text-sm text-[#1B2A49]/70 max-w-md mx-auto">
                  Thank you for contributing to Sai Anandam School Photo. Once reviewed by the School Administration for consent and clarity, it will appear in the gallery.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittedSuccess(false)}
                  className="px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7]"
                >
                  Send Another
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Mode Toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10">
                <button
                  type="button"
                  onClick={() => setKind('story')}
                  className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    kind === 'story'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Story Request</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKind('album')}
                  className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    kind === 'album'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Album Pictures Request</span>
                </button>
              </div>

              {serverError && (
                <p
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
                >
                  {serverError}
                </p>
              )}

              {/* Submitter Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="sub-name"
                    className="block text-xs font-medium text-[#1B2A49] mb-1"
                  >
                    Your Name *
                  </label>
                  <input
                    id="sub-name"
                    type="text"
                    value={submitterName}
                    onChange={(e) => setSubmitterName(e.target.value)}
                    placeholder="Parent, Student, or Teacher name"
                    className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                  />
                  {errors.submitterName && (
                    <p className="mt-1 text-[11px] text-[#B91C1C]">
                      {errors.submitterName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sub-contact"
                    className="block text-xs font-medium text-[#1B2A49] mb-1"
                  >
                    Email or Phone Number *
                  </label>
                  <input
                    id="sub-contact"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Email or 10-digit phone"
                    className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                  />
                  {errors.contact && (
                    <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.contact}</p>
                  )}
                </div>
              </div>

              {kind === 'album' ? (
                <>
                  <div>
                    <label
                      htmlFor="sub-album"
                      className="block text-xs font-medium text-[#1B2A49] mb-1"
                    >
                      Target Photo Album *
                    </label>
                    <select
                      id="sub-album"
                      value={targetAlbumId}
                      onChange={(e) => setTargetAlbumId(e.target.value)}
                      className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/15 bg-white focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                    >
                      {albums.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.title} ({a.term})
                        </option>
                      ))}
                    </select>
                    {errors.targetAlbumId && (
                      <p className="mt-1 text-[11px] text-[#B91C1C]">
                        {errors.targetAlbumId}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="sub-album-note"
                      className="block text-xs font-medium text-[#1B2A49] mb-1"
                    >
                      Optional Note for Admin
                    </label>
                    <input
                      id="sub-album-note"
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Brief context for these album photographs..."
                      className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                    />
                  </div>
                </>
              ) : (
                <>
                  {/* Story Title */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="sub-title"
                        className="text-xs font-medium text-[#1B2A49]"
                      >
                        Story / Event Title *
                      </label>
                      <span className="text-[11px] text-[#1B2A49]/50 tabular-nums">
                        {title.length}/80
                      </span>
                    </div>
                    <input
                      id="sub-title"
                      type="text"
                      maxLength={80}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Grade 5 Morning Plantation & Eco Pledge"
                      className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                    />
                    {errors.title && (
                      <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.title}</p>
                    )}
                  </div>

                  {/* Emotion & Story Caption */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="sub-caption"
                        className="text-xs font-medium text-[#1B2A49]"
                      >
                        Emotion &amp; Story Caption *
                      </label>
                      <span className="text-[11px] text-[#1B2A49]/50 tabular-nums">
                        {caption.length}/220
                      </span>
                    </div>
                    <textarea
                      id="sub-caption"
                      rows={2}
                      maxLength={220}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Share the memorable moment captured in these photographs..."
                      className="w-full p-3 text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                    />
                    {errors.caption && (
                      <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.caption}</p>
                    )}
                  </div>

                  {/* Learning & Character Evidence */}
                  <div>
                    <label
                      htmlFor="sub-evidence"
                      className="block text-xs font-medium text-[#1B2A49] mb-1"
                    >
                      Learning &amp; Character Evidence *
                    </label>
                    <textarea
                      id="sub-evidence"
                      rows={2}
                      value={evidenceQuote}
                      onChange={(e) => setEvidenceQuote(e.target.value)}
                      placeholder="What did students learn, practice, or demonstrate?"
                      className="w-full p-3 text-xs rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                    />
                    {errors.evidenceQuote && (
                      <p className="mt-1 text-[11px] text-[#B91C1C]">
                        {errors.evidenceQuote}
                      </p>
                    )}
                  </div>

                  {/* Date / Term / Month / Stream */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label
                        htmlFor="sub-date"
                        className="block text-xs font-medium text-[#1B2A49] mb-1"
                      >
                        Event Date
                      </label>
                      <input
                        id="sub-date"
                        type="date"
                        value={isoDate}
                        onChange={(e) => handleDateChange(e.target.value)}
                        className="w-full h-10 px-2.5 text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="sub-term"
                        className="block text-xs font-medium text-[#1B2A49] mb-1"
                      >
                        Term
                      </label>
                      <select
                        id="sub-term"
                        value={term}
                        onChange={(e) => setTerm(e.target.value as AcademicTerm)}
                        className="w-full h-10 px-2.5 text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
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
                        htmlFor="sub-month"
                        className="block text-xs font-medium text-[#1B2A49] mb-1"
                      >
                        Month
                      </label>
                      <select
                        id="sub-month"
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                        className="w-full h-10 px-2.5 text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
                      >
                        {ACADEMIC_MONTHS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="sub-stream"
                        className="block text-xs font-medium text-[#1B2A49] mb-1"
                      >
                        Stream
                      </label>
                      <select
                        id="sub-stream"
                        value={stream}
                        onChange={(e) => setStream(e.target.value as ActivityStream)}
                        className="w-full h-10 px-2.5 text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
                      >
                        {ACTIVITY_STREAMS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Academic Year + Class / Wing */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="sub-year"
                        className="block text-xs font-medium text-[#1B2A49] mb-1"
                      >
                        Academic Year
                      </label>
                      <select
                        id="sub-year"
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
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
                        htmlFor="sub-wing"
                        className="block text-xs font-medium text-[#1B2A49] mb-1"
                      >
                        Class / Wing
                      </label>
                      <select
                        id="sub-wing"
                        value={wing}
                        onChange={(e) => setWing(e.target.value as ClassWing)}
                        className="w-full h-10 px-3 text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
                      >
                        {CLASS_WINGS.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Character Values */}
                  <div>
                    <p className="text-xs font-medium text-[#1B2A49] mb-2">
                      Select 1–3 Character Values *
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {CHARACTER_VALUES.map((val) => {
                        const selected = values.includes(val.id);
                        return (
                          <button
                            key={val.id}
                            type="button"
                            onClick={() => toggleValue(val.id)}
                            aria-pressed={selected}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              selected
                                ? 'bg-[#1B2A49] text-white border-[#1B2A49]'
                                : 'bg-white text-[#1B2A49]/80 border-[#1B2A49]/15 hover:border-[#1B2A49]/40'
                            }`}
                          >
                            {val.id}
                          </button>
                        );
                      })}
                    </div>
                    {errors.values && (
                      <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.values}</p>
                    )}
                  </div>
                </>
              )}

              {/* Photographs Upload & Campus Quick-Select */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#1B2A49]">
                    Photographs ({photos.length}/10) *
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photos</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Quick Attach Campus Library Shots */}
                <div className="space-y-1.5">
                  <p className="text-[11px] text-[#1B2A49]/60">
                    Or attach verified campus photographs:
                  </p>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {SAMPLE_LIBRARY_PHOTOS.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => handleAddSamplePhoto(sample)}
                        className="shrink-0 flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-lg border border-[#1B2A49]/12 bg-[#FDFBF7] hover:border-[#0F766E] text-[11px] font-medium text-[#1B2A49]"
                      >
                        <SafeImage
                          src={sample.url}
                          alt={sample.alt}
                          className="w-7 h-7 rounded object-cover"
                        />
                        <span>+ {sample.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative aspect-square rounded-lg overflow-hidden border border-[#1B2A49]/15 bg-[#EAE1D2]"
                      >
                        <SafeImage
                          src={photo.url}
                          alt={photo.alt}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(photo.id)}
                          aria-label={`Remove ${photo.caption || 'photo'}`}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#1B2A49]/80 text-white flex items-center justify-center hover:bg-[#991B1B]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {errors.photos && (
                  <p className="text-[11px] text-[#B91C1C]">{errors.photos}</p>
                )}
              </div>

              <div className="pt-3 border-t border-[#1B2A49]/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send for Admin Approval'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
