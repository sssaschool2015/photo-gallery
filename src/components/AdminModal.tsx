import React, { useEffect, useState } from 'react';
import {
  Check,
  LogOut,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { PendingSubmission, Story } from '../types/gallery';
import { SafeImage, SchoolLogo } from './SchoolLogo';

interface AdminModalProps {
  isOpen: boolean;
  isAuthenticated: boolean;
  needsSetup: boolean;
  signedInAdminId: string | null;
  submissions: PendingSubmission[];
  stories: Story[];
  onClose: () => void;
  onClaimAdmin: (
    adminId: string,
    password: string
  ) => Promise<{ ok: true; adminId: string } | { ok: false; error: string }>;
  onLoginAdmin: (
    adminId: string,
    password: string
  ) => Promise<{ ok: true; adminId: string } | { ok: false; error: string }>;
  onLoggedOut: () => void;
  onApproveSubmission: (id: string) => void;
  onRejectSubmission: (id: string) => void;
  onDeleteStory: (id: string) => void;
}

export function AdminModal({
  isOpen,
  isAuthenticated,
  needsSetup,
  signedInAdminId,
  submissions,
  stories,
  onClose,
  onClaimAdmin,
  onLoginAdmin,
  onLoggedOut,
  onApproveSubmission,
  onRejectSubmission,
  onDeleteStory,
}: AdminModalProps) {
  const [adminIdInput, setAdminIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [activeAdminTab, setActiveAdminTab] = useState<'queue' | 'stories'>('queue');

  useEffect(() => {
    if (isOpen) {
      setAuthError(null);
      setPasswordInput('');
      setConfirmPasswordInput('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClaimSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const result = await onClaimAdmin(adminIdInput, passwordInput);
      if (!result.ok) {
        setAuthError(result.error);
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      onClose();
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const result = await onLoginAdmin(adminIdInput, passwordInput);
      if (!result.ok) {
        setAuthError(result.error);
        return;
      }
      setPasswordInput('');
      onClose();
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    onLoggedOut();
    onClose();
  };

  const pendingItems = submissions.filter((s) => s.status === 'pending');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="School Administration Portal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-0 sm:p-5"
    >
      <div
        className={`bg-white rounded-t-3xl sm:rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full ${
          isAuthenticated ? 'max-w-3xl' : 'max-w-md'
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
              className="w-10 h-10 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#1B2A49]/65 hover:text-[#1B2A49] hover:bg-[#FDFBF7]"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto">
          {!isAuthenticated ? (
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <SchoolLogo className="w-12 h-12 mx-auto" />
                <h2 className="font-display text-3xl font-semibold text-[#1B2A49]">
                  {needsSetup ? 'Set Up School Admin' : 'Admin Sign In'}
                </h2>
                <p className="text-xs sm:text-sm text-[#1B2A49]/65 max-w-xs mx-auto leading-relaxed">
                  {needsSetup
                    ? 'Create a local Admin ID and password on this device to review submissions and edit albums, themes, and covers.'
                    : 'Enter your Admin ID and password to manage submissions, albums, themes, and cover photos.'}
                </p>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
                >
                  {authError}
                </p>
              )}

              <form
                onSubmit={needsSetup ? handleClaimSetup : handleLogin}
                className="space-y-3.5"
              >
                <div>
                  <label
                    htmlFor="admin-id-input"
                    className="block text-xs font-medium text-[#1B2A49] mb-1"
                  >
                    Admin ID
                  </label>
                  <input
                    id="admin-id-input"
                    type="text"
                    required
                    value={adminIdInput}
                    onChange={(e) => setAdminIdInput(e.target.value)}
                    placeholder={
                      needsSetup ? 'Choose an Admin ID (min 3 chars)' : 'Enter Admin ID'
                    }
                    className="w-full h-11 px-3.5 text-base sm:text-sm rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-pw-input"
                    className="block text-xs font-medium text-[#1B2A49] mb-1"
                  >
                    Password
                  </label>
                  <input
                    id="admin-pw-input"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={
                      needsSetup ? 'Create password (min 6 chars)' : 'Enter Password'
                    }
                    className="w-full h-11 px-3.5 text-base sm:text-sm rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                  />
                </div>

                {needsSetup && (
                  <div>
                    <label
                      htmlFor="admin-pw-confirm"
                      className="block text-xs font-medium text-[#1B2A49] mb-1"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="admin-pw-confirm"
                      type="password"
                      required
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full h-11 px-3.5 text-base sm:text-sm rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-12 sm:h-11 rounded-xl bg-[#1B2A49] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#273B63] transition-colors disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4 text-[#F5A623]" />
                  <span>
                    {authSubmitting
                      ? 'Please wait...'
                      : needsSetup
                      ? 'Claim & Sign In as Admin'
                      : 'Sign In as Admin'}
                  </span>
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Signed In Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1B2A49]/10">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                    Moderation &amp; Publishing Console
                  </h2>
                  <p className="text-xs text-[#1B2A49]/60">
                    Signed in as{' '}
                    <strong className="text-[#1B2A49]">
                      {signedInAdminId || 'Admin'}
                    </strong>{' '}
                    (saved on this device)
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
              <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10">
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('queue')}
                  className={`min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    activeAdminTab === 'queue'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Pending ({pendingItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('stories')}
                  className={`min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    activeAdminTab === 'stories'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Stories ({stories.length})
                </button>
              </div>

              {activeAdminTab === 'queue' ? (
                pendingItems.length === 0 ? (
                  <div className="rounded-xl bg-[#FDFBF7] border border-[#1B2A49]/10 p-8 text-center space-y-1.5">
                    <p className="font-display text-xl font-semibold text-[#1B2A49]">
                      Approval queue is clear
                    </p>
                    <p className="text-xs text-[#1B2A49]/60">
                      New parent or teacher story and album requests will appear here for parental consent verification.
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
                              {sub.kind === 'album'
                                ? 'Album Pictures Request'
                                : 'Story Request'}{' '}
                              · {sub.term} · {sub.stream}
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
                              onClick={() => onApproveSubmission(sub.id)}
                              className="inline-flex items-center justify-center gap-1 min-h-[42px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59]"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          </div>
                        </div>

                        {sub.caption && (
                          <p className="text-xs text-[#1B2A49]/80">{sub.caption}</p>
                        )}
                        {sub.evidenceQuote && (
                          <p className="text-xs italic text-[#1B2A49]/70">
                            “{sub.evidenceQuote}”
                          </p>
                        )}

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
                )
              ) : (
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
                            {story.dateLabel} · {story.term} · {story.authorName}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteStory(story.id)}
                        aria-label={`Remove story ${story.title}`}
                        className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-[#1B2A49]/15 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
