import React from 'react';
import {
  CalendarRange,
  HeartHandshake,
  Home,
  Images,
  ShieldCheck,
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
}: HeaderProps) {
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

          {/* Zone 3: Single Administration Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="Administration Access"
              title="Administration Access"
              className={`min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 md:h-9 px-2.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 ${
                isAdminAuthenticated
                  ? 'bg-[#1B2A49] text-white'
                  : 'text-[#1B2A49]/55 hover:text-[#1B2A49] hover:bg-[#1B2A49]/5'
              }`}
            >
              {isAdminAuthenticated ? (
                <>
                  <ShieldCheck className="w-4 h-4 md:w-3.5 md:h-3.5 text-[#F5A623]" />
                  <span className="hidden sm:inline">
                    Admin{pendingCount > 0 ? ` (${pendingCount})` : ''}
                  </span>
                </>
              ) : (
                <>
                  <span
                    className="w-2 h-2 rounded-full bg-current"
                    aria-hidden="true"
                  />
                  {pendingCount > 0 && (
                    <span className="tabular-nums text-[11px] font-semibold text-[#D97706]">
                      {pendingCount}
                    </span>
                  )}
                </>
              )}
            </button>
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
