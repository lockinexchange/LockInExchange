import React from 'react';
import { BRAND } from '@/lib/brand/config';

interface BrandLogoProps {
  variant?: 'horizontal' | 'vertical' | 'compact' | 'symbol' | 'event';
  theme?: 'light' | 'dark' | 'mono';
  className?: string;
}

/**
 * Approved Concept B — "The Exchange of an Object":
 * Two sculptural, minimalist human/palm arcs reaching from opposite sides and
 * passing a bold Electric Coral geometric diamond between them.
 */
export function BrandSymbol({
  theme = 'light',
  size = 38,
}: {
  theme?: 'light' | 'dark' | 'mono';
  size?: number;
}) {
  const bg = theme === 'mono' ? '#0B1120' : theme === 'dark' ? '#162033' : '#0B1120';
  const participantA = theme === 'mono' ? '#FFFFFF' : '#14B8A6';
  const participantB = theme === 'mono' ? '#CBD5E1' : '#FFFFFF';
  const exchangedObject = theme === 'mono' ? '#FFFFFF' : '#FF5733';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill={bg} />
      <path
        d="M13 38C13 26.5 21 18.5 31.5 18.5C35.8 18.5 39.2 20.1 41.6 22.8"
        stroke={participantA}
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M17.5 39.5C19.5 34.2 23.2 31.5 27 31.5"
        stroke={participantA}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M51 26C51 37.5 43 45.5 32.5 45.5C28.2 45.5 24.8 43.9 22.4 41.2"
        stroke={participantB}
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M46.5 24.5C44.5 29.8 40.8 32.5 37 32.5"
        stroke={participantB}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <rect
        x="27"
        y="27"
        width="10"
        height="10"
        rx="2.4"
        transform="rotate(45 32 32)"
        fill={exchangedObject}
      />
    </svg>
  );
}

/**
 * Dedicated ExP (Exchange Points) recognition icon.
 */
export function ExpIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <circle cx="12" cy="12" r="10" fill="#FF5733" fillOpacity="0.14" stroke="#FF5733" strokeWidth="1.8" />
      <path d="M7 13.5C7 10 9.5 7.5 12.5 7.5" stroke="#0D9488" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M17 10.5C17 14 14.5 16.5 11.5 16.5" stroke="#0B1120" strokeWidth="2.1" strokeLinecap="round" />
      <rect x="10.2" y="10.2" width="3.6" height="3.6" rx="0.8" transform="rotate(45 12 12)" fill="#FF5733" />
    </svg>
  );
}

export function BrandLogo({
  variant = 'horizontal',
  theme = 'light',
  className = '',
}: BrandLogoProps) {
  if (variant === 'symbol') {
    return <BrandSymbol theme={theme} size={38} />;
  }

  const textPrimary = theme === 'dark' ? 'text-white' : 'text-[#0B1120]';
  const textSub = theme === 'dark' ? 'text-slate-300' : 'text-slate-500';
  const accent = theme === 'mono' ? textPrimary : 'text-[#FF5733]';

  if (variant === 'vertical') {
    return (
      <span className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <BrandSymbol theme={theme} size={50} />
        <span className="flex flex-col items-center leading-none">
          <span className={`font-display text-base font-extrabold tracking-tight uppercase ${textPrimary}`}>
            {BRAND.shortName}
          </span>
          <span className={`font-display mt-0.5 text-[10px] font-bold tracking-[0.26em] uppercase ${textSub}`}>
            E<span className={accent}>X</span>CHANGE
          </span>
        </span>
      </span>
    );
  }

  if (variant === 'event') {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>
        <BrandSymbol theme={theme} size={34} />
        <span className={`font-display text-sm font-extrabold tracking-[0.1em] uppercase ${textPrimary}`}>
          E<span className={accent}>X</span> CHANGEABLE
        </span>
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <BrandSymbol theme={theme} size={32} />
        <span className={`font-display text-sm font-extrabold tracking-tight uppercase ${textPrimary}`}>
          {BRAND.shortName} <span className={accent}>EX</span>
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandSymbol theme={theme} size={38} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[15px] font-extrabold tracking-[0.04em] uppercase ${textPrimary}`}>
          {BRAND.shortName}
        </span>
        <span className={`font-display mt-0.5 text-[10px] font-bold tracking-[0.26em] uppercase ${textSub}`}>
          E<span className={accent}>X</span>CHANGE
        </span>
      </span>
    </span>
  );
}
