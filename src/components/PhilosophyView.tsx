import React, { useState } from 'react';
import { BookOpen, Eye, HeartHandshake, ShieldCheck } from 'lucide-react';
import { CHARACTER_VALUES, SCHOOL_INFO } from '../data/schoolData';
import type { CharacterValueId } from '../types/gallery';
import { getValueIcon } from './RightSidebar';
import { SafeImage, SchoolLogo } from './SchoolLogo';

interface PhilosophyViewProps {
  schoolCoverUrl?: string;
  onSelectValueToFeed: (value: CharacterValueId) => void;
}

const PILLARS = [
  {
    order: '01',
    title: 'Emotion',
    icon: Eye,
    bg: 'bg-[#FEF3C7]',
    iconColor: 'text-[#D97706]',
    description:
      'Authentic documentary photographs and thoughtful captions preserve the human warmth of assemblies, science labs, sports fields, and cultural stages.',
  },
  {
    order: '02',
    title: 'Evidence',
    icon: BookOpen,
    bg: 'bg-[#CCFBF1]',
    iconColor: 'text-[#0F766E]',
    description:
      'Every post documents what students actually researched, mentored, built, or practised—making learning visible to families beyond grades alone.',
  },
  {
    order: '03',
    title: 'Values',
    icon: HeartHandshake,
    bg: 'bg-[#E0E7FF]',
    iconColor: 'text-[#1B2A49]',
    description:
      'Each story carries 1 to 3 school-approved value badges explaining the character strengths cultivated through that shared experience.',
  },
];

const SAFEGUARDING_CHARTER = [
  {
    title: 'Mandatory Pre-Publication Approval',
    body: 'Every teacher or parent upload undergoes School Administration verification before appearing in any parent or showcase feed.',
  },
  {
    title: 'Zero Public Face Tagging or Child Naming',
    body: 'Photographs never expose individual student names, biometric tags, or open comment threads.',
  },
  {
    title: 'Restricted-by-Default Sharing',
    body: 'Classroom memories default to class-restricted visibility with child-first sharing standards across school channels.',
  },
  {
    title: 'Right-to-Remove & Retention Audit',
    body: 'Parents can request immediate review or takedown on any post, logged in administrative review records.',
  },
];

export function PhilosophyView({ schoolCoverUrl, onSelectValueToFeed }: PhilosophyViewProps) {
  const [selectedValue, setSelectedValue] = useState<CharacterValueId | null>(null);

  return (
    <div className="max-w-[1160px] mx-auto px-3.5 sm:px-6 py-5 sm:py-10 space-y-9 sm:space-y-12">
      {/* Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
        <div className="flex flex-col justify-center space-y-4 sm:space-y-5">
          <div className="flex items-center gap-3">
            <SchoolLogo className="w-11 h-11 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                {SCHOOL_INFO.schoolName} · {SCHOOL_INFO.location}
              </p>
              <p className="text-xs text-[#1B2A49]/65">
                Character Development with Academic Excellence
              </p>
            </div>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1B2A49] leading-[1.08] tracking-tight text-balance">
            “End of Education is Character.”
          </h1>

          <p className="text-sm sm:text-base text-[#1B2A49]/75 leading-relaxed max-w-xl">
            Parents come for the photographs, and stay for the stories. Sai Anandam School Photo transforms everyday campus snapshots into an intentional chronicle of empathy, curiosity, discipline, and selfless service.
          </p>

          <p className="font-display italic text-lg sm:text-xl text-[#1B2A49]/80">
            An interactive timeline feed where every photo carries a story, and every story carries a value.
          </p>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[#1B2A49]/10 shadow-sm bg-[#EAE1D2] min-h-[280px] lg:h-full">
          <SafeImage
            src={schoolCoverUrl || SCHOOL_INFO.campusImage}
            alt="Sri Sathya Sai Anandam School sunlit courtyard"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Three Pillars */}
      <section className="border-t border-[#1B2A49]/10 pt-10 space-y-6">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
          Three Pillars Inside Every Story
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.order}
                className="bg-white rounded-2xl border border-[#1B2A49]/10 p-6 shadow-[0_1px_3px_rgba(27,42,73,0.04)] space-y-3"
              >
                <div className={`w-10 h-10 rounded-xl ${pillar.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${pillar.iconColor}`} />
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#1B2A49]">
                  {pillar.order}. {pillar.title}
                </h3>
                <p className="text-sm text-[#1B2A49]/75 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* School Value Badge Library */}
      <section className="border-t border-[#1B2A49]/10 pt-10 space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
            School Value Badge Library
          </h2>
          <p className="text-sm text-[#1B2A49]/70">
            Tap any value badge to read its character definition and filter matching stories in the feed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHARACTER_VALUES.map((val) => {
            const Icon = getValueIcon(val.id);
            const active = selectedValue === val.id;
            return (
              <div
                key={val.id}
                className={`bg-white rounded-2xl border p-5 transition-colors flex flex-col justify-between gap-3 ${
                  active
                    ? 'border-[#0F766E] ring-1 ring-[#0F766E]/25'
                    : 'border-[#1B2A49]/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedValue(active ? null : val.id)}
                      className="inline-flex items-center gap-2 text-left font-display text-xl font-semibold text-[#1B2A49] hover:text-[#0F766E] transition-colors"
                    >
                      <Icon className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span>{val.id}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectValueToFeed(val.id)}
                      className="text-[11px] font-semibold text-[#0F766E] hover:underline whitespace-nowrap shrink-0"
                    >
                      View Stories
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-[#1B2A49]/75 leading-relaxed">
                    {val.definition}
                  </p>
                </div>
                <p className="text-xs text-[#1B2A49]/65 pt-2 border-t border-[#1B2A49]/8 leading-relaxed">
                  <strong className="font-semibold text-[#1B2A49]">Outcome:</strong> {val.outcome}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Safeguarding Charter */}
      <section className="bg-white rounded-2xl border border-[#1B2A49]/10 p-6 sm:p-8 shadow-[0_1px_3px_rgba(27,42,73,0.04)] space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#0F766E] shrink-0" />
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B2A49]">
            Child Privacy, Consent &amp; Safeguarding Charter
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SAFEGUARDING_CHARTER.map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-[#FDFBF7] border border-[#1B2A49]/8 p-4 space-y-1"
            >
              <h3 className="font-sans text-sm font-semibold text-[#1B2A49]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#1B2A49]/70 leading-relaxed">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
