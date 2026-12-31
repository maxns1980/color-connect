import React, { useId } from 'react';
import { BackgroundTheme } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import CrestRail from './CrestRail';

interface UpdateRelease {
  version: string;
  date: string;
  featured?: boolean;
  pl: string[];
  en?: string[];
}

const UPDATE_RELEASES: readonly UpdateRelease[] = [
  {
    version: 'Update v3.5',
    date: '01/01/2027',
    featured: true,
    pl: [
      '4 nowe style kulek do odblokowania (w Stylach Kulek): Wilczki, Planety, Owoce i Czaszki',
      'Wilczki: 20 000 pkt w jednej rundzie • Planety: łańcuch co najmniej 8 kulek • Owoce: COMBO x6 • Czaszki: seria 7 dni Wyzwania Dnia ORAZ 25 000 pkt w jednej rundzie (każdy warunek zapisuje się osobno)',
      'Limit mnożnika COMBO podniesiony z x5 do x6',
      'Dopasowane efekty wybuchów dla każdego nowego stylu: futro i łapy/kości (Wilczki), gwiazdy i pierścienie (Planety), mini owoce, sok i liście (Owoce), mini czaszki, kości i zielony dym (Czaszki)',
      'Poprawiono trwałość odblokowań i znikanie kłódki po spełnieniu warunku (localStorage) oraz zaktualizowano „Jak grać”',
      'Drobne zmiany wizualne',
      'Dodany tryb VR wersja testowa',
    ],
    en: [
      '4 new unlockable ball styles (in Ball Styles): Wolves, Planets, Fruits, and Skulls',
      'Wolves: 20,000 pts in one round • Planets: 8+ ball chain • Fruits: COMBO x6 • Skulls: 7-day Daily Challenge streak AND 25,000 pts in one round (each condition saved separately)',
      'COMBO multiplier cap raised from x5 to x6',
      'Custom explosion effects for every new style: fur, paws & bones (Wolves), stars & rings (Planets), mini fruits, juice & leaves (Fruits), mini skulls, bones & green smoke (Skulls)',
      'Fixed unlock persistence and padlock removal after meeting requirements (localStorage) and updated "How to Play"',
      'Minor visual enhancements',
      'Added test VR mode',
    ],
  },
  {
    version: 'Update v3.4',
    date: '31/12/2026',
    pl: [
      '6 nowych szerokich teł do odblokowania osiągnięciami (6 starych teł zostaje otwartych od razu)',
      'Las: 15 000 pkt w jednej rundzie • Ocean: łańcuch 7+ kulek • Egipt: Combo x4 • Zima: seria 3 dni w Wyzwaniu Dnia • Kosmos: 10 000 pkt w jednej rundzie • Cyberpunk: Combo x5',
      'Zablokowane tła mają kłódkę i opis warunku — nie można ich wybrać ani wylosować przed odblokowaniem',
      'Odblokowania zapisują się w localStorage i wyświetlają krótkie powiadomienie o nowym tle',
      'Zaktualizowana instrukcja gry „Jak grać” z listą warunków odblokowania',
    ],
    en: [
      '6 widescreen backgrounds now unlock through achievements (the 6 classic themes remain open)',
      'Enchanted Forest: 15,000 pts in one round • Ocean: 7+ ball chain • Egypt: Combo x4 • Winter: 3-day Daily Challenge streak • Cosmos: 10,000 pts in one round • Cyberpunk: Combo x5',
      'Locked themes show a padlock and unlock requirement and cannot be selected or randomly picked until earned',
      'Unlocks are saved in localStorage and trigger a brief notification banner when earned',
      'Updated "How to Play" instructions with all unlock requirements',
    ],
  },
  {
    version: 'Update v3.3',
    date: '31/12/2026',
    pl: [
      'System COMBO: łańcuchy 3+ kulek uruchamiają i przedłużają combo (4 sekundy na kolejne połączenie)',
      'Napis COMBO pojawia się już przy pierwszym połączeniu 3+ kulek, a kolejne podnoszą mnożnik do x5 (COMBO x2, x3...)',
      'Duży, półprzezroczysty, pulsujący napis COMBO na skos planszy i pasek czasu 4 s pod HUD-em',
      'Po zakończeniu czasu napis COMBO wybucha cząsteczkami w stylu aktualnych kulek; pauza zatrzymuje zegar combo',
      'Zaktualizowana instrukcja gry „Jak grać” z opisem systemu combo',
    ],
    en: [
      'COMBO system: 3+ ball chains start and extend a combo (4 seconds for the next match)',
      'The COMBO banner appears right on your first 3+ chain and scales up to x5 (COMBO x2, x3...)',
      'Large, translucent, pulsing diagonal COMBO overlay across the board and a 4s combo timer bar under the HUD',
      'When combo time expires, the COMBO text shatters into particles matching your active ball style; pause freezes the combo timer',
      'Updated "How to Play" instructions with the combo rules',
    ],
  },
  {
    version: 'Update v3.2',
    date: '30/12/2026',
    pl: [
      'Efektowne wybuchy kulek, inny efekt dla każdego stylu',
      'Intensywność zależna od długości łańcucha: fala uderzeniowa (4–5), błysk, wstrząs planszy i większy animowany napis z punktami (6+)',
      'Najmocniejsze wybuchy Bomby Kolorowej i Bomby Kulki z falą uderzeniową na całą planszę',
    ],
    en: [
      'Spectacular ball explosions with a unique effect for each style',
      'Chain-scaled intensity: shockwave ring (4–5), board flash, subtle shake, and larger animated score popup (6+)',
      'Massive Color Bomb and Bomb Ball blasts with full-board shockwaves',
    ],
  },
  {
    version: 'Update v3.1',
    date: '30/12/2026',
    pl: [
      'Wyzwanie Dnia: ta sama plansza dla wszystkich graczy, osobny ranking dnia i licznik serii dni',
      'Pauza z zakrytą planszą i odliczaniem wznowienia',
      'Podpowiedź po 5 sekundach bezczynności',
      'Szybki restart przyciskiem „Od nowa” (klawisz R)',
      'Automatyczne mieszanie planszy, gdy zabraknie możliwych ruchów',
      'Przełącznik rankingu Ogólny / Dzienny',
    ],
    en: [
      'Daily Challenge: same board for all players, separate daily ranking and streak counter',
      'Pause with fully covered board and 3-2-1 resume countdown',
      'Idle hint after 5 seconds of inactivity',
      'Quick restart with the "Restart" button (R key)',
      'Automatic board shuffle when no moves remain',
      'General / Daily leaderboard switcher',
    ],
  },
  {
    version: 'Update v3.0',
    date: '29/12/2026',
    pl: [
      'Nowe rzeźbione logo gry i spójna oprawa ekranów',
      'Odświeżona tabela Top 10 i Top 3 z medalionami podium',
      'Automatyczne dopasowanie planszy i rozszerzony wybór teł',
    ],
    en: [
      'New sculpted game emblem and cohesive screen styling',
      'Redesigned Top 10 & Top 3 leaderboards with podium medallions',
      'Device-aware board scaling and expanded background picker',
    ],
  },
  {
    version: 'Update v2.5',
    date: '18/08/2025',
    pl: [
      'Nowe ilustrowane tła graficzne gry',
      'Wybór tła w Opcjach i szybka zmiana podczas gry',
    ],
    en: [
      'New illustrated game backgrounds',
      'Background picker in Options and quick live switch',
    ],
  },
  {
    version: 'Update v2.1',
    date: '06/06/2025',
    pl: [
      '2 dodatkowe utwory: Nie Pytaj i Elektro Rytm',
      'Dodano dźwięk i animację Bomby Kolorowej',
    ],
  },
];

