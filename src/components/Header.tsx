import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarRange,
  Camera,
  FolderPlus,
  HeartHandshake,
  Home,
  ImagePlus,
  Images,
  Inbox,
  LogOut,
  Tag,
} from 'lucide-react';
import { SCHOOL_INFO } from '../data/schoolData';
import type { NavSection } from '../types/gallery';
import { SchoolLogo } from './SchoolLogo';

interface HeaderProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onOpenAdmin: () => void;
  isAdminAuthenticated: boolean;
  pendingCount: number;
  hostId?: string | null;
  onOpenNewStory?: () => void;
  onOpenNewAlbum?: () => void;
  onOpenAddTheme?: () => void;
  onOpenSchoolCover?: () => void;
  onLogout?: () => void;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home Feed', shortLabel: 'Feed', icon: Home },
  { id: 'journey', label: 'Term Journey', shortLabel: 'Journey', icon: CalendarRange },
  { id: 'albums', label: 'Albums', shortLabel: 'Albums', icon: Images },
  { id: 'philosophy', label: 'Our Philosophy', shortLabel: 'Values', icon: HeartHandshake },
];

export function Header({
  activeNav,
  onSelectNav,
  onOpenAdmin,
  isAdminAuthenticated,
  pendingCount,
  hostId,
  onOpenNewStory,
  onOpenNewAlbum,
  onOpenAddTheme,
  onOpenSchoolCover,
  onLogout,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!isAdminAuthenticated) setMenuOpen(false);
  }, [isAdminAuthenticated]);

  const handleHostButtonClick = () => {
    if (!isAdminAuthenticated) {
      onOpenAdmin();
      return;
    }
    setMenuOpen((prev) => !prev);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#FDFBF7]/95 backdrop-blur-md border-b border-[#1B2A49]/10 pt-safe">
        <div className="max-w-[1360px] mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => onSelectNav('home')}
            className="flex items-center gap-2 sm:gap-2.5 text-left min-w-0 shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 rounded-lg py-1"
          >
            <SchoolLogo className="w-8 h-8 md:w-9 md:h-9 shrink-0" />
            <span className="font-display text-[19px] sm:text-[22px] font-semibold tracking-tight text-[#1B2A49] truncate">
              {SCHOOL_INFO.brandTitle}
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium shrink-0"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 ${
                    isActive
                      ? 'border-[#F5A623] text-[#1B2A49] font-semibold'
                      : 'border-transparent text-[#1B2A49]/65 hover:text-[#1B2A49]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Subtle Dot (Visitors) / Host Options Menu (Host) */}
          <div className="relative flex items-center shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={handleHostButtonClick}
              aria-label={isAdminAuthenticated ? 'Host options' : 'Administration Access'}
              aria-expanded={isAdminAuthenticated ? menuOpen : undefined}
              aria-haspopup={isAdminAuthenticated ? 'menu' : undefined}
              title={isAdminAuthenticated ? 'Host options' : 'Administration Access'}
              className={`min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 md:h-9 px-2.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 ${
                isAdminAuthenticated
                  ? 'border border-[#1B2A49]/15 bg-[#FAF6EE] text-[#1B2A49] hover:bg-[#F3EBD9]'
                  : 'text-[#1B2A49]/55 hover:text-[#1B2A49] hover:bg-[#1B2A49]/5'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isAdminAuthenticated ? 'bg-[#0F766E]' : 'bg-current'
                }`}
                aria-hidden="true"
              />
              {isAdminAuthenticated && (
                <span className="font-semibold">
                  Host{pendingCount > 0 ? ` (${pendingCount})` : ''}
                </span>
              )}
              {!isAdminAuthenticated && pendingCount > 0 && (
                <span className="tabular-nums text-[11px] font-semibold text-[#D97706]">
                  {pendingCount}
                </span>
              )}
            </button>

            {isAdminAuthenticated && menuOpen && (
              <div
                role="menu"
                aria-label="Host options menu"
                className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-white border border-[#1B2A49]/12 shadow-xl py-2 z-40"
              >
                <div className="px-3.5 py-2 border-b border-[#1B2A49]/8">
                  <p className="text-[11px] font-medium text-[#1B2A49]/55">Signed in as host</p>
                  <p className="text-xs font-semibold text-[#1B2A49] truncate">
                    {hostId || 'Host'}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-[#1B2A49] hover:bg-[#FAF6EE] flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2.5">
                      <Inbox className="w-4 h-4 text-[#D97706]" />
                      <span>Visitor Requests</span>
                    </span>
                    <span
                      className={`tabular-nums px-2 py-0.5 rounded-full text-[11px] ${
                        pendingCount > 0
                          ? 'bg-[#FEF3C7] text-[#92400E]'
                          : 'bg-[#FAF6EE] text-[#1B2A49]/60'
                      }`}
                    >
                      {pendingCount}
                    </span>
                  </button>

                  {onOpenNewStory && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenNewStory();
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-[#1B2A49] hover:bg-[#FAF6EE] flex items-center gap-2.5"
                    >
                      <ImagePlus className="w-4 h-4 text-[#0F766E]" />
                      <span>New Story</span>
                    </button>
                  )}

                  {onOpenNewAlbum && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenNewAlbum();
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-[#1B2A49] hover:bg-[#FAF6EE] flex items-center gap-2.5"
                    >
                      <FolderPlus className="w-4 h-4 text-[#0F766E]" />
                      <span>New Album</span>
                    </button>
                  )}

                  {onOpenAddTheme && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAddTheme();
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-[#1B2A49] hover:bg-[#FAF6EE] flex items-center gap-2.5"
                    >
                      <Tag className="w-4 h-4 text-[#1B2A49]/70" />
                      <span>Manage Themes</span>
                    </button>
                  )}

                  {onOpenSchoolCover && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSchoolCover();
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-[#1B2A49] hover:bg-[#FAF6EE] flex items-center gap-2.5"
                    >
                      <Camera className="w-4 h-4 text-[#1B2A49]/70" />
                      <span>Change Cover Photo</span>
                    </button>
                  )}
                </div>

                {onLogout && (
                  <div className="pt-1 border-t border-[#1B2A49]/8">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Fixed Phone Bottom Tab Bar (Thumb-Zone Navigation) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-[#FDFBF7]/95 backdrop-blur-md border-t border-[#1B2A49]/10 pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-stretch">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B2A49]/30 ${
                  isActive ? 'text-[#1B2A49]' : 'text-[#1B2A49]/55'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-5 h-0.5 rounded-full bg-[#F5A623]" />
                )}
                <Icon
                  className={`w-5 h-5 ${isActive ? 'text-[#1B2A49]' : 'text-[#1B2A49]/55'}`}
                />
                <span
                  className={`text-[11px] leading-tight tracking-tight ${
                    isActive ? 'font-semibold text-[#1B2A49]' : 'font-medium'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
