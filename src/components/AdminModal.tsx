import React, { useEffect, useState } from 'react';
import {
  Check,
  LogOut,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { Album, PendingSubmission, Story } from '../types/gallery';
import { SafeImage, SchoolLogo } from './SchoolLogo';

interface AdminModalProps {
  isOpen: boolean;
  adminToken: string | null;
  stories: Story[];
  onClose: () => void;
  onAuthenticated: (token: string, adminId: string) => void;
  onLoggedOut: () => void;
  onGalleryUpdated: (payload: {
    stories?: Story[];
    albums?: Album[];
    pendingCount?: number;
  }) => void;
}

export function AdminModal({
  isOpen,
  adminToken,
  stories,
  onClose,
  onAuthenticated,
  onLoggedOut,
  onGalleryUpdated,
}: AdminModalProps) {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [adminIdInput, setAdminIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [submissions, setSubmissions] = useState<PendingSubmission[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [activeAdminTab, setActiveAdminTab] = useState<'queue' | 'stories'>('queue');
  const [signedInAdminId, setSignedInAdminId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAuthError(null);
    setLoadingStatus(true);
    fetch('/api/admin/status', {
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        setNeedsSetup(Boolean(data.needsSetup));
        setSignedInAdminId(data.adminId ?? null);
        if (data.authenticated && adminToken) {
          fetchQueue(adminToken);
        }
      })
      .catch(() => {
        setAuthError('Unable to reach administration service.');
      })
      .finally(() => setLoadingStatus(false));
  }, [isOpen, adminToken]);

  const fetchQueue = async (token: string) => {
    setLoadingQueue(true);
    try {
      const res = await fetch('/api/admin/submissions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
      }
    } finally {
      setLoadingQueue(false);
    }
  };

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
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminIdInput, password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not configure admin account.');
        return;
      }
      setNeedsSetup(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
      onAuthenticated(data.token, data.adminId);
      onClose();
    } catch {
      setAuthError('Network error during setup.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminIdInput, password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Invalid Admin ID or password.');
        return;
      }
      setPasswordInput('');
      onAuthenticated(data.token, data.adminId);
      onClose();
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    onLoggedOut();
    setSubmissions([]);
    onClose();
  };

  const handleApprove = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/submissions/${id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setSubmissions(data.submissions || []);
      onGalleryUpdated({
        stories: data.stories,
        albums: data.albums,
        pendingCount: data.pendingCount,
      });
    }
  };

  const handleReject = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/submissions/${id}/reject`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setSubmissions(data.submissions || []);
      onGalleryUpdated({ pendingCount: data.pendingCount });
    }
  };

  const handleDeleteStory = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/stories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      onGalleryUpdated({ stories: data.stories });
    }
  };

  const pendingItems = submissions.filter((s) => s.status === 'pending');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="School Administration Portal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2A49]/60 backdrop-blur-xs p-3 sm:p-5"
    >
      <div
        className={`bg-white rounded-2xl border border-[#1B2A49]/15 shadow-2xl w-full ${
          adminToken ? 'max-w-3xl' : 'max-w-md'
        } max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="px-6 pt-5 pb-3 flex items-center justify-between border-b border-[#1B2A49]/10">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
            <ShieldCheck className="w-4 h-4" />
            <span>School Administration Portal</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close administration dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#1B2A49]/60 hover:text-[#1B2A49] hover:bg-[#FDFBF7]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {loadingStatus ? (
            <p className="text-center text-sm text-[#1B2A49]/60 py-8">
              Checking administration status...
            </p>
          ) : !adminToken ? (
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <SchoolLogo className="w-12 h-12 mx-auto" />
                <h2 className="font-display text-3xl font-semibold text-[#1B2A49]">
                  {needsSetup ? 'Set Up School Admin' : 'Admin Sign In'}
                </h2>
                <p className="text-xs sm:text-sm text-[#1B2A49]/65 max-w-xs mx-auto leading-relaxed">
                  {needsSetup
                    ? 'Create the initial Admin ID and password to review submissions, publish stories, and manage albums.'
                    : 'Enter your Admin ID and password to review submissions, publish stories, and manage albums.'}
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
                    placeholder={needsSetup ? 'Choose an Admin ID (min 3 chars)' : 'Enter Admin ID'}
                    className="w-full h-11 px-3.5 text-sm rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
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
                    placeholder={needsSetup ? 'Create password (min 6 chars)' : 'Enter Password'}
                    className="w-full h-11 px-3.5 text-sm rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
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
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-[#1B2A49]/15 focus:outline-none focus:ring-2 focus:ring-[#1B2A49]/25"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-11 rounded-xl bg-[#1B2A49] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#273B63] transition-colors disabled:opacity-60"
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
                    Signed in as <strong className="text-[#1B2A49]">{signedInAdminId || 'Admin'}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {/* Tabs */}
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF6EE] border border-[#1B2A49]/10">
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('queue')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    activeAdminTab === 'queue'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Pending Approval ({pendingItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAdminTab('stories')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    activeAdminTab === 'stories'
                      ? 'bg-[#1B2A49] text-white'
                      : 'text-[#1B2A49]/75 hover:text-[#1B2A49]'
                  }`}
                >
                  Published Stories ({stories.length})
                </button>
              </div>

              {activeAdminTab === 'queue' ? (
                loadingQueue ? (
                  <p className="text-sm text-[#1B2A49]/60 py-6 text-center">
                    Loading pending submissions...
                  </p>
                ) : pendingItems.length === 0 ? (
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
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-[#0F766E] font-semibold">
                              {sub.kind === 'album' ? 'Album Pictures Request' : 'Story Request'} · {sub.term} · {sub.stream}
                            </p>
                            <h3 className="font-display text-xl font-semibold text-[#1B2A49]">
                              {sub.title}
                            </h3>
                            <p className="text-xs text-[#1B2A49]/65">
                              Submitted by {sub.submitterName} ({sub.contact})
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleReject(sub.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApprove(sub.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59]"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve &amp; Publish</span>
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

                        <div className="flex items-center gap-2 overflow-x-auto">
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
                        onClick={() => handleDeleteStory(story.id)}
                        aria-label={`Remove story ${story.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#1B2A49]/15 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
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