interface UpdateModalProps {
  theme: BackgroundTheme | null;
  onClose: () => void;
}

const ReleaseBulletList: React.FC<{
  label: string;
  items: string[];
  labelColor: string;
  bulletColor: string;
  textColor: string;
}> = ({ label, items, labelColor, bulletColor, textColor }) => (
  <div>
    <h3
      className="text-[11px] font-bold tracking-[0.16em] uppercase mb-1"
      style={{ color: labelColor }}
    >
      {label}
    </h3>
    <ul className="space-y-1 text-[13px] sm:text-sm leading-snug" style={{ color: textColor }}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <span
            aria-hidden="true"
            className="text-[10px] leading-[1.35rem] shrink-0"
            style={{ color: bulletColor }}
          >
            ◆
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

const UpdateModal: React.FC<UpdateModalProps> = ({ theme, onClose }) => {
  const uid = useId().replace(/:/g, '');
  const chrome = getLeaderboardChromePalette(theme);

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-[2px] flex items-center justify-center z-50 p-3 sm:p-4"
      aria-modal="true"
      role="dialog"
      aria-label="Changelog"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[490px]"
        style={{ fontFamily: "'Outfit', sans-serif" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top ornamental rail matching LeaderboardTable */}
        <div className="relative z-20 -mb-2 px-5 sm:px-8">
          <CrestRail
            uid={uid}
            position="top"
            accentStart={chrome.logo.accentStart}
            accentMid={chrome.logo.accentMid}
            accentEnd={chrome.logo.accentEnd}
            strokeDark={chrome.logo.strokeDark}
          />
        </div>

        {/* Sculpted obsidian surface */}
        <div
          className="relative z-10 rounded-[22px] backdrop-blur-md overflow-hidden px-4 py-4 sm:px-6 sm:py-5"
          style={{
            background: chrome.panelBg,
            border: `1px solid ${chrome.logo.rimColor}`,
            boxShadow: chrome.panelShadow,
          }}
        >
          {/* Ambient radial glow mirroring TitleLogo halo */}
          <div
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[340px] h-[160px] rounded-full opacity-55"
            style={{
              background: `radial-gradient(ellipse at center, ${chrome.logo.haloColor} 0%, transparent 72%)`,
            }}
            aria-hidden="true"
          />

          {/* Top bar: subtle hint + accessible close control */}
          <div className="relative flex items-center justify-between gap-2 mb-3">
            <span
              className="text-[11px] font-bold tracking-[0.18em] uppercase"
              style={{ color: chrome.headerText }}
            >
              Changelog
            </span>
            <p
              className="text-[11px] tracking-[0.04em]"
              style={{ color: chrome.dateText, fontFamily: "'Share Tech Mono', monospace" }}
            >
              Tap anywhere to close
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close update log"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-base leading-none transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 shrink-0"
              style={{ color: chrome.nameText, border: `1px solid ${chrome.logo.rimColor}` }}
            >
              ×
            </button>
          </div>

          <div
            className="h-px w-full mb-3"
            style={{ background: chrome.dividerGradient }}
            aria-hidden="true"
          />

          {/* Scrollable release list */}
          <div
            className="relative max-h-[72vh] overflow-y-auto pr-1 space-y-3"
            style={{ scrollbarWidth: 'thin', scrollbarColor: `${chrome.logo.rimColor} transparent` }}
          >
            {UPDATE_RELEASES.map((release, idx) => {
              const isFeatured = Boolean(release.featured);
              return (
                <React.Fragment key={release.version}>
                  <section
                    className={`rounded-xl ${isFeatured ? 'p-3.5 sm:p-4' : 'px-2.5 py-2 sm:px-3'}`}
                    style={
                      isFeatured
                        ? {
                            background: chrome.podiumRowBg.gold,
                            border: `1px solid ${chrome.podiumBorder.gold}`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-baseline justify-between gap-3 mb-2">
                      <h2
                        className={`font-extrabold tracking-[0.03em] leading-tight ${
                          isFeatured ? 'text-xl sm:text-[22px]' : 'text-lg sm:text-[19px]'
                        }`}
                        style={{
                          color: isFeatured ? chrome.scoreText.gold : chrome.nameText,
                          textShadow: isFeatured ? '0 0 18px rgba(244, 202, 115, 0.32)' : 'none',
                        }}
                      >
                        {release.version}
                      </h2>
                      <span
                        className="text-xs font-medium tabular-nums tracking-[0.04em] shrink-0"
                        style={{ color: chrome.dateText, fontFamily: "'Share Tech Mono', monospace" }}
                      >
                        {release.date}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <ReleaseBulletList
                        label="Polski"
                        items={release.pl}
                        labelColor={chrome.logo.accentStart}
                        bulletColor={isFeatured ? chrome.logo.accentMid : chrome.logo.accentStart}
                        textColor={chrome.nameText}
                      />
                      {release.en && (
                        <ReleaseBulletList
                          label="English"
                          items={release.en}
                          labelColor={chrome.logo.accentEnd}
                          bulletColor={isFeatured ? chrome.logo.accentMid : chrome.logo.accentEnd}
                          textColor={chrome.nameText}
                        />
                      )}
                    </div>
                  </section>

                  {!isFeatured && idx < UPDATE_RELEASES.length - 1 && (
                    <div
                      className="h-px w-full opacity-55"
                      style={{ background: chrome.dividerGradient }}
                      aria-hidden="true"
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Bottom ornamental rail matching LeaderboardTable */}
        <div className="relative z-20 -mt-2 px-7 sm:px-10">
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
    </div>
  );
};

export default UpdateModal;
