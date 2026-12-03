import React from 'react';
import { BRAND } from '@/lib/brand/config';

interface BrandLogoProps {
  variant?: 'horizontal' | 'compact' | 'symbol' | 'event';
  theme?: 'light' | 'dark' | 'mono';
  className?: string;
}

/**
 * Standalone interlocking reciprocal X symbol representing two-way EXCHANGE.
 */
export function BrandSymbol({
  theme = 'light',
  size = 36,
}: {
  theme?: 'light' | 'dark' | 'mono';
  size?: number;
}) {
  const bg = theme === 'mono' ? '#0F172A' : theme === 'dark' ? '#1E293B' : '#0F172A';
  const leftStroke = theme === 'mono' ? '#FFFFFF' : '#14B8A6';
  const rightStroke = theme === 'mono' ? '#CBD5E1' : '#F59E0B';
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
        d="M17 19L30 32L17 45"
        stroke={leftStroke}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M47 45L34 32L47 19"
        stroke={rightStroke}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="28.5"
        y="28.5"
        width="7"
        height="7"
        rx="1.8"
        transform="rotate(45 32 32)"
        fill={nexus}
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
      <path d="M8.5 8.5L12 12L8.5 15.5" stroke="#0D9488" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.5 15.5L12 12L15.5 8.5" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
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
          E<span className={xAccent}>X</span>CHANGE
        </span>
      </span>
    );
  }

  // Primary horizontal logo built around EXCHANGE (driven by central BRAND config)
  const label = BRAND.name;
  const xIndex = label.toUpperCase().indexOf('X');

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandSymbol theme={theme} size={36} />
      <span className={`font-display text-base font-extrabold tracking-[0.16em] ${textPrimary}`}>
        {xIndex >= 0 ? (
          <>
            {label.slice(0, xIndex)}
            <span className={xAccent}>{label[xIndex]}</span>
            {label.slice(xIndex + 1)}
          </>
        ) : (
          label
        )}
      </span>
    </span>
  );
}
