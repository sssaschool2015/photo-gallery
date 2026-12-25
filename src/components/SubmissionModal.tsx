import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldCheck,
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
  CharacterValueId,
  ClassWing,
  StoryPhoto,
  SubmissionKind,
} from '../types/gallery';
import { isSafeCloudUrl, sanitizeFirestoreId } from '../utils/firestorePayloads';
import { formatReadableDate, validateSubmissionDraft } from '../utils/galleryLogic';
import { type CreateSubmissionDraft, uploadGalleryImage } from '../services/galleryService';
import { SafeImage } from './SchoolLogo';

interface SubmissionModalProps {
  isOpen: boolean;
  initialKind: SubmissionKind;
  initialAlbumId?: string;
  albums: Album[];
  isSignedIn: boolean;
  isEmailVerified: boolean;
  userEmail: string | null;
  onPasswordSignIn: (
    id: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onRegisterAccount: (
    email: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onResendVerification: () => Promise<{ ok: true } | { ok: false; error: string }>;
  onRefreshVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
  onSubmitCloud: (draft: CreateSubmissionDraft) => Promise<void>;
}

export function SubmissionModal({
  isOpen,
  initialKind,
  initialAlbumId,
  albums,
  isSignedIn,
  isEmailVerified,
  userEmail,
  onPasswordSignIn,
  onRegisterAccount,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onClose,
  onSubmitCloud,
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
  const [targetAlbumId, setTargetAlbumId] = useState<string>(initialAlbumId || albums[0]?.id || '');
  const [photos, setPhotos] = useState<StoryPhoto[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authId, setAuthId] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setKind(initialKind);
      setTargetAlbumId(initialAlbumId || albums[0]?.id || '');
      if (userEmail && !contact) setContact(userEmail);
      setErrors({});
      setFormError(null);
      setAuthInfo(null);
      setSubmittedSuccess(false);
    }
  }, [isOpen, initialKind, initialAlbumId, albums, userEmail]);

  if (!isOpen) return null;

