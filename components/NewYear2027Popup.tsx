import React, { useEffect } from 'react';
import { getComboThemeColors } from '../lib/combo';

interface NewYear2027PopupProps {
  onDone: () => void;
}

const POPUP_DURATION_MS = 2380;

/**
 * One-shot festive "2027" popup styled after the in-game COMBO banner.
 * Appears once on the main menu right after language selection during the
 * New Year window (Dec 31, 2026 – Jan 5, 2027) and never blocks clicks.
 */
const NewYear2027Popup: React.FC<NewYear2027PopupProps> = ({ onDone }) => {
  const colors = getComboThemeColors(5);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      onDone();
      return;
    }
    const timer = window.setTimeout(onDone, POPUP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      data-testid="new-year-2027-popup"
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
    >
      <div
        className="flex items-center justify-center whitespace-nowrap"
        style={{ transform: 'rotate(-18deg)' }}
      >
        <span
          className="inline-block font-black uppercase tracking-[0.06em] leading-none animate-newYear2027Pop"
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: 'clamp(5.5rem, 24vw, 15rem)',
            color: colors.text,
            WebkitTextStroke: `4px ${colors.stroke}`,
            textShadow: `0 0 38px ${colors.glow}, 0 0 80px rgba(250, 204, 21, 0.55), 0 6px 18px rgba(0, 0, 0, 0.65)`,
            willChange: 'transform, opacity',
          }}
        >
          2027
        </span>
      </div>
    </div>
  );
};

export default NewYear2027Popup;
