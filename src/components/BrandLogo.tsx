import React from 'react';
import { BRAND } from '@/lib/brand/config';

interface BrandLogoProps {
  variant?: 'horizontal' | 'vertical' | 'compact' | 'symbol' | 'event';
  theme?: 'light' | 'dark' | 'mono';
  className?: string;
}

/**
 * Concept 1 — Babbal Exchange "Interlocking Hands Spark":
 * Two minimalist curved palm forms reaching and interlocking around a central
 * 4-point brilliance spark (Babbal excellence + Nepali geometric symmetry).
 */
export function BrandSymbol({
  theme = 'light',
  size = 36,
}: {
  theme?: 'light' | 'dark' | 'mono';
  size?: number;
}) {
  const bg = theme === 'mono' ? '#0F172A' : theme === 'dark' ? '#1E293B' : '#0F172A';
  const leftHand = theme === 'mono' ? '#FFFFFF' : '#14B8A6';
  const rightHand = theme === 'mono' ? '#CBD5E1' : '#F59E0B';
  const spark = '#FFFFFF';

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
        d="M14 36C14 25.5 22 18 32 18C37.5 18 41.5 21 43.5 25.2C40.2 26.8 36.2 26.5 33.4 24.4C29.4 21.4 23.2 23.6 22.4 29.1C21.8 33.2 24.6 36.6 28.5 37.3"
        stroke={leftHand}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 28C50 38.5 42 46 32 46C26.5 46 22.5 43 20.5 38.8C23.8 37.2 27.8 37.5 30.6 39.6C34.6 42.6 40.8 40.4 41.6 34.9C42.2 30.8 39.4 27.4 35.5 26.7"
        stroke={rightHand}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 26.2L33.7 30.3L37.8 32L33.7 33.7L32 37.8L30.3 33.7L26.2 32L30.3 30.3L32 26.2Z"
        fill={spark}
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
      <circle cx="12" cy="12" r="10" fill="#F59E0B" fillOpacity="0.16" stroke="#D97706" strokeWidth="1.8" />
      <path d="M7.5 13C7.5 9.8 9.8 7.8 12.5 7.8" stroke="#0D9488" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M16.5 11C16.5 14.2 14.2 16.2 11.5 16.2" stroke="#D97706" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M12 9.2L12.8 11.2L14.8 12L12.8 12.8L12 14.8L11.2 12.8L9.2 12L11.2 11.2L12 9.2Z" fill="#0F172A" />
    </svg>
  );
}

export function BrandLogo({
  variant = 'horizontal',
  theme = 'light',
  className = '',
}: BrandLogoProps) {
  if (variant === 'symbol') {
    return <BrandSymbol theme={theme} size={36} />;
  }

  const textPrimary = theme === 'dark' ? 'text-white' : 'text-slate-900';
  const textSub = theme === 'dark' ? 'text-slate-300' : 'text-slate-500';
  const accent = theme === 'mono' ? textPrimary : 'text-teal-600';

  if (variant === 'vertical') {
    return (
      <span className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <BrandSymbol theme={theme} size={48} />
        <span className="flex flex-col items-center leading-none">
          <span className={`font-display text-base font-extrabold tracking-tight ${textPrimary}`}>
            {BRAND.shortName}
          </span>
          <span className={`font-display mt-0.5 text-[10px] font-bold tracking-[0.22em] uppercase ${textSub}`}>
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
        <span className={`font-display text-sm font-extrabold tracking-[0.08em] ${textPrimary}`}>
          E<span className={accent}>X</span> CHANGEABLE
        </span>
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <BrandSymbol theme={theme} size={32} />
        <span className={`font-display text-sm font-extrabold tracking-tight ${textPrimary}`}>
          {BRAND.shortName} <span className={accent}>EX</span>
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandSymbol theme={theme} size={36} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[15px] font-extrabold tracking-tight ${textPrimary}`}>
          {BRAND.shortName}
        </span>
        <span className={`font-display mt-0.5 text-[10px] font-bold tracking-[0.22em] uppercase ${textSub}`}>
          E<span className={accent}>X</span>CHANGE
        </span>
      </span>
    </span>
  );
}
