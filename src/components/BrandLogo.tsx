import React from 'react';
import { BRAND } from '@/lib/brand/config';

interface BrandLogoProps {
  variant?: 'horizontal' | 'vertical' | 'compact' | 'symbol' | 'event';
  theme?: 'light' | 'dark' | 'mono';
  className?: string;
}

/**
 * Concept A — Abstract Interlocking Palm Arcs:
 * Two opposing, geometric-yet-human curved palm forms reaching and interlocking
 * around a central mutual-exchange nexus (no literal padlock or clipart).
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
  const nexus = '#FFFFFF';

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
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 28C50 38.5 42 46 32 46C26.5 46 22.5 43 20.5 38.8C23.8 37.2 27.8 37.5 30.6 39.6C34.6 42.6 40.8 40.4 41.6 34.9C42.2 30.8 39.4 27.4 35.5 26.7"
        stroke={rightHand}
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="3.4" fill={nexus} />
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
      <circle cx="12" cy="12" r="1.6" fill="#0F172A" />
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
  const xAccent = theme === 'mono' ? textPrimary : 'text-teal-600';
  const label = BRAND.name;
  const xIndex = label.toUpperCase().indexOf('X');

  const wordmark =
    xIndex >= 0 ? (
      <>
        {label.slice(0, xIndex)}
        <span className={xAccent}>{label[xIndex]}</span>
        {label.slice(xIndex + 1)}
      </>
    ) : (
      label
    );

  if (variant === 'vertical') {
    return (
      <span className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <BrandSymbol theme={theme} size={48} />
        <span className={`font-display text-sm font-extrabold tracking-[0.18em] ${textPrimary}`}>
          {wordmark}
        </span>
      </span>
    );
  }

  if (variant === 'event') {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>
        <BrandSymbol theme={theme} size={34} />
        <span className={`font-display text-sm font-extrabold tracking-[0.08em] ${textPrimary}`}>
          E<span className={xAccent}>X</span> CHANGEABLE
        </span>
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <BrandSymbol theme={theme} size={32} />
        <span className={`font-display text-sm font-extrabold tracking-[0.12em] ${textPrimary}`}>
          {wordmark}
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandSymbol theme={theme} size={36} />
      <span className={`font-display text-base font-extrabold tracking-[0.16em] ${textPrimary}`}>
        {wordmark}
      </span>
    </span>
  );
}
