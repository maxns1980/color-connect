import React from 'react';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { BUY_ME_A_COFFEE_URL, getBuyMeACoffeeCopy } from '../lib/support';

interface BuyMeACoffeeLinkProps {
  theme: BackgroundTheme | null;
  language: 'en' | 'pl';
  languageSelected: boolean;
}

const BuyMeACoffeeLink: React.FC<BuyMeACoffeeLinkProps> = ({
  theme,
  language,
  languageSelected,
}) => {
  const chrome = getLeaderboardChromePalette(theme);
  const { shortLabel, ariaLabel } = getBuyMeACoffeeCopy(language, languageSelected);

  return (
    <a
      href={BUY_ME_A_COFFEE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title={ariaLabel}
      data-testid="buy-me-a-coffee-link"
      className="group fixed top-3 right-3 lg:top-1/2 lg:-translate-y-1/2 lg:right-5 z-30 inline-flex items-center justify-center gap-2.5 w-11 h-11 lg:w-auto lg:h-auto lg:px-4 lg:py-2.5 rounded-full backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 lg:hover:-translate-y-[calc(50%+2px)] hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/90 select-none"
      style={{
        fontFamily: "'Outfit', sans-serif",
        background: chrome.panelBg,
        border: '1px solid rgba(255, 221, 0, 0.45)',
        boxShadow: '0 10px 26px rgba(0, 0, 0, 0.58), 0 0 18px rgba(255, 221, 0, 0.16)',
      }}
    >
      {/* Warm Buy Me a Coffee emblem cup */}
      <span
        aria-hidden="true"
        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
        style={{
          background: 'linear-gradient(180deg, #FFDD00 0%, #F59E0B 100%)',
          boxShadow: '0 2px 8px rgba(245, 158, 11, 0.45)',
        }}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 text-slate-950"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Steam */}
          <path d="M9 3.5c0 .9-.7 1.3-.7 2.2" />
          <path d="M13 3c0 .9-.7 1.3-.7 2.2" />
          {/* Cup body */}
          <path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z" fill="currentColor" stroke="none" />
          {/* Cup handle */}
          <path d="M16 10.5h1.8a2.2 2.2 0 0 1 0 4.4H16" />
        </svg>
      </span>

      <span
        className="hidden lg:inline text-sm font-bold tracking-[0.02em] whitespace-nowrap shrink-0"
        style={{ color: '#FDE68A' }}
      >
        {shortLabel}
      </span>
    </a>
  );
};

export default BuyMeACoffeeLink;
