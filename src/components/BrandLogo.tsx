import React from 'react';

interface BrandLogoProps {
  variant?: 'horizontal' | 'compact' | 'symbol';
  theme?: 'light' | 'dark' | 'mono';
  className?: string;
}

export function BrandSymbol({
  theme = 'light',
  size = 36,
}: {
  theme?: 'light' | 'dark' | 'mono';
  size?: number;
}) {
  const bg =
    theme === 'mono' ? '#0F172A' : theme === 'dark' ? '#1E293B' : '#0F172A';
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

export function BrandLogo({
  variant = 'horizontal',
  theme = 'light',
  className = '',
}: BrandLogoProps) {
  if (variant === 'symbol') {
    return <BrandSymbol theme={theme} size={36} />;
  }

  const textPrimary = theme === 'dark' ? 'text-white' : 'text-slate-900';
  const textSecondary = theme === 'dark' ? 'text-slate-300' : 'text-slate-500';
  const xAccent = theme === 'mono' ? textPrimary : 'text-teal-600';

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <BrandSymbol theme={theme} size={32} />
        <span className={`font-display text-sm font-extrabold tracking-tight ${textPrimary}`}>
          LOCK IN <span className={xAccent}>EX</span>
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandSymbol theme={theme} size={36} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[15px] font-extrabold tracking-[0.06em] ${textPrimary}`}>
          LOCK IN
        </span>
        <span className={`font-display mt-0.5 text-[11px] font-bold tracking-[0.22em] ${textSecondary}`}>
          E<span className={xAccent}>X</span>CHANGE
        </span>
      </span>
    </span>
  );
}
