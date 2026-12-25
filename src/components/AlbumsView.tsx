import React, { useState } from 'react';
import { FolderPlus, Images, Pencil, Plus, Tag } from 'lucide-react';
import { SCHOOL_INFO } from '../data/schoolData';
import type { Album } from '../types/gallery';
import { SafeImage } from './SchoolLogo';

interface AlbumsViewProps {
  albums: Album[];
  themes: string[];
  isAdminAuthenticated?: boolean;
  onSelectAlbum: (album: Album) => void;
  onAddAlbumPictures: (albumId?: string) => void;
  onEditAlbum?: (album: Album) => void;
  onNewAlbum?: () => void;
  onOpenAddTheme?: () => void;
}

export function AlbumsView({
  albums,
  themes,
  isAdminAuthenticated = false,
  onSelectAlbum,
  onAddAlbumPictures,
  onEditAlbum,
  onNewAlbum,
  onOpenAddTheme,
}: AlbumsViewProps) {
  const [selectedTheme, setSelectedTheme] = useState<string>('All');

  const allThemes = Array.from(
    new Set([...themes, ...albums.map((a) => a.theme).filter(Boolean)])
  );

  const visibleAlbums =
    selectedTheme === 'All'
      ? albums
      : albums.filter((a) => a.theme === selectedTheme);

  return (
    <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 py-5 sm:py-10 space-y-5 sm:space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1B2A49]/10 pb-5 sm:pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#0F766E]">
            Curated Collections · {SCHOOL_INFO.schoolName}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B2A49] tracking-tight">
            School Memory Albums
          </h1>
          <p className="text-sm text-[#1B2A49]/70 max-w-xl leading-relaxed">
            Browse curated collections arranged by theme, celebration, academic exhibition, and campus service.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto">
          {isAdminAuthenticated && onNewAlbum && (
            <button
              type="button"
              onClick={onNewAlbum}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New Album</span>
            </button>
          )}
          {isAdminAuthenticated && onOpenAddTheme && (
            <button
              type="button"
              onClick={onOpenAddTheme}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl bg-[#1B2A49] text-white text-xs font-semibold hover:bg-[#273B63] transition-colors whitespace-nowrap shrink-0"
            >
              <Tag className="w-3.5 h-3.5 text-[#F5A623]" />
              <span>Add Theme</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddAlbumPictures()}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl bg-[#F5A623] text-[#1B2A49] text-xs font-semibold hover:bg-[#E5951A] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Album Pictures</span>
          </button>
        </div>
      </div>

      {/* Theme Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedTheme('All')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            selectedTheme === 'All'
              ? 'bg-[#1B2A49] text-white font-semibold'
              : 'bg-white border border-[#1B2A49]/12 text-[#1B2A49]/75 hover:border-[#1B2A49]/30'
          }`}
        >
          All Themes ({albums.length})
        </button>
        {allThemes.map((t) => {
          const count = albums.filter((a) => a.theme === t).length;
          const active = selectedTheme === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTheme(active ? 'All' : t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                active
                  ? 'bg-[#0F766E] text-white font-semibold'
                  : 'bg-white border border-[#1B2A49]/12 text-[#1B2A49]/75 hover:border-[#1B2A49]/30'
              }`}
            >
              {t} ({count})
            </button>
          );
        })}
      </div>

      {/* Album Grid */}
      {visibleAlbums.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1B2A49]/10 p-10 text-center space-y-2">
          <h2 className="font-display text-2xl font-semibold text-[#1B2A49]">
            No albums under “{selectedTheme}” yet
          </h2>
          <p className="text-sm text-[#1B2A49]/65">
            {isAdminAuthenticated
              ? 'Use Edit Album on any collection to assign it to this theme.'
              : 'Choose another theme or view All Themes to explore our school collections.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {visibleAlbums.map((album) => (
            <div
              key={album.id}
              className="bg-white rounded-2xl border border-[#1B2A49]/10 overflow-hidden shadow-[0_1px_3px_rgba(27,42,73,0.04)] hover:border-[#1B2A49]/25 hover:shadow-md transition-all group flex flex-col"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE1D2]">
                <button
                  type="button"
                  onClick={() => onSelectAlbum(album)}
                  className="block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30"
                >
                  <SafeImage
                    src={album.coverUrl}
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>
                {isAdminAuthenticated && onEditAlbum && (
                  <button
                    type="button"
                    onClick={() => onEditAlbum(album)}
                    aria-label={`Edit album ${album.title}`}
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#1B2A49]/90 hover:bg-[#1B2A49] text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-[#F5A623]" />
                    <span>Edit Album</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectAlbum(album)}
                className="p-5 space-y-2 flex-1 flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A49]/30"
              >
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#1B2A49]/60">
                  <span className="font-semibold text-[#0F766E]">{album.theme}</span>
                  <span aria-hidden="true">·</span>
                  <span>{album.academicYear}</span>
                  <span aria-hidden="true">·</span>
                  <span>{album.term}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Images className="w-3.5 h-3.5" />
                    <span>{album.photos.length}</span>
                  </span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#1B2A49] leading-snug group-hover:text-[#0F766E] transition-colors">
                  {album.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#1B2A49]/70 leading-relaxed">
                  {album.description}
                </p>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