  const toggleValue = (val: CharacterValueId) => {
    setValues((prev) => {
      if (prev.includes(val)) return prev.filter((v) => v !== val);
      if (prev.length >= 3) return [...prev.slice(1), val];
      return [...prev, val];
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setFormError(null);
    setUploading(true);
    try {
      const remainingSlots = Math.max(0, 10 - photos.length);
      const chosen = files.slice(0, remainingSlots);
      const uploaded: StoryPhoto[] = [];
      for (let i = 0; i < chosen.length; i += 1) {
        const res = await uploadGalleryImage(chosen[i], 'submissions');
        if (!res.ok) {
          setFormError(res.error);
          break;
        }
        const baseName = chosen[i].name.replace(/\.[^.]+$/, '');
        uploaded.push({
          id: sanitizeFirestoreId(`up-${Date.now()}-${i}`, 'photo'),
          url: res.url,
          title: baseName.slice(0, 80),
          caption: '',
          alt: baseName.slice(0, 120),
        });
      }
      if (uploaded.length > 0) {
        setPhotos((prev) => [...prev, ...uploaded].slice(0, 10));
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddUrlPhoto = () => {
    if (!isSafeCloudUrl(photoUrlInput)) {
      setFormError('Please enter a valid https:// image URL.');
      return;
    }
    if (photos.length >= 10) return;
    setFormError(null);
    setPhotos((prev) => [
      ...prev,
      {
        id: sanitizeFirestoreId(`url-${Date.now()}`, 'photo'),
        url: photoUrlInput.trim(),
        title: `Shared Photo ${prev.length + 1}`,
        caption: '',
        alt: title || 'Submitted school photograph',
      },
    ]);
    setPhotoUrlInput('');
  };

  const handleAddSamplePhoto = (sample: { label: string; url: string; alt: string }) => {
    if (photos.length >= 10) return;
    setPhotos((prev) => [
      ...prev,
      {
        id: sanitizeFirestoreId(`sample-${Date.now()}-${prev.length}`, 'photo'),
        url: sample.url,
        title: sample.label,
        caption: sample.alt,
        alt: sample.alt,
      },
    ]);
  };

  const handleDateChange = (nextIso: string) => {
    setIsoDate(nextIso);
    const formatted = formatReadableDate(nextIso);
    if (formatted.month) setMonth(formatted.month);
    if (formatted.academicYear) setAcademicYear(formatted.academicYear);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setAuthInfo(null);
    setAuthBusy(true);
    try {
      const res =
        authMode === 'signin'
          ? await onPasswordSignIn(authId, authPassword)
          : await onRegisterAccount(authId, authPassword);
      if (!res.ok) {
        setFormError(res.error);
      } else {
        setAuthPassword('');
        if (authMode === 'signup') {
          setAuthInfo('Account created. Check your inbox to verify your email.');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResend = async () => {
    setFormError(null);
    setAuthInfo(null);
    setAuthBusy(true);
    try {
      const res = await onResendVerification();
      if (!res.ok) setFormError(res.error);
      else setAuthInfo(`Verification link sent to ${userEmail}.`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRefreshVerified = async () => {
    setFormError(null);
    setAuthInfo(null);
    setAuthBusy(true);
    try {
      const verified = await onRefreshVerification();
      if (!verified) {
        setAuthInfo('Not verified yet. Click the link in your email inbox, then refresh.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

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
      const targetAlbum = albums.find((a) => a.id === targetAlbumId);
      await onSubmitCloud({
        kind,
        submitterName: submitterName.trim(),
        contact: contact.trim(),
        title:
          kind === 'album'
            ? targetAlbum?.title || 'Album Photo Contribution'
            : title.trim(),
        caption: caption.trim(),
        evidenceQuote: evidenceQuote.trim(),
        isoDate,
        academicYear,
        term,
        month,
        stream,
        wing,
        values,
        targetAlbumId: kind === 'album' ? targetAlbumId : undefined,
        photos,
      });

      setSubmittedSuccess(true);
      setSubmitterName('');
      setTitle('');
      setCaption('');
      setEvidenceQuote('');
      setValues([]);
      setPhotos([]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send submission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send Story or Album Pictures"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full max-w-2xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden pb-safe">
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#0F766E]">
                Community Contribution · Reviewed by School Host
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
                Send Story or Album Pictures
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close submission dialog"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] shrink-0"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {!isSignedIn ? (
            <form onSubmit={handleAuthSubmit} className="py-2 space-y-4 max-w-md mx-auto" noValidate>
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 rounded-full bg-[#FAF6EE] text-[#1B2A49] flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6 text-[#0F766E]" />
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#1B2A49]">
                  {authMode === 'signin' ? 'Sign In to Submit' : 'Create Contributor Account'}
                </h3>
                <p className="text-xs sm:text-sm text-[#1B2A49]/70">
                  For child-first safety, sign in with your ID or email and password before sending photos for review.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    setFormError(null);
                    setAuthInfo(null);
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    authMode === 'signin'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setFormError(null);
                    setAuthInfo(null);
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    authMode === 'signup'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
                >
                  {formError}
                </p>
              )}

              {authInfo && (
                <p
                  role="status"
                  className="px-3.5 py-2.5 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] text-xs font-medium text-[#0F766E]"
                >
                  {authInfo}
                </p>
              )}

              <div className="space-y-3">
                <div>
                  <label htmlFor="sub-auth-id" className="block text-xs font-medium text-[#1B2A49] mb-1">
                    {authMode === 'signin' ? 'ID or Email Address' : 'Email Address'}
                  </label>
                  <input
                    id="sub-auth-id"
                    type={authMode === 'signin' ? 'text' : 'email'}
                    autoComplete="username"
                    value={authId}
                    onChange={(e) => setAuthId(e.target.value)}
                    placeholder={authMode === 'signin' ? 'Enter ID or email' : 'parent@example.com'}
                    className="w-full h-11 px-3.5 text-base sm:text-sm rounded-xl border border-[#1B2A49]/20 bg-[#FDFBF7]"
                  />
                </div>
                <div>
                  <label htmlFor="sub-auth-password" className="block text-xs font-medium text-[#1B2A49] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="sub-auth-password"
                      type={showAuthPassword ? 'text' : 'password'}
                      autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder={authMode === 'signin' ? 'Enter password' : 'At least 6 characters'}
                      className="w-full h-11 pl-3.5 pr-11 text-base sm:text-sm rounded-xl border border-[#1B2A49]/20 bg-[#FDFBF7]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAuthPassword((prev) => !prev)}
                      aria-label={showAuthPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#1B2A49]/60 hover:text-[#1B2A49]"
                    >
                      {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-12 rounded-xl bg-[#1B2A49] text-white text-sm font-semibold hover:bg-[#273B63] disabled:opacity-60"
              >
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          ) : !isEmailVerified ? (
            <div className="py-6 text-center space-y-4 max-w-md mx-auto">
              <div className="w-12 h-12 rounded-full bg-[#FAF6EE] flex items-center justify-center mx-auto">
                <MailCheck className="w-6 h-6 text-[#0F766E]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-semibold text-[#1B2A49]">
                  Verify Your Email
                </h3>
                <p className="text-xs sm:text-sm text-[#1B2A49]/70">
                  Signed in as <strong className="text-[#1B2A49]">{userEmail}</strong>. Please verify your email address before submitting photos.
                </p>
              </div>
              {formError && <p role="alert" className="text-xs font-medium text-[#991B1B]">{formError}</p>}
              {authInfo && <p role="status" className="text-xs font-medium text-[#0F766E]">{authInfo}</p>}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleResend}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59] disabled:opacity-60"
                >
                  <MailCheck className="w-4 h-4" />
                  <span>Send Verification Email</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleRefreshVerified}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7] disabled:opacity-60"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>I&apos;ve Verified</span>
                </button>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#1B2A49]/65 hover:text-[#1B2A49]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : submittedSuccess ? (
            <div className="py-6 sm:py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-semibold text-[#1B2A49]">
                  Sent for Host Approval
                </h3>
                <p className="text-sm text-[#1B2A49]/70 max-w-md mx-auto">
                  Your submission is safely stored in the cloud approval queue. Once the school host verifies parental consent, it will appear live in the gallery for everyone.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittedSuccess(false)}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49]"
                >
                  Send Another
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10">
                <button
                  type="button"
                  onClick={() => setKind('story')}
                  className={`inline-flex items-center justify-center gap-2 min-h-[42px] py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    kind === 'story' ? 'bg-[#1B2A49] text-white' : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Story Request</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKind('album')}
                  className={`inline-flex items-center justify-center gap-2 min-h-[42px] py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    kind === 'album' ? 'bg-[#1B2A49] text-white' : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Album Photos</span>
                </button>
              </div>

              {formError && (
                <p role="alert" className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="sub-name" className="block text-xs font-medium text-[#1B2A49] mb-1">
                    Your Name *
                  </label>
                  <input
                    id="sub-name"
                    type="text"
                    value={submitterName}
                    onChange={(e) => setSubmitterName(e.target.value)}
                    placeholder="Parent, Student, or Teacher name"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
                  />
                  {errors.submitterName && <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.submitterName}</p>}
                </div>

                <div>
                  <label htmlFor="sub-contact" className="block text-xs font-medium text-[#1B2A49] mb-1">
                    Email or Phone Number *
                  </label>
                  <input
                    id="sub-contact"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Email or 10-digit phone"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
                  />
                  {errors.contact && <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.contact}</p>}
                </div>
              </div>

              {kind === 'album' ? (
                <>
                  <div>
                    <label htmlFor="sub-album" className="block text-xs font-medium text-[#1B2A49] mb-1">
                      Target Photo Album *
                    </label>
                    <select
                      id="sub-album"
                      value={targetAlbumId}
                      onChange={(e) => setTargetAlbumId(e.target.value)}
                      className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white"
                    >
                      {albums.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.title} ({a.term})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sub-album-note" className="block text-xs font-medium text-[#1B2A49] mb-1">
                      Optional Note for Host
                    </label>
                    <input
                      id="sub-album-note"
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Brief context for these album photographs..."
                      className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="sub-title" className="block text-xs font-medium text-[#1B2A49] mb-1">
                      Story / Event Title *
                    </label>
                    <input
                      id="sub-title"
                      type="text"
                      maxLength={80}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Grade 5 Morning Plantation & Eco Pledge"
                      className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
                    />
                    {errors.title && <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.title}</p>}
                  </div>
                  <div>
                    <label htmlFor="sub-caption" className="block text-xs font-medium text-[#1B2A49] mb-1">
                      Emotion &amp; Story Caption *
                    </label>
                    <textarea
                      id="sub-caption"
                      rows={2}
                      maxLength={220}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
                    />
                    {errors.caption && <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.caption}</p>}
                  </div>
                  <div>
                    <label htmlFor="sub-evidence" className="block text-xs font-medium text-[#1B2A49] mb-1">
                      Learning &amp; Character Evidence *
                    </label>
                    <textarea
                      id="sub-evidence"
                      rows={2}
                      value={evidenceQuote}
                      onChange={(e) => setEvidenceQuote(e.target.value)}
                      className="w-full p-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15"
                    />
                    {errors.evidenceQuote && <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.evidenceQuote}</p>}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label htmlFor="sub-date" className="block text-xs font-medium text-[#1B2A49] mb-1">Event Date</label>
                      <input id="sub-date" type="date" value={isoDate} onChange={(e) => handleDateChange(e.target.value)} className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white" />
                    </div>
                    <div>
                      <label htmlFor="sub-term" className="block text-xs font-medium text-[#1B2A49] mb-1">Term</label>
                      <select id="sub-term" value={term} onChange={(e) => setTerm(e.target.value as AcademicTerm)} className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white">
                        {ACADEMIC_TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="sub-month" className="block text-xs font-medium text-[#1B2A49] mb-1">Month</label>
                      <select id="sub-month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white">
                        {ACADEMIC_MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="sub-stream" className="block text-xs font-medium text-[#1B2A49] mb-1">Stream</label>
                      <select id="sub-stream" value={stream} onChange={(e) => setStream(e.target.value as ActivityStream)} className="w-full h-10 px-2 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white">
                        {ACTIVITY_STREAMS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="sub-year" className="block text-xs font-medium text-[#1B2A49] mb-1">Academic Year</label>
                      <select id="sub-year" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="w-full h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white">
                        {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="sub-wing" className="block text-xs font-medium text-[#1B2A49] mb-1">Class / Wing</label>
                      <select id="sub-wing" value={wing} onChange={(e) => setWing(e.target.value as ClassWing)} className="w-full h-10 px-3 text-base sm:text-xs rounded-xl border border-[#1B2A49]/15 bg-white">
                        {CLASS_WINGS.map((w) => <option key={w} value={w}>{w}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#1B2A49] mb-2">Select 1–3 Character Values *</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CHARACTER_VALUES.map((val) => {
                        const selected = values.includes(val.id);
                        return (
                          <button
                            key={val.id}
                            type="button"
                            onClick={() => toggleValue(val.id)}
                            aria-pressed={selected}
                            className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                              selected ? 'bg-[#1B2A49] text-white border-[#1B2A49]' : 'bg-white text-[#1B2A49]/80 border-[#1B2A49]/15'
                            }`}
                          >
                            {val.id}
                          </button>
                        );
                      })}
                    </div>
                    {errors.values && <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.values}</p>}
                  </div>
                </>
              )}

              {/* Photographs */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#1B2A49]">Photographs ({photos.length}/10) *</span>
                  <label className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] cursor-pointer hover:bg-[#F3EBD9]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Photos'}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={uploading} onChange={handleFileChange} className="sr-only" />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Paste image URL"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="Or paste an https:// photo URL..."
                    className="flex-1 min-w-0 h-10 sm:h-9 px-3 text-base sm:text-xs rounded-lg border border-[#1B2A49]/15"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrlPhoto}
                    className="h-10 sm:h-9 px-3 rounded-lg bg-[#1B2A49] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {SAMPLE_LIBRARY_PHOTOS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => handleAddSamplePhoto(sample)}
                      className="shrink-0 flex items-center gap-2 min-h-[38px] pr-2.5 pl-1 py-1 rounded-lg border border-[#1B2A49]/12 bg-[#FDFBF7] hover:border-[#0F766E] text-[11px] font-medium text-[#1B2A49]"
                    >
                      <SafeImage src={sample.url} alt={sample.alt} className="w-7 h-7 rounded object-cover" />
                      <span>+ {sample.label}</span>
                    </button>
                  ))}
                </div>

                {photos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {photos.map((photo) => (
                      <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden border border-[#1B2A49]/15 bg-[#EAE1D2]">
                        <SafeImage src={photo.url} alt={photo.alt} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                          aria-label={`Remove ${photo.title || 'photo'}`}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#1B2A49]/85 text-white flex items-center justify-center hover:bg-[#991B1B]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {errors.photos && <p className="text-[11px] text-[#B91C1C]">{errors.photos}</p>}
              </div>

              <div className="pt-3 border-t border-[#1B2A49]/10 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-5 py-2 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send for Host Approval'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
