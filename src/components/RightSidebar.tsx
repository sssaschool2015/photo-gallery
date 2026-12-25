import React from 'react';
import {
  Award,
  Compass,
  Flame,
  HeartHandshake,
  Lightbulb,
  Palette,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { CHARACTER_VALUES } from '../data/schoolData';
import type {
  Album,
  CharacterValueId,
  Milestone,
  NavSection,
} from '../types/gallery';
import { SafeImage } from './SchoolLogo';

interface RightSidebarProps {
  milestones: Milestone[];
  albums: Album[];
  activeValue: 'All' | CharacterValueId;
  onSelectMilestone: (milestone: Milestone) => void;
  onSelectAlbum: (album: Album) => void;
  onSelectValue: (value: CharacterValueId) => void;
  onNavigate: (nav: NavSection) => void;
}

export function getValueIcon(value: CharacterValueId) {
  switch (value) {
    case 'Perseverance':
      return Compass;
    case 'Confidence Boost':
    case 'Self-confidence':
      return Sparkles;
    case 'Unity & Oneness':
    case 'Teamwork':
      return Users;
    case 'Seva':
    case 'Compassion':
      return HeartHandshake;
    case 'Curiosity':
      return Lightbulb;
    case 'Creativity':
      return Palette;
    case 'Discipline':
    case 'Responsibility':
      return ShieldCheck;
    case 'Leadership':
    default:
      return Award || Flame;
  }
}

export function RightSidebar({
  milestones,
  albums,
  activeValue,
  onSelectMilestone,
  onSelectAlbum,
  onSelectValue,
  onNavigate,
}: RightSidebarProps) {
  const previewMilestones = milestones.slice(0, 5);
  const previewValues = CHARACTER_VALUES.slice(0, 8);

  return (
    <aside className="space-y-5">
      {/* Term Journey Card */}
      <section className="bg-white rounded-2xl border border-[#1B2A49]/10 p-5 shadow-[0_1px_3px_rgba(27,42,73,0.04)]">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-xl font-semibold text-[#1B2A49]">
            Term Journey
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('journey')}
            className="text-xs font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0"
          >
            Full Timeline
          </button>
        </div>

        <div className="space-y-3">
          {previewMilestones.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMilestone(m)}
              className="w-full flex items-start gap-3 text-left group rounded-xl p-1.5 -mx-1.5 hover:bg-[#FDFBF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/25"
            >
              <span className="w-6 h-6 rounded-full bg-[#1B2A49] text-white text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#F5A623] group-hover:text-[#1B2A49] transition-colors">
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1B2A49] truncate">
                  {m.title}
                </p>
                <p className="text-[11px] text-[#1B2A49]/60 truncate">
                  {m.value} · {m.month}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Photo Albums Card */}
      <section className="bg-white rounded-2xl border border-[#1B2A49]/10 p-5 shadow-[0_1px_3px_rgba(27,42,73,0.04)]">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-xl font-semibold text-[#1B2A49]">
            Photo Albums
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('albums')}
            className="text-xs font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0"
          >
            All Albums
          </button>
        </div>

        <div className="space-y-3">
          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              onClick={() => onSelectAlbum(album)}
              className="w-full flex items-center gap-3 text-left group rounded-xl p-1.5 -mx-1.5 hover:bg-[#FDFBF7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/25"
            >
              <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#EAE1D2] shrink-0 border border-[#1B2A49]/10">
                <SafeImage
                  src={album.coverUrl}
                  alt={album.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#1B2A49] truncate group-hover:text-[#0F766E] transition-colors">
                  {album.title}
                </p>
                <p className="text-[11px] text-[#1B2A49]/60 tabular-nums truncate">
                  {album.photos.length} photos · {album.term}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Character Values Card */}
      <section className="bg-white rounded-2xl border border-[#1B2A49]/10 p-5 shadow-[0_1px_3px_rgba(27,42,73,0.04)]">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h2 className="font-display text-xl font-semibold text-[#1B2A49]">
            Character Values
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('philosophy')}
            className="text-xs font-medium text-[#0F766E] hover:text-[#115E59] whitespace-nowrap shrink-0"
          >
            All 12
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {previewValues.map((val) => {
            const Icon = getValueIcon(val.id);
            const isSelected = activeValue === val.id;
            return (
              <button
                key={val.id}
                type="button"
                onClick={() => onSelectValue(val.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#1B2A49] text-white border-[#1B2A49]'
                    : 'bg-[#FDFBF7] text-[#1B2A49]/80 border-[#1B2A49]/10 hover:border-[#1B2A49]/30 hover:text-[#1B2A49]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#F5A623]' : 'text-[#0F766E]'}`} />
                <span>{val.id}</span>
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
