import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { BackgroundTheme, SCENIC_BACKGROUNDS } from '../lib/backgrounds';
import { UNLOCKABLE_BALL_STYLES } from '../lib/ballStyleUnlocks';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { getSculptedButtonTokens } from '../lib/buttons';
import TitleLogo from './TitleLogo';
import CrestRail from './CrestRail';
import SculptedButton from './SculptedButton';

interface InstructionsPanelProps {
  language: 'en' | 'pl';
  activeMenuTheme: BackgroundTheme;
  pageTitle: string;
  p1: string;
  p2: string;
  timeBonusInfo: string;
  scoringInfo: string;
  scoringExample: string;
  comboInfo: string;
  colorBombTitle: string;
  colorBombDesc: string;
  universalBombTitle: string;
  universalBombDesc: string;
  backLabel: string;
  onBack: () => void;
}

const InstructionsPanel: React.FC<InstructionsPanelProps> = ({
  language,
  activeMenuTheme,
  pageTitle,
  p1,
  p2,
  timeBonusInfo,
  scoringInfo,
  scoringExample,
  comboInfo,
  colorBombTitle,
  colorBombDesc,
  universalBombTitle,
  universalBombDesc,
  backLabel,
  onBack,
}) => {
  const uid = useId().replace(/:/g, '');
  const isPl = language === 'pl';
  const chrome = getLeaderboardChromePalette(activeMenuTheme);
  const cardTokens = getSculptedButtonTokens('secondary', activeMenuTheme, false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startY: number; startScrollTop: number }>({
    active: false,
    startY: 0,
    startScrollTop: 0,
  });

  const [isDraggingMouse, setIsDraggingMouse] = useState(false);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const syncScrollIndicators = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 4);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  }, []);

  useEffect(() => {
    syncScrollIndicators();
    window.addEventListener('resize', syncScrollIndicators);
    return () => window.removeEventListener('resize', syncScrollIndicators);
  }, [syncScrollIndicators, language]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollRef.current;
    if (!el || el.scrollHeight <= el.clientHeight) return;
    dragStateRef.current = {
      active: true,
      startY: e.clientY,
      startScrollTop: el.scrollTop,
    };
    setIsDraggingMouse(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = scrollRef.current;
    if (!el) return;
    const deltaY = e.clientY - dragStateRef.current.startY;
    el.scrollTop = dragStateRef.current.startScrollTop - deltaY;
    syncScrollIndicators();
  };

  const endMouseDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDraggingMouse(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const sections = [
    {
      num: '01',
      title: isPl ? 'Zasady Gry' : 'How to Play',
      highlight: false,
      body: (
        <>
          <p>{p1}</p>
          <p className="mt-1.5">{p2}</p>
        </>
      ),
    },
    {
      num: '02',
      title: isPl ? 'Bonusy Czasowe' : 'Time Bonuses',
      highlight: false,
      body: <p>{timeBonusInfo}</p>,
    },
    {
      num: '03',
      title: isPl ? 'Punktacja' : 'Scoring',
      highlight: false,
      body: (
        <>
          <p>{scoringInfo}</p>
          <p className="mt-1.5" style={{ color: chrome.scoreText.gold }}>
            {scoringExample}
          </p>
        </>
      ),
    },
    {
      num: '04',
      title: isPl ? 'Combo' : 'Combo',
      highlight: true,
      icon: (
        <span
          aria-hidden="true"
          className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-black tracking-[0.06em] shrink-0"
          style={{
            color: chrome.scoreText.gold,
            background: 'rgba(250, 204, 21, 0.14)',
            border: `1px solid ${chrome.podiumBorder.gold}`,
          }}
        >
          x2–x6
        </span>
      ),
      body: <p>{comboInfo}</p>,
    },
    {
      num: '05',
      title: colorBombTitle,
      highlight: true,
      icon: (
        <span
          aria-hidden="true"
          className="inline-block w-5 h-5 rounded-full animate-colorBombPulse shrink-0"
          style={{
            background: 'radial-gradient(circle at 34% 30%, #FEF08A 0%, #FACC15 55%, #B45309 100%)',
            border: `2px solid ${chrome.logo.strokeDark}`,
            boxShadow: '0 0 10px rgba(250, 204, 21, 0.55)',
          }}
        />
      ),
      body: <p>{colorBombDesc}</p>,
    },
    {
      num: '06',
      title: universalBombTitle,
      highlight: true,
      icon: (
        <img
          src="/images/bomb.png"
          alt=""
          aria-hidden="true"
          className="w-6 h-6 object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
        />
      ),
      body: <p>{universalBombDesc}</p>,
    },
    {
      num: '07',
      title: isPl ? 'Odblokowywanie teł' : 'Unlockable Backgrounds',
      highlight: true,
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="w-4 h-4 shrink-0"
          fill="none"
          stroke={chrome.scoreText.gold}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      ),
      body: (
        <>
          <p className="mb-1.5">
            {isPl
              ? '6 podstawowych teł jest dostępnych od razu. Kolejne 6 szerokich teł odblokujesz osiągnięciami (postęp zapisuje się w przeglądarce):'
              : '6 classic backgrounds are unlocked right away. Earn achievements to unlock 6 additional widescreen scenes (progress is saved locally):'}
          </p>
          <ul className="space-y-1 text-[13px] sm:text-sm">
            {SCENIC_BACKGROUNDS.filter((bg) => bg.unlockRequirement).map((bg) => (
              <li key={bg.id} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="text-[10px] leading-[1.35rem] shrink-0"
                  style={{ color: chrome.scoreText.gold }}
                >
                  ◆
                </span>
                <span>
                  <strong className="font-semibold">
                    {isPl ? bg.labelPl : bg.labelEn}
                  </strong>
                  {' — '}
                  {isPl ? bg.unlockRequirement!.labelPl : bg.unlockRequirement!.labelEn}
                </span>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      num: '08',
      title: isPl ? 'Odblokowywanie stylów kulek' : 'Unlockable Ball Styles',
      highlight: true,
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="w-4 h-4 shrink-0"
          fill="none"
          stroke={chrome.scoreText.gold}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      ),
      body: (
        <>
          <p className="mb-1.5">
            {isPl
              ? '4 nowe odblokowywane style kulek (w sekcji Style Kulek) z własnymi animacjami wybuchów odblokujesz za osiągnięcia (zapisywane w przeglądarce; dla Czaszek każdy warunek zapisuje się osobno):'
              : 'Unlock 4 new ball styles (in Ball Styles) with unique explosion effects through achievements (saved locally; each Skull condition is tracked independently):'}
          </p>
          <ul className="space-y-1 text-[13px] sm:text-sm">
            {UNLOCKABLE_BALL_STYLES.map((styleMeta) => (
              <li key={styleMeta.id} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="text-[10px] leading-[1.35rem] shrink-0"
                  style={{ color: chrome.scoreText.gold }}
                >
                  ◆
                </span>
                <span>
                  <strong className="font-semibold">
                    {isPl ? styleMeta.labelPl : styleMeta.labelEn}
                  </strong>
                  {' — '}
                  {isPl ? styleMeta.reqLabelPl : styleMeta.reqLabelEn}
                </span>
              </li>
            ))}
          </ul>
        </>
      ),
    },
  ];

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full text-white px-4 py-4 sm:px-6 sm:py-5"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      <div className="w-full max-w-[680px] flex flex-col items-center">
        <h1 className="mb-2 flex justify-center w-full" aria-label={pageTitle}>
          <TitleLogo
            theme={activeMenuTheme}
            variant="hero"
            titleText={isPl ? 'Instrukcja' : 'Game'}
            subtitleText={isPl ? 'Gry' : 'Instructions'}
            ariaLabel={pageTitle}
            className="max-w-[320px] sm:max-w-[430px]"
          />
        </h1>

        <div className="relative w-full">
          {/* Top ornamental rail matching LeaderboardTable & Options */}
          <div className="relative z-20 -mb-2 px-6 sm:px-12">
            <CrestRail
              uid={uid}
              position="top"
              accentStart={chrome.logo.accentStart}
              accentMid={chrome.logo.accentMid}
              accentEnd={chrome.logo.accentEnd}
              strokeDark={chrome.logo.strokeDark}
            />
          </div>

          {/* Main obsidian sculpted frame */}
          <div
            className="relative z-10 backdrop-blur-md rounded-[22px] overflow-hidden"
            style={{
              background: chrome.panelBg,
              border: `1px solid ${chrome.logo.rimColor}`,
              boxShadow: chrome.panelShadow,
            }}
          >
            {/* Subtle ambient halo mirroring TitleLogo */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[460px] h-[160px] rounded-full opacity-55"
              style={{
                background: `radial-gradient(ellipse at center, ${chrome.logo.haloColor} 0%, transparent 72%)`,
              }}
              aria-hidden="true"
            />

            {/* Top soft fade indicator when scrolled down */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-8 z-20 transition-opacity duration-200 ${
                canScrollUp ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                background: `linear-gradient(180deg, ${chrome.logo.strokeDark} 0%, transparent 100%)`,
              }}
            />

            {/* Scrollable container with hidden scrollbar: supports wheel hover, mouse drag, touch swipe, and keyboard */}
            <div
              ref={scrollRef}
              tabIndex={0}
              role="region"
              aria-label={pageTitle}
              onScroll={syncScrollIndicators}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endMouseDrag}
              onPointerCancel={endMouseDrag}
              className={`no-scrollbar relative z-10 overflow-y-auto overscroll-contain touch-pan-y max-h-[55vh] sm:max-h-[500px] p-3.5 sm:p-5 space-y-2.5 sm:space-y-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 select-none ${
                canScrollUp || canScrollDown
                  ? isDraggingMouse
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                  : ''
              }`}
              style={{
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
              }}
            >
              {sections.map((section) => (
                <article
                  key={section.num}
                  className="relative overflow-hidden rounded-xl px-4 py-3 sm:px-4.5 sm:py-3.5"
                  style={{
                    background: section.highlight ? chrome.podiumRowBg.gold : cardTokens.background,
                    border: `1px solid ${section.highlight ? chrome.podiumBorder.gold : cardTokens.borderColor}`,
                    boxShadow: cardTokens.boxShadow,
                  }}
                >
                  {/* Top specular glass bevel */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-0 h-[38%] rounded-b-full opacity-45"
                    style={{
                      background: `linear-gradient(180deg, ${cardTokens.topSheen} 0%, transparent 100%)`,
                    }}
                  />

                  {/* Bottom filament line */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-6 bottom-0 h-px ${
                      section.highlight ? 'opacity-80' : 'opacity-45'
                    }`}
                    style={{
                      background: `linear-gradient(90deg, transparent 0%, ${cardTokens.accentLeft} 25%, ${cardTokens.accentMid} 50%, ${cardTokens.accentRight} 75%, transparent 100%)`,
                    }}
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2.5 mb-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rotate-45 shrink-0"
                        style={{
                          backgroundColor: section.highlight ? chrome.scoreText.gold : cardTokens.accentLeft,
                        }}
                      />
                      <span
                        className="text-xs font-bold tabular-nums shrink-0"
                        style={{
                          color: section.highlight ? chrome.scoreText.gold : chrome.standardRankText,
                          fontFamily: "'Share Tech Mono', monospace",
                        }}
                      >
                        {section.num}
                      </span>
                      <h2
                        className="text-base sm:text-[17px] font-bold tracking-[0.01em] truncate"
                        style={{
                          color: section.highlight ? chrome.scoreText.gold : chrome.nameText,
                        }}
                      >
                        {section.title}
                      </h2>
                    </div>
                    {section.icon}
                  </div>

                  <div
                    className="relative z-10 text-sm sm:text-[15px] leading-relaxed pl-4"
                    style={{ color: chrome.nameText, opacity: 0.88 }}
                  >
                    {section.body}
                  </div>
                </article>
              ))}
            </div>

            {/* Bottom soft fade indicator when more content is below */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 z-20 transition-opacity duration-200 ${
                canScrollDown ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                background: `linear-gradient(0deg, ${chrome.logo.strokeDark} 0%, transparent 100%)`,
              }}
            />
          </div>

          {/* Bottom ornamental rail matching LeaderboardTable & Options */}
          <div className="relative z-20 -mt-2 px-8 sm:px-14">
            <CrestRail
              uid={uid}
              position="bottom"
              accentStart={chrome.logo.accentStart}
              accentMid={chrome.logo.accentMid}
              accentEnd={chrome.logo.accentEnd}
              strokeDark={chrome.logo.strokeDark}
            />
          </div>
        </div>

        <SculptedButton
          variant="back"
          theme={activeMenuTheme}
          size="md"
          onClick={onBack}
          className="mt-4 sm:mt-5 whitespace-nowrap"
        >
          {backLabel}
        </SculptedButton>
      </div>
    </div>
  );
};

export default InstructionsPanel;
