import React, { useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  LogOut,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { Album, PendingSubmission, Story } from '../types/gallery';
import { SafeImage, SchoolLogo } from './SchoolLogo';

interface AdminModalProps {
  isOpen: boolean;
  isHostConfigured: boolean;
  isHostSignedIn: boolean;
  hostId: string | null;
  submissions: PendingSubmission[];
  stories: Story[];
  albums: Album[];
  onClose: () => void;
  onSetupHost: (
    id: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignIn: (
    id: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignOut: () => void;
  onApproveSubmission: (sub: PendingSubmission) => Promise<void>;
  onRejectSubmission: (id: string) => Promise<void>;
  onEditStory: (story: Story) => void;
  onNewStory: () => void;
  onDeleteStory: (id: string) => Promise<void>;
  onEditAlbum: (album: Album) => void;
  onNewAlbum: () => void;
  onDeleteAlbum: (id: string) => Promise<void>;
}

export function AdminModal({
  isOpen,
  isHostConfigured,
  isHostSignedIn,
  hostId,
  submissions,
  stories,
  albums,
  onClose,
  onSetupHost,
  onSignIn,
  onSignOut,
  onApproveSubmission,
  onRejectSubmission,
  onEditStory,
  onNewStory,
  onDeleteStory,
  onEditAlbum,
  onNewAlbum,
  onDeleteAlbum,
}: AdminModalProps) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeAdminTab, setActiveAdminTab] = useState<'queue' | 'stories' | 'albums'>('queue');

  if (!isOpen) return null;

  const pendingItems = submissions.filter((s) => s.status === 'pending');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!isHostConfigured) {
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
      setBusy(true);
      try {
        const result = await onSetupHost(loginId, password);
        if (!result.ok) {
          setAuthError(result.error);
        } else {
          setPassword('');
          setConfirmPassword('');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!loginId.trim()) {
      setAuthError('Please enter your Host ID.');
      return;
    }
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }

    setBusy(true);
    try {
      const result = await onSignIn(loginId, password);
      if (!result.ok) {
        setAuthError(result.error);
      } else {
        setPassword('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    onSignOut();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="School Administration Portal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div
        className={`bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full ${
          isHostSignedIn ? 'max-w-3xl' : 'max-w-md'
        } max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden pb-safe`}
      >
        <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3 border-b border-[#1B2A49]/10">
          <div className="w-10 h-1.5 rounded-full bg-[#1B2A49]/15 mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
              <ShieldCheck className="w-4 h-4" />
              <span>School Administration Portal</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close administration dialog"
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49]"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {authError && (
            <p
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
            >
              {authError}
            </p>
          )}

          {!isHostSignedIn ? (
            <form onSubmit={handleSubmit} className="space-y-4 py-1" noValidate>
              <div className="text-center space-y-1.5">
                <SchoolLogo className="w-12 h-12 mx-auto" />
                <h2 className="font-display text-3xl font-semibold text-[#1B2A49]">
                  {isHostConfigured ? 'Host Sign In' : 'Set Host Login'}
                </h2>
                <p className="text-xs sm:text-sm text-[#1B2A49]/65 max-w-xs mx-auto leading-relaxed">
                  {isHostConfigured
                    ? 'Enter your Host ID and password to manage stories, albums, themes, and photos.'
                    : 'Choose a Host ID and password for this device. No email or verification needed.'}
                </p>
              </div>

              <div className="space-y-3 text-left">
                <div>
                  <label
                    htmlFor="host-login-id"
                    className="block text-xs font-medium text-[#1B2A49] mb-1"
                  >
                    Host ID
                  </label>
                  <input
                    id="host-login-id"
                    type="text"
                    autoComplete="username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="Enter Host ID"
                    className="w-full h-11 px-3.5 text-base sm:text-sm rounded-xl border border-[#1B2A49]/20 bg-[#FDFBF7] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40 focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-login-password"
                    className="block text-xs font-medium text-[#1B2A49] mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="host-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isHostConfigured ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isHostConfigured ? 'Enter password' : 'At least 6 characters'}
                      className="w-full h-11 pl-3.5 pr-11 text-base sm:text-sm rounded-xl border border-[#1B2A49]/20 bg-[#FDFBF7] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40 focus:border-[#0F766E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#1B2A49]/60 hover:text-[#1B2A49]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {!isHostConfigured && (
                  <div>
                    <label
                      htmlFor="host-confirm-password"
                      className="block text-xs font-medium text-[#1B2A49] mb-1"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="host-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full h-11 px-3.5 text-base sm:text-sm rounded-xl border border-[#1B2A49]/20 bg-[#FDFBF7] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40 focus:border-[#0F766E]"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-12 rounded-xl bg-[#1B2A49] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#273B63] transition-colors disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4 text-[#F5A623]" />
                <span>
                  {busy
                    ? 'Please wait...'
                    : isHostConfigured
                      ? 'Sign In'
                      : 'Save & Enter Host Mode'}
                </span>
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Signed In Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1B2A49]/10">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                    Visitor Requests &amp; Library
                  </h2>
                  <p className="text-xs text-[#1B2A49]/60">
                    Review visitor submissions or manage items · Host: <strong className="text-[#1B2A49]">{hostId || 'Host'}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10">
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('queue')}
                  className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    activeAdminTab === 'queue'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Requests ({pendingItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('stories')}
                  className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    activeAdminTab === 'stories'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Stories ({stories.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('albums')}
                  className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    activeAdminTab === 'albums'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Albums ({albums.length})
                </button>
              </div>

              {activeAdminTab === 'queue' &&
                (pendingItems.length === 0 ? (
                  <div className="rounded-xl bg-[#FDFBF7] border border-[#1B2A49]/10 p-8 text-center space-y-1.5">
                    <p className="font-display text-xl font-semibold text-[#1B2A49]">
                      Approval queue is clear
                    </p>
                    <p className="text-xs text-[#1B2A49]/60">
                      New community story and album requests appear here for host review.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingItems.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-xl border border-[#1B2A49]/12 bg-[#FDFBF7]/70 p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-[#0F766E] font-semibold">
                              {sub.kind === 'album' ? 'Album Photos Request' : 'Story Request'} ·{' '}
                              {sub.term} · {sub.stream}
                            </p>
                            <h3 className="font-display text-xl font-semibold text-[#1B2A49]">
                              {sub.title}
                            </h3>
                            <p className="text-xs text-[#1B2A49]/65 break-words">
                              Submitted by {sub.submitterName} ({sub.contact})
                            </p>
                          </div>
                          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onRejectSubmission(sub.id)}
                              className="inline-flex items-center justify-center gap-1 min-h-[42px] sm:min-h-0 px-3 py-1.5 rounded-lg border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onApproveSubmission(sub)}
                              className="inline-flex items-center justify-center gap-1 min-h-[42px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59]"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          </div>
                        </div>
                        {sub.caption && <p className="text-xs text-[#1B2A49]/80">{sub.caption}</p>}
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                          {sub.photos.map((p) => (
                            <SafeImage
                              key={p.id}
                              src={p.url}
                              alt={p.alt}
                              className="w-16 h-16 rounded-lg object-cover border border-[#1B2A49]/10 shrink-0"
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}

              {activeAdminTab === 'stories' && (
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNewStory();
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59]"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>New Story</span>
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {stories.map((story) => (
                      <div
                        key={story.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#1B2A49]/10 p-3 bg-[#FDFBF7]/50"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {story.photos[0] && (
                            <SafeImage
                              src={story.photos[0].url}
                              alt={story.title}
                              className="w-12 h-12 rounded-lg object-cover shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1B2A49] truncate">
                              {story.title}
                            </p>
                            <p className="text-xs text-[#1B2A49]/60 truncate">
                              {story.dateLabel} · {story.term} · {story.photos.length} photos
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditStory(story);
                            }}
                            aria-label={`Edit story ${story.title}`}
                            className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-[#1B2A49]/15 bg-white text-xs font-semibold text-[#1B2A49]"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#0F766E]" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStory(story.id)}
                            aria-label={`Remove story ${story.title}`}
                            className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-[#1B2A49]/15 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeAdminTab === 'albums' && (
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNewAlbum();
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59]"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>New Album</span>
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {albums.map((alb) => (
                      <div
                        key={alb.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#1B2A49]/10 p-3 bg-[#FDFBF7]/50"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeImage
                            src={alb.coverUrl}
                            alt={alb.title}
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1B2A49] truncate">
                              {alb.title}
                            </p>
                            <p className="text-xs text-[#1B2A49]/60 truncate">
                              {alb.theme} · {alb.academicYear} · {alb.photos.length} photos
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditAlbum(alb);
                            }}
                            aria-label={`Edit album ${alb.title}`}
                            className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-[#1B2A49]/15 bg-white text-xs font-semibold text-[#1B2A49]"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#0F766E]" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAlbum(alb.id)}
                            aria-label={`Remove album ${alb.title}`}
                            className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-[#1B2A49]/15 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
