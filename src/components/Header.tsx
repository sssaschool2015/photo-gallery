import React from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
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

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'home', label: 'Home Feed' },
  { id: 'journey', label: 'Term Journey' },
  { id: 'albums', label: 'Albums' },
  { id: 'philosophy', label: 'Our Philosophy' },
];

export function Header({
  activeNav,
  onSelectNav,
  onOpenAdmin,
  isAdminAuthenticated,
  pendingCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FDFBF7]/95 backdrop-blur-sm border-b border-[#1B2A49]/10">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => onSelectNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 rounded-lg py-1"
        >
          <SchoolLogo className="w-9 h-9 shrink-0" />
          <span className="font-display text-xl sm:text-[22px] font-semibold tracking-tight text-[#1B2A49] whitespace-nowrap shrink-0">
            {SCHOOL_INFO.brandTitle}
          </span>
        </button>

        {/* Zone 2: Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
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
            className={`h-9 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30 ${
              isAdminAuthenticated
                ? 'bg-[#1B2A49] text-white'
                : 'text-[#1B2A49]/40 hover:text-[#1B2A49] hover:bg-[#1B2A49]/5'
            }`}
          >
            {isAdminAuthenticated ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  Admin{pendingCount > 0 ? ` (${pendingCount})` : ''}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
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

      {/* Compact mobile nav row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-[#1B2A49]/8 px-2 py-1.5 bg-[#FDFBF7]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNav(item.id)}
              className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-[#F5A623] text-[#1B2A49] font-semibold'
                  : 'border-transparent text-[#1B2A49]/65'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
