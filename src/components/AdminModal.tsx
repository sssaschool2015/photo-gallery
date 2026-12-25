import React, { useState } from 'react';
import {
  Check,
  CloudUpload,
  FolderPlus,
  ImagePlus,
  LogOut,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { HOST_EMAIL } from '../firebase';
import type { Album, PendingSubmission, Story } from '../types/gallery';
import { SafeImage, SchoolLogo } from './SchoolLogo';

interface AdminModalProps {
  isOpen: boolean;
  isSignedIn: boolean;
  userEmail: string | null;
  isHostAdmin: boolean;
  isCloudSeeded: boolean;
  submissions: PendingSubmission[];
  stories: Story[];
  albums: Album[];
  onClose: () => void;
  onGoogleSignIn: () => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignOut: () => Promise<void>;
  onSeedCloud: () => Promise<void>;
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
  isSignedIn,
  userEmail,
  isHostAdmin,
  isCloudSeeded,
  submissions,
  stories,
  albums,
  onClose,
  onGoogleSignIn,
  onSignOut,
  onSeedCloud,
  onApproveSubmission,
  onRejectSubmission,
  onEditStory,
  onNewStory,
  onDeleteStory,
  onEditAlbum,
  onNewAlbum,
  onDeleteAlbum,
}: AdminModalProps) {
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [activeAdminTab, setActiveAdminTab] = useState<'queue' | 'stories' | 'albums'>('queue');

  if (!isOpen) return null;

  const pendingItems = submissions.filter((s) => s.status === 'pending');

  const handleSignIn = async () => {
    setAuthError(null);
    setBusy(true);
    try {
      const result = await onGoogleSignIn();
      if (!result.ok) {
        setAuthError(result.error);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await onSignOut();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setAuthError(null);
    try {
      await onSeedCloud();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to publish starter gallery.');
    } finally {
      setSeeding(false);
    }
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
          isHostAdmin ? 'max-w-3xl' : 'max-w-md'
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

          {!isSignedIn ? (
            <div className="space-y-5 text-center py-2">
              <SchoolLogo className="w-12 h-12 mx-auto" />
              <div className="space-y-1.5">
                <h2 className="font-display text-3xl font-semibold text-[#1B2A49]">
                  Host Sign In
                </h2>
                <p className="text-xs sm:text-sm text-[#1B2A49]/65 max-w-xs mx-auto leading-relaxed">
                  Sign in with your school host Google account to edit every photo, story, album, theme, and review parent submissions across all devices.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignIn}
                className="w-full h-12 rounded-xl bg-[#1B2A49] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#273B63] transition-colors disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4 text-[#F5A623]" />
                <span>{busy ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : !isHostAdmin ? (
            <div className="space-y-4 text-center py-3">
              <SchoolLogo className="w-12 h-12 mx-auto" />
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                  Signed in as Visitor
                </h2>
                <p className="text-xs sm:text-sm text-[#1B2A49]/70 leading-relaxed">
                  You are signed in as <strong className="text-[#1B2A49]">{userEmail}</strong>. You can react to stories and submit photos for review. Editing the gallery is restricted to the school host ({HOST_EMAIL}).
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-[#1B2A49]/15 text-xs font-semibold text-[#1B2A49] hover:bg-[#FDFBF7]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Signed In Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1B2A49]/10">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
                    Host Publishing Console
                  </h2>
                  <p className="text-xs text-[#1B2A49]/60">
                    Synced to cloud as <strong className="text-[#1B2A49]">{userEmail}</strong>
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

              {!isCloudSeeded && (
                <div className="rounded-xl bg-[#FAF6EE] border border-[#F5A623]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#1B2A49]">
                      Cloud gallery is ready for first-time setup
                    </p>
                    <p className="text-xs text-[#1B2A49]/70">
                      Publish the starter stories, albums, and themes into Firestore so every edit saves permanently across all phones and computers.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeed}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#F5A623] text-[#1B2A49] text-xs font-semibold hover:bg-[#E5951A] whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <CloudUpload className="w-4 h-4" />
                    <span>{seeding ? 'Publishing...' : 'Publish Starter Gallery'}</span>
                  </button>
                </div>
              )}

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
                  Queue ({pendingItems.length})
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
                      New community story and album requests appear here for parental consent verification.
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
