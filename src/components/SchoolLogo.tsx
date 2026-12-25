import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { SCHOOL_INFO } from '../data/schoolData';
import { getCachedMediaUrl, resolveMediaUrl } from '../services/galleryService';
import { isMediaRef } from '../utils/firestorePayloads';

interface SchoolLogoProps {
  className?: string;
}

export function SchoolLogo({ className = 'w-9 h-9' }: SchoolLogoProps) {
  const [imgErrored, setImgErrored] = useState(false);

  if (!imgErrored) {
    return (
      <img
        src={SCHOOL_INFO.logoUrl}
        alt="Sri Sathya Sai Anandam School Logo"
        onError={() => setImgErrored(true)}
        className={`object-contain rounded-full ${className}`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Sri Sathya Sai Anandam School Logo"
    >
      <circle cx="32" cy="32" r="30" fill="#FFFDF8" stroke="#D97706" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="25" fill="#FEF3C7" stroke="#1B2A49" strokeWidth="1.2" />
      <circle cx="32" cy="24" r="8" fill="#F59E0B" />
      <path
        d="M32 10V13M20 15L22 17.5M44 15L42 17.5M14 24H17M47 24H50"
        stroke="#D97706"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M32 24C28 31 28 38 32 43C36 38 36 31 32 24Z"
        fill="#F43F5E"
        stroke="#9F1239"
        strokeWidth="1"
      />
      <path
        d="M32 43C25 40 20 34 20 28C24 30 28 35 32 43Z"
        fill="#FB7185"
        stroke="#9F1239"
        strokeWidth="1"
      />
      <path
        d="M32 43C39 40 44 34 44 28C40 30 36 35 32 43Z"
        fill="#FB7185"
        stroke="#9F1239"
        strokeWidth="1"
      />
      <path d="M17 36C21 42 26 45 32 46C24 46 19 42 17 36Z" fill="#0F766E" />
      <path d="M47 36C43 42 38 45 32 46C40 46 45 42 47 36Z" fill="#0F766E" />
      <path d="M16 47H48" stroke="#1B2A49" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M21 51H43"
        stroke="#1B2A49"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: SafeImageProps) {
  const [errored, setErrored] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    if (!src) return null;
    return isMediaRef(src) ? getCachedMediaUrl(src) : src;
  });

  useEffect(() => {
    let cancelled = false;
    setErrored(false);
    if (!src) {
      setResolvedSrc(null);
      return;
    }
    if (!isMediaRef(src)) {
      setResolvedSrc(src);
      return;
    }
    const cached = getCachedMediaUrl(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }
    setResolvedSrc(null);
    resolveMediaUrl(src).then((dataUrl) => {
      if (cancelled) return;
      if (dataUrl) setResolvedSrc(dataUrl);
      else setErrored(true);
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (isMediaRef(src) && !resolvedSrc && !errored) {
    return (
      <div
        className={`bg-[#EAE1D2]/70 animate-pulse ${className}`}
        role="img"
        aria-label={alt}
      />
    );
  }

  if (errored || !resolvedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F7F2E8] to-[#EAE1D2] text-[#1B2A49]/60 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 mb-1.5 opacity-60" />
        <span className="text-xs font-medium leading-snug max-w-[180px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
