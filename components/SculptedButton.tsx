import React from 'react';
import { BackgroundTheme } from '../lib/backgrounds';
import { getSculptedButtonTokens, SculptedButtonVariant } from '../lib/buttons';

interface SculptedButtonProps {
  variant?: SculptedButtonVariant;
  theme: BackgroundTheme | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  active?: boolean;
  ornate?: boolean;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: (e: any) => void;
  className?: string;
  style?: Record<string, any>;
  title?: string;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  'data-start'?: string;
  'data-testid'?: string;
  key?: any;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<SculptedButtonProps['size']>, string> = {
  sm: 'px-5 py-2 text-sm sm:text-base rounded-xl',
  md: 'px-9 py-3 text-base sm:text-lg rounded-xl',
  lg: 'px-10 py-3.5 text-lg sm:text-xl rounded-[14px]',
  xl: 'px-11 py-4 text-xl sm:text-2xl rounded-2xl',
};

const SculptedButton = ({
  variant = 'secondary',
  theme,
  size = 'md',
  active = false,
  ornate,
  className = '',
  style,
  children,
  type = 'button',
  ...rest
}: SculptedButtonProps) => {
  const showOrnaments = ornate ?? size !== 'sm';
  const tokens = getSculptedButtonTokens(variant, theme, active);

  return (
    <button
      type={type}
      className={`group relative overflow-hidden inline-flex items-center justify-center font-bold tracking-[0.04em] backdrop-blur-md transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer ${SIZE_CLASSES[size]} ${className}`}
      style={{
        fontFamily: "'Outfit', sans-serif",
        background: tokens.background,
        border: `1px solid ${tokens.borderColor}`,
        color: tokens.textColor,
        boxShadow: tokens.boxShadow,
        ...style,
      }}
      {...rest}
    >
      {/* Top specular glass bevel */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-0 h-[42%] rounded-b-full opacity-60 transition-opacity duration-150 group-hover:opacity-85"
        style={{
          background: `linear-gradient(180deg, ${tokens.topSheen} 0%, transparent 100%)`,
        }}
      />

      {/* Subtle bottom filament line echoing TitleLogo & LeaderboardTable */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 bottom-0 h-px opacity-55 group-hover:opacity-90 transition-opacity duration-150"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${tokens.accentLeft} 25%, ${tokens.accentMid} 50%, ${tokens.accentRight} 75%, transparent 100%)`,
        }}
      />

      {/* Optional flanking micro-diamonds on large/menu buttons */}
      {showOrnaments && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rotate-45 opacity-60 group-hover:opacity-95 transition-opacity duration-150"
            style={{ backgroundColor: tokens.accentLeft }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rotate-45 opacity-60 group-hover:opacity-95 transition-opacity duration-150"
            style={{ backgroundColor: tokens.accentRight }}
          />
        </>
      )}

      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
};

export default SculptedButton;
