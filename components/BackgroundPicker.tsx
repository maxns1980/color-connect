import React, { useId, useState } from 'react';
import {
  SCENIC_BACKGROUNDS,
  BackgroundPreference,
  BackgroundTheme,
  ScenicBackgroundId,
  getUnlockedScenicBackgrounds,
  isBackgroundUnlocked,
} from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { getSculptedButtonTokens } from '../lib/buttons';
import TitleLogo from './TitleLogo';
import CrestRail from './CrestRail';
import SculptedButton from './SculptedButton';

interface BackgroundPickerProps {
  language: 'en' | 'pl';
  preference: BackgroundPreference;
  activeMenuTheme: BackgroundTheme;
  unlockedBackgroundIds: readonly ScenicBackgroundId[];
  onSelect: (next: BackgroundPreference) => void;
  onBack: () => void;
}

const BackgroundPicker: React.FC<BackgroundPickerProps> = ({
  language,
  preference,
  activeMenuTheme,
  unlockedBackgroundIds,
  onSelect,
  onBack,
}) => {
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const uid = useId().replace(/:/g, '');
  const isPl = language === 'pl';
  const chrome = getLeaderboardChromePalette(activeMenuTheme);

  const unlockedThemes = getUnlockedScenicBackgrounds(unlockedBackgroundIds);
  const collageGridClass =
    unlockedThemes.length <= 6 ? 'grid-cols-3 grid-rows-2' : 'grid-cols-4 grid-rows-3';

  const isRandom = preference === 'random';
  const randomTokens = getSculptedButtonTokens('secondary', activeMenuTheme, isRandom);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full text-white px-4 py-3 sm:px-6 sm:py-4"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      <div className="w-full max-w-[900px] flex flex-col items-center">
        <h1 className="mb-0.5 flex justify-center w-full" aria-label={isPl ? 'Tła Gry' : 'Backgrounds'}>
          <TitleLogo
            theme={activeMenuTheme}
            variant="section"
            titleText={isPl ? 'Tła Gry' : 'Backgrounds'}
            className="max-w-[320px] sm:max-w-[375px]"
          />
        </h1>
        <p
          className="mb-2.5 text-xs sm:text-sm text-center max-w-xl text-balance drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
          style={{ color: chrome.nameText, opacity: 0.88 }}
        >
          {isPl
            ? 'Wybierz oprawę graficzną menu i planszy albo pozwól losować tło przed każdą grą.'
            : 'Choose the visual scenery for menus and the game board, or rotate randomly every round.'}
        </p>

        <section
          aria-label={isPl ? 'Wybór tła gry' : 'Game background selection'}
          className="relative w-full"
        >
          {/* Top ornamental rail matching LeaderboardTable */}
          <div className="relative z-20 -mb-2 px-6 sm:px-14">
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
            className="relative z-10 backdrop-blur-md rounded-[22px] p-3 sm:p-4 space-y-2.5 sm:space-y-3 overflow-hidden"
            style={{
              background: chrome.panelBg,
              border: `1px solid ${chrome.logo.rimColor}`,
              boxShadow: chrome.panelShadow,
            }}
          >
            {/* Subtle ambient halo mirroring TitleLogo & LeaderboardTable */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[180px] rounded-full opacity-50"
              style={{
                background: `radial-gradient(ellipse at center, ${chrome.logo.haloColor} 0%, transparent 72%)`,
              }}
              aria-hidden="true"
            />

            {/* Full-width sculpted Random Rotation option */}
            <button
              type="button"
              onClick={() => onSelect('random')}
              aria-pressed={isRandom}
              className="group relative overflow-hidden w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 p-2.5 sm:px-4 sm:py-2.5 rounded-xl text-left transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 cursor-pointer"
              style={{
                background: isRandom ? chrome.podiumRowBg.gold : randomTokens.background,
                border: `1px solid ${isRandom ? chrome.podiumBorder.gold : randomTokens.borderColor}`,
                boxShadow: randomTokens.boxShadow,
              }}
            >
              {/* Top specular glass bevel */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-[40%] rounded-b-full opacity-55 transition-opacity duration-150 group-hover:opacity-80"
                style={{
                  background: `linear-gradient(180deg, ${randomTokens.topSheen} 0%, transparent 100%)`,
                }}
              />
              {/* Bottom ornamental filament */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 bottom-0 h-px opacity-60 group-hover:opacity-90 transition-opacity duration-150"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${randomTokens.accentLeft} 25%, ${randomTokens.accentMid} 50%, ${randomTokens.accentRight} 75%, transparent 100%)`,
                }}
              />

              <div className="relative z-10 flex items-center gap-3">
                <div
                  className={`w-16 h-10 sm:w-20 sm:h-11 rounded-lg overflow-hidden grid ${collageGridClass} shrink-0`}
                  style={{ border: `1px solid ${chrome.logo.rimColor}` }}
                  aria-hidden="true"
                >
                  {unlockedThemes.map((bg) => (
                    <div
                      key={bg.id}
                      className="w-full h-full overflow-hidden"
                      style={{ background: bg.fallbackGradient }}
                    >
                      {!failedIds[bg.id] && (
                        <img
                          src={bg.url}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedIds((prev) => ({ ...prev, [bg.id]: true }))
                          }
                          className="w-full h-full object-cover opacity-90"
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div>
                  <div
                    className="text-[14px] sm:text-[15px] font-bold tracking-[0.01em]"
                    style={{ color: isRandom ? chrome.scoreText.gold : chrome.nameText }}
                  >
                    {isPl ? 'Losowe tło przed każdą grą' : 'Random background every game'}
                  </div>
                  <div
                    className="text-xs leading-snug"
                    style={{ color: chrome.nameText, opacity: 0.76 }}
                  >
                    {isPl
                      ? `Losuje jedno z ${unlockedThemes.length}/${SCENIC_BACKGROUNDS.length} odblokowanych teł.`
                      : `Randomly cycles through ${unlockedThemes.length}/${SCENIC_BACKGROUNDS.length} unlocked scenes.`}
                  </div>
                </div>
              </div>

              <span
                className="relative z-10 self-end sm:self-center text-xs sm:text-[13px] font-bold tracking-[0.04em] whitespace-nowrap shrink-0"
                style={{
                  color: isRandom ? chrome.scoreText.gold : chrome.standardRankText,
                }}
              >
                {isRandom
                  ? isPl ? 'Aktywne' : 'Active'
                  : isPl ? 'Włącz losowanie' : 'Enable random'}
              </span>
            </button>

            {/* Hairline ornamental divider */}
            <div
              className="relative z-10 h-px w-full opacity-75"
              style={{ background: chrome.dividerGradient }}
              aria-hidden="true"
            />

            {/* Balanced 3x2 gallery on desktop (2x3 on tablet, 1x6 on mobile) */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SCENIC_BACKGROUNDS.map((bg) => {
                const isLocked = !isBackgroundUnlocked(bg, unlockedBackgroundIds);
                const isSelected = !isLocked && preference === bg.id;
                const isCurrentPreview = !isLocked && activeMenuTheme.id === bg.id && isRandom;
                const cardTokens = getSculptedButtonTokens('secondary', activeMenuTheme, isSelected);
                const reqText = bg.unlockRequirement
                  ? isPl
                    ? bg.unlockRequirement.labelPl
                    : bg.unlockRequirement.labelEn
                  : null;

                return (
                  <button
                    key={bg.id}
                    type="button"
                    data-bg-id={bg.id}
                    data-locked={isLocked ? 'true' : 'false'}
                    disabled={isLocked}
                    aria-disabled={isLocked}
                    aria-pressed={isLocked ? undefined : isSelected}
                    onClick={() => {
                      if (!isLocked) onSelect(bg.id);
                    }}
                    className={`group relative flex flex-col text-left rounded-xl overflow-hidden transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 ${
                      isLocked
                        ? 'cursor-not-allowed opacity-90'
                        : 'hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer'
                    }`}
                    style={{
                      background: isSelected ? chrome.podiumRowBg.gold : cardTokens.background,
                      border: `1px solid ${
                        isSelected
                          ? chrome.podiumBorder.gold
                          : isLocked
                            ? 'rgba(255, 253, 246, 0.14)'
                            : isCurrentPreview
                              ? chrome.logo.rimColor
                              : cardTokens.borderColor
                      }`,
                      boxShadow: cardTokens.boxShadow,
                    }}
                  >
                    <div
                      className="relative aspect-[16/9] w-full overflow-hidden shrink-0"
                      style={{
                        background: bg.fallbackGradient,
                        borderBottom: `1px solid ${isSelected ? chrome.podiumBorder.gold : 'rgba(255, 253, 246, 0.08)'}`,
                      }}
                    >
                      {!failedIds[bg.id] && (
                        <img
                          src={bg.url}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedIds((prev) => ({ ...prev, [bg.id]: true }))
                          }
                          className={`w-full h-full object-cover object-center transition-all duration-300 ${
                            isLocked
                              ? 'blur-[3px] grayscale-[0.6] brightness-[0.45] scale-[1.04]'
                              : 'blur-0 group-hover:scale-105'
                          }`}
                        />
                      )}
                      {isLocked ? (
                        <div
                          data-testid={`background-padlock-${bg.id}`}
                          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/35 flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <div
                            className="w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-sm shadow-[0_6px_20px_rgba(0,0,0,0.65)]"
                            style={{
                              background: 'rgba(10, 14, 26, 0.78)',
                              border: `1px solid ${chrome.logo.rimColor}`,
                            }}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="w-5 h-5"
                              fill="none"
                              stroke={chrome.scoreText.gold}
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <rect x="4" y="11" width="16" height="10" rx="2" />
                              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                            </svg>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="relative flex-1 flex flex-col justify-between px-3 py-2.5">
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="font-bold text-[14px] sm:text-[15px] leading-snug tracking-[0.01em] truncate"
                            style={{
                              color: isSelected
                                ? chrome.scoreText.gold
                                : isLocked
                                  ? 'rgba(255, 253, 246, 0.82)'
                                  : chrome.nameText,
                            }}
                          >
                            {isPl ? bg.labelPl : bg.labelEn}
                          </span>
                          {isLocked && (
                            <span
                              className="text-[11px] font-bold tracking-[0.03em] whitespace-nowrap shrink-0"
                              style={{ color: chrome.logo.accentMid, opacity: 0.9 }}
                            >
                              {isPl ? 'Zablokowane' : 'Locked'}
                            </span>
                          )}
                          {isSelected && (
                            <span
                              className="text-xs font-bold tracking-[0.03em] whitespace-nowrap shrink-0"
                              style={{ color: chrome.scoreText.gold }}
                            >
                              {isPl ? 'Aktywne' : 'Active'}
                            </span>
                          )}
                          {isCurrentPreview && (
                            <span
                              className="text-xs font-semibold tracking-[0.03em] whitespace-nowrap shrink-0"
                              style={{ color: chrome.logo.accentMid }}
                            >
                              {isPl ? 'Podgląd' : 'Current'}
                            </span>
                          )}
                        </div>
                        <p
                          className="mt-0.5 text-[11.5px] sm:text-xs leading-snug line-clamp-2"
                          style={{
                            color: isLocked ? chrome.scoreText.gold : chrome.nameText,
                            opacity: isLocked ? 0.92 : 0.76,
                          }}
                        >
                          {isLocked && reqText ? reqText : isPl ? bg.descPl : bg.descEn}
                        </p>
                      </div>
                    </div>

                    {/* Subtle bottom filament matching SculptedButton */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-5 bottom-0 h-px transition-opacity duration-150 ${
                        isSelected
                          ? 'opacity-90'
                          : isLocked
                            ? 'opacity-20'
                            : 'opacity-45 group-hover:opacity-85'
                      }`}
                      style={{
                        background: `linear-gradient(90deg, transparent 0%, ${cardTokens.accentLeft} 25%, ${cardTokens.accentMid} 50%, ${cardTokens.accentRight} 75%, transparent 100%)`,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom ornamental rail matching LeaderboardTable */}
          <div className="relative z-20 -mt-2 px-8 sm:px-16">
            <CrestRail
              uid={uid}
              position="bottom"
              accentStart={chrome.logo.accentStart}
              accentMid={chrome.logo.accentMid}
              accentEnd={chrome.logo.accentEnd}
              strokeDark={chrome.logo.strokeDark}
            />
          </div>
        </section>

        <div className="mt-3 sm:mt-4 flex justify-center">
          <SculptedButton
            variant="back"
            theme={activeMenuTheme}
            size="md"
            onClick={onBack}
            className="whitespace-nowrap"
          >
            {isPl ? 'Wróć do Opcji' : 'Back to Options'}
          </SculptedButton>
        </div>
      </div>
    </div>
  );
};

export default BackgroundPicker;
