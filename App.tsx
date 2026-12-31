
import React, { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import GameBoard from './components/GameBoard';
import BallCell from './components/BallCell';
import SceneBackdrop from './components/SceneBackdrop';
import BackgroundPicker from './components/BackgroundPicker';
import MusicOptions from './components/MusicOptions';
import BallStyleOptions from './components/BallStyleOptions';
import GridSizeOptions from './components/GridSizeOptions';
import InstructionsPanel from './components/InstructionsPanel';
import TitleLogo from './components/TitleLogo';
import LogoChainOverlay from './components/LogoChainOverlay';
import NewYearFireworks from './components/NewYearFireworks';
import NewYear2027Popup from './components/NewYear2027Popup';
import { isNewYearFireworksDate } from './lib/newYearFireworks';
import LeaderboardTable from './components/LeaderboardTable';
import UpdateModal from './components/UpdateModal';
import SculptedButton from './components/SculptedButton';
import GameHud from './components/GameHud';
import PauseOverlay from './components/PauseOverlay';
import CrestRail from './components/CrestRail';
import VideoCarousel from './components/VideoCarousel';
import BuyMeACoffeeLink from './components/BuyMeACoffeeLink';
import { formatLeaderboardScore, getLeaderboardChromePalette } from './lib/leaderboard';
import { getSculptedButtonTokens } from './lib/buttons';
import { MUSIC_TRACKS, pickRandomMusicTrack, resolvePlaybackMusicPath } from './lib/music';
import {
  BACKGROUND_STORAGE_KEY,
  BackgroundPreference,
  BackgroundTheme,
  BackgroundUnlockProgress,
  ScenicBackgroundId,
  UNLOCKED_BACKGROUNDS_STORAGE_KEY,
  evaluateBackgroundUnlocks,
  findBackgroundThemeById,
  findBackgroundThemeByUrl,
  getNextScenicBackgroundId,
  isBackgroundUnlocked,
  parseStoredBackgroundPreference,
  parseStoredUnlockedBackgrounds,
  pickRandomScenicTheme,
  resolveGameBackground,
  resolveMenuBackground,
} from './lib/backgrounds';
import { computeGameAreaScale, detectDefaultGridSize } from './lib/device';
import {
  PausePhase,
  RESUME_COUNTDOWN_SECONDS,
  canTogglePause,
  getNextPausePhaseOnShortcut,
  isBoardCovered,
  isPauseShortcutKey,
  isTimerActive,
  shouldIgnorePauseKey,
  shouldPauseMusic,
} from './lib/pause';
import {
  SHUFFLE_ANIMATION_DURATION_MS,
  hasPossibleMoves,
  shuffleBoardWithMove,
} from './lib/boardShuffle';
import {
  computeRefilledBoard,
  isChainValidOnBoard,
  shouldTriggerDeferredShuffle,
} from './lib/boardRefill';
import {
  applyVrChainStep,
  checkImmersiveVrSupport,
  requestImmersiveVrSession,
} from './lib/vrSupport';
import {
  IDLE_HINT_DELAY_MS,
  canShowIdleHint,
  findHintChain,
} from './lib/idleHint';
import {
  RESTART_CONFIRM_WINDOW_MS,
  createRestartConfirmation,
  isRestartShortcutKey,
  shouldIgnoreRestartKey,
} from './lib/restart';
import {
  DAILY_STREAK_STORAGE_KEY,
  DailyStreakState,
  GameMode,
  createDailyRng,
  createSeededInitialBoard,
  generateSeededBall,
  getUtcDateString,
  getVisibleStreakCount,
  parseDailyStreak,
  updateDailyStreak,
} from './lib/dailyChallenge';
import { formatLocalDateDDMMYYYY } from './lib/dateFormat';
import {
  ComboShatterEvent,
  ExplosionBurstBall,
  ExplosionBurstEvent,
  getBoardShakeTier,
} from './lib/explosions';
import {
  ComboState,
  advanceComboRemaining,
  applyComboMatch,
  createInitialComboState,
  expireComboState,
  getComboThemeColors,
} from './lib/combo';
import {
  BALL_STYLE_STORAGE_KEY,
  BallStyleUnlockProgress,
  SKULL_DAILY_STREAK_MET_STORAGE_KEY,
  SKULL_SCORE_MET_STORAGE_KEY,
  SkullUnlockConditionsState,
  UNLOCKED_BALL_STYLES_STORAGE_KEY,
  UnlockableBallStyleId,
  evaluateBallStyleUnlocks,
  findUnlockableBallStyleMeta,
  isBallStyleUnlocked,
  parseStoredBallStyle,
  readSkullConditionsFromStorage,
  readUnlockedBallStylesFromStorage,
  writeSkullConditionsToStorage,
  writeUnlockedBallStylesToStorage,
} from './lib/ballStyleUnlocks';
import {
  BEST_SCORE_STORAGE_KEY,
  HIGHEST_COMBO_STORAGE_KEY,
  LONGEST_CHAIN_STORAGE_KEY,
  recordPlayerRecordsInStorage,
  syncRetroactiveUnlocksFromStorage,
} from './lib/playerStats';
import { BoardState, CellState, BallColor, SelectedBallEntity, Position, Ball, HighScoreEntry, BallStyle, ExplosionEffect, GridSizeOption } from './types';
import { 
  BOARD_ROWS, BOARD_COLS, BALL_COLORS, MIN_MATCH_LENGTH, 
  MAX_HIGH_SCORES, TOP_SCORES_TO_DISPLAY, 
  SMARTPHONE_CELL_SIZE_PX, 
  DISSOLVE_ANIMATION_DURATION_MS,
  FALL_ANIMATION_DURATION_MS, 
  EXPLOSION_ANIMATION_DURATION_MS, 
  SMALL_EXPLOSION_ANIMATION_DURATION_MS,
  COLOR_BOMB_SPAWN_CHANCE, COLOR_BOMB_EFFECT_POINTS_PER_BALL,
  UNIVERSAL_BOMB_SPAWN_CHANCE, UNIVERSAL_BOMB_EFFECT_POINTS_PER_BALL, UNIVERSAL_BOMB_RADIUS,
} from './constants';
import { supabase } from './supabaseClient';

const VrGameExperience = React.lazy(() => import('./components/VrGameExperience'));

const GAME_DURATION_SECONDS = 60;
const DEFAULT_FONT_FAMILY = "'Share Tech Mono', monospace";
const NINTENDO_FONT_FAMILY = "'Press Start 2P', cursive";
const POLITYK_FONT_FAMILY = "'Merriweather', serif";

const generateRandomBall = (allowPowerUps: boolean = true, preventUniversalBomb: boolean = false): Ball => {
  const color = BALL_COLORS[Math.floor(Math.random() * BALL_COLORS.length)];
  let powerUpType: Ball['powerUpType'] | undefined = undefined;

  if (allowPowerUps) {
    const rand = Math.random();
    if (rand < COLOR_BOMB_SPAWN_CHANCE) {
      powerUpType = 'colorBomb';
    } else if (rand < COLOR_BOMB_SPAWN_CHANCE + UNIVERSAL_BOMB_SPAWN_CHANCE && !preventUniversalBomb) {
      powerUpType = 'universalBomb';
    }
  }
  
  return { 
    id: crypto.randomUUID(), 
    color,
    ...(powerUpType && { powerUpType }) 
  };
};

type Language = 'en' | 'pl';

const allTranslations = {
  selectLanguageTitle: { en: "Select Language", pl: "Wybierz Język" },
  languagePolish: { en: "Polski", pl: "Polski" },
  languageEnglish: { en: "English", pl: "English" },
  welcome_title: { en: "Color Connect", pl: "Color Connect" },
  welcome_subtitle: { en: "A fast-paced ball connecting puzzle game.", pl: "Szybka gra logiczna polegająca na łączeniu kulek." },
  welcome_instructions_button_text: { en: "How to Play", pl: "Jak Grać?" },
  welcome_options_button_text: { en: "Opcje", pl: "Opcje" }, 
  welcome_full_leaderboard_button_text: { en: "Full Leaderboard", pl: "Pełna Tablica Wyników"},
  welcome_top_scores_title: { en: `TOP 3 HIGH SCORES`, pl: `TOP 3 HIGH SCORES` },
  welcome_score_label: { en: "Score", pl: "Wynik" }, 
  welcome_date_label: { en: "Date", pl: "Data" }, 
  welcome_no_high_scores: { en: "No high scores yet. Be the first!", pl: "Brak najlepszych wyników. Bądź pierwszy!" },
  welcome_start_button_text: { en: "Start Game", pl: "Rozpocznij Grę" },
  welcome_start_button_aria: { en: "Start Game", pl: "Rozpocznij Grę" },
  enter_vr_button_text: { en: "Tryb VR Quest 3 (TEST)", pl: "Tryb VR Quest 3 (TEST)" },
  enter_vr_button_aria: { en: "Tryb VR Quest 3 (TEST)", pl: "Tryb VR Quest 3 (TEST)" },
  vr_not_supported_message: {
    en: "VR mode requires a WebXR-capable browser (e.g. Meta Quest 3 Browser).",
    pl: "Tryb VR wymaga przeglądarki z obsługą WebXR (np. Meta Quest 3 Browser).",
  },
  vr_start_error_message: {
    en: "Could not start the VR session. Check WebXR permissions and try again.",
    pl: "Nie udało się uruchomić sesji VR. Sprawdź uprawnienia WebXR i spróbuj ponownie.",
  },
  welcome_footer_built_with: { en: "Built with Gemini", pl: "Stworzone z Gemini" },
  instructions_page_title: { en: "Game Instructions", pl: "Instrukcja Gry" },
  instructions_back_button_text: { en: "Back to Menu", pl: "Powrót do Menu" },
  welcome_instructions_p1: { en: `Connect ${MIN_MATCH_LENGTH} or more balls of the same color, horizontally or vertically.`, pl: `Połącz ${MIN_MATCH_LENGTH} lub więcej kulek tego samego koloru, poziomo lub pionowo.` },
  welcome_instructions_p2: { en: `You have ${GAME_DURATION_SECONDS / 60} minute to score as high as you can!`, pl: `Masz ${GAME_DURATION_SECONDS / 60} minutę, aby zdobyć jak najwięcej punktów!` },
  welcome_time_bonus_info: { en: "Connecting longer chains grants time bonuses: 4 balls = +2s, 5 = +4s, 6 = +6s, 7 = +8s, 8 = +10s, >8 = +12s.", pl: "Dłuższe łańcuchy dają bonusy czasowe: 4 kulki = +2s, 5 = +4s, 6 = +6s, 7 = +8s, 8 = +10s, >8 = +12s." },
  welcome_scoring_info: { en: "Points are awarded using the formula: (number of connected balls)² × 10.", pl: "Punkty są przyznawane według wzoru: (liczba połączonych kulek)² × 10." },
  welcome_scoring_example: { en: "For example, connecting 3 balls gives 3×3×10 = 90 points.", pl: "Na przykład, połączenie 3 kulek daje 3×3×10 = 90 punktów." },
  welcome_combo_info: {
    en: "Combo starts when you connect 3 or more balls (showing \"COMBO\"). Each next 3+ chain within 4 seconds raises the score multiplier up to x6 (COMBO x2, x3, x4, x5, x6) and refreshes the 4-second timer. 2-ball connections do not count toward combo.",
    pl: "Combo zaczyna się przy połączeniu 3 lub więcej kulek (napis „COMBO”). Kolejne połączenia 3+ kulek w ciągu 4 sekund podnoszą mnożnik punktów do x6 (COMBO x2, x3, x4, x5, x6) i odświeżają zegar do pełnych 4 sekund. Połączenia 2 kulek nie liczą się do combo."
  },
  welcome_powerup_color_bomb_title: { en: "Power-up: Color Bomb!", pl: "Ulepszenie: Bomba Kolorowa!" },
  welcome_powerup_color_bomb_desc: { en: "A special, visibly pulsating ball. If included in a match, it clears ALL other balls of ITS color from the board! Extra balls cleared by the bomb give bonus points. It will not destroy Universal Bombs.", pl: "Specjalna, widocznie pulsująca kulka. Jeśli jest częścią dopasowania, usuwa WSZYSTKIE inne kulki JEJ koloru z planszy! Dodatkowe kulki usunięte przez bombę dają punkty bonusowe. Nie niszczy Bomb Kulek." },
  welcome_powerup_universal_bomb_title: { en: "Power-up: Bomb Ball!", pl: "Ulepszenie: Bomba Kulka!" },
  welcome_powerup_universal_bomb_icon_alt: { en: "Bomb Ball icon", pl: "Ikona Bomby Kulki" },
  welcome_powerup_universal_bomb_desc: { 
    en: "A special bomb ball. Max one on board. It cannot be used to start a chain. It can only be added to an existing chain of 2 or more same-colored balls. When included in such a match, it explodes, destroying all balls within a 2-cell radius. Extra balls destroyed give bonus points.", 
    pl: "Specjalna bomba kulka. Maksymalnie jedna na planszy. Nie można jej użyć do rozpoczęcia łańcucha. Może być dołączona tylko do istniejącego łańcucha składającego się z 2 lub więcej kulek tego samego koloru. Gdy jest częścią takiego dopasowania, eksploduje, niszcząc wszystkie kulki w promieniu 2 pól. Dodatkowe kulki zniszczone przez bombę dają punkty bonusowe." 
  },
  options_main_title: { en: "Options", pl: "Opcje" },
  options_music_button_text: { en: "Music Options", pl: "Opcje Muzyki" },
  options_graphics_button_text: { en: "Ball Styles", pl: "STANDARDOWE STYLE KULEK" },
  options_backgrounds_button_text: { en: "Backgrounds", pl: "Tła Gry" },
  options_grid_size_button_text: { en: "Grid & Ball Size", pl: "Rozmiar Siatki i Kulek"},
  options_back_button_text: { en: "Back to Menu", pl: "Powrót do Menu" }, 
  graphics_options_custom_styles_button_text: { en: "Custom Styles", pl: "NIESTANDARDOWE STYLE KULEK" }, 
  game_next_background_label: { en: "Next Background", pl: "Zmień tło" },
  music_options_page_title: { en: "Music Options", pl: "Opcje Muzyki" },
  options_volume_label: { en: "Volume", pl: "Głośność" },
  options_volume_aria_label: { en: "Music volume slider", pl: "Suwak głośności muzyki"},
  options_back_to_main_options_button_text: { en: "Back to Options", pl: "Wróć do Opcji" }, 
  music_track_1_name: { en: "Chill Vibes", pl: "Relaksujące Wibracje" },
  music_track_2_name: { en: "Upbeat Energy", pl: "Energiczny Rytm" },
  music_track_3_name: { en: "Focused Flow", pl: "Skupiony Przepływ" },
  music_track_4_name: { en: "Arcade Classic", pl: "Spokój i miłość" },
  music_track_5_name: { en: "Synth Dreams", pl: "Syntezatorowe Sny" },
  music_track_6_name: { en: "Retro Future", pl: "Retro Przyszłość" },
  music_track_7_name: { en: "Lo-Fi Beats", pl: "Lo-Fi Bity" },
  music_track_8_name: { en: "Action Pulse", pl: "Puls Relaksu" },
  music_track_9_name: { en: "Don't Ask", pl: "Nie Pytaj" },
  music_track_10_name: { en: "Electro Flow", pl: "Elektro Rytm" },
  graphics_options_page_title: { en: "Ball Styles", pl: "Style Kulek" }, 
  graphics_options_ball_style_label: { en: "Ball Style", pl: "Styl Kulek" },
  graphics_options_style_default: { en: "Default Balls", pl: "Domyślne Kulki" },
  graphics_options_style_heart: { en: "Hearts", pl: "Serca" },
  graphics_options_style_gemstone: { en: "Gemstones", pl: "Klejnoty" },
  graphics_options_style_square: { en: "Minimalist Squares", pl: "Minimalistyczne Kwadraty" },
  graphics_options_style_custom_png: { en: "Custom PNG Images", pl: "Własne Grafiki PNG" },
  graphics_options_preview_label: { en: "Preview:", pl: "Podgląd:" },
  custom_styles_page_title: { en: "Custom Styles", pl: "Niestandardowe Style" },
  graphics_options_style_nintendo_png: { en: "Nintendo PNG Style", pl: "Styl Nintendo PNG" },
  graphics_options_style_polityk_png: { en: "Politician PNG Style", pl: "Styl Polityk PNG" },
  graphics_options_style_flag_png: { en: "Flag PNG Style", pl: "Styl Flagi PNG" },
  graphics_options_style_flag2_png: { en: "Flag 2 PNG Style", pl: "Styl Flagi 2 PNG" },
  graphics_options_style_wolf_png: { en: "Wolves", pl: "Wilczki" },
  graphics_options_style_planet_png: { en: "Planets", pl: "Planety" },
  graphics_options_style_fruit_png: { en: "Fruits", pl: "Owoce" },
  graphics_options_style_skull_png: { en: "Skulls", pl: "Czaszki" },
  grid_size_options_page_title: { en: "Grid & Ball Size", pl: "Rozmiar Siatki i Kulek" },
  grid_size_option_smartphone_label: { en: "Smartphone Size", pl: "Rozmiar pod Smartfon" },
  grid_size_option_smartphone_desc: { en: "Optimized for smaller screens (60px cells).", pl: "Zoptymalizowany dla mniejszych ekranów (komórki 60px)." },
  grid_size_option_medium_label: { en: "Medium Size", pl: "Rozmiar Średni" },
  grid_size_option_medium_desc: { en: "Larger elements for better visibility (75px cells).", pl: "Większe elementy dla lepszej widoczności (komórki 75px)." },
  grid_size_option_large_label: { en: "Large Size", pl: "Rozmiar Duży" },
  grid_size_option_large_desc: { en: "Maximum size for comfort on large screens (90px cells).", pl: "Maksymalny rozmiar dla komfortu na dużych ekranach (komórki 90px)." },
  grid_size_option_xlarge_label: { en: "X Large Size", pl: "Rozmiar X Duży" },
  grid_size_option_xlarge_desc: { en: "Extra large for maximum comfort on very large screens (105px cells).", pl: "Bardzo duży dla maksymalnego komfortu na bardzo dużych ekranach (komórki 105px)." },
  full_leaderboard_page_title: { en: "Top 10 High Scores", pl: "Top 10 Wyników" },
  game_header_title: { en: "Color Connect", pl: "Color Connect" },
  game_score_display_label: { en: "Score", pl: "Wynik" },
  game_time_display_label: { en: "Time", pl: "Czas" },
  game_rank_label: { en: "Rank:", pl: "Miejsce w rankingu:" },
  game_reset_button_text: { en: "Back to Menu", pl: "Powrót do menu" },
  game_reset_button_aria: { en: "Back to Menu", pl: "Powrót do Menu" },
  game_restart_button_text: { en: "Restart", pl: "Od nowa" },
  game_restart_confirm_text: { en: "Sure?", pl: "Na pewno?" },
  game_restart_button_aria: { en: "Restart game (R). Click twice to confirm.", pl: "Rozpocznij rundę od nowa (R). Kliknij dwukrotnie, aby potwierdzić." },
  game_restart_confirm_aria: { en: "Click again or press R within 3 seconds to restart", pl: "Kliknij ponownie lub naciśnij R w ciągu 3 sekund, aby zrestartować" },
  game_pause_button_text: { en: "Pause", pl: "Pauza" },
  game_pause_button_aria: { en: "Pause game (Esc or P)", pl: "Wstrzymaj grę (Esc lub P)" },
  pause_title: { en: "Pause", pl: "Pauza" },
  pause_resume_button_text: { en: "Resume", pl: "Wznów" },
  pause_restart_button_text: { en: "Restart", pl: "Od nowa" },
  pause_menu_button_text: { en: "Menu", pl: "Menu" },
  pause_resuming_label: { en: "Resuming in", pl: "Wznowienie za" },
  pause_hint_shortcut: { en: "Press Esc or P to resume", pl: "Naciśnij Esc lub P, aby wznowić" },
  shuffle_no_moves_message: { en: "No moves — shuffling the board!", pl: "Brak ruchów — mieszam planszę!" },
  game_footer_instruction: { en: "Drag to connect balls. Horizontal or vertical lines.", pl: "Przeciągnij, aby połączyć kulki. Linie poziome lub pionowe." },
  gameover_title: { en: "Game Over", pl: "Koniec Gry" },
  gameover_times_up_message: { en: "Time's up!", pl: "Czas minął!" },
  gameover_no_moves_message: { en: "No more moves!", pl: "Brak ruchów!" },
  gameover_your_score_label: { en: "Your Score", pl: "Twój Wynik" },
  gameover_back_to_welcome_button_text: { en: "Back to Menu", pl: "Powrót do Menu" },
  gameover_back_to_welcome_button_aria: { en: "Play Again - Back to Menu", pl: "Zagraj Ponownie - Powrót do Menu" },
  highscore_new_title: { en: "New High Score!", pl: "Nowy Rekord!" },
  highscore_enter_name_label: { en: "Enter your name (max 15 chars):", pl: "Wpisz swoje imię (max 15 znaków):" },
  highscore_player_name_input_aria: { en: "Player name for high score", pl: "Imię gracza dla najlepszego wyniku" },
  highscore_submit_button_text: { en: "Submit Score", pl: "Zapisz Wynik" },
  highscore_submit_button_aria: { en: "Submit Score", pl: "Zapisz Wynik" },
  api_loading_scores: { en: "Loading scores...", pl: "Ładowanie wyników..." },
  api_error_load_scores: { en: "Error loading scores. Please try again later.", pl: "Błąd ładowania wyników. Spróbuj ponownie później." },
  api_error_submit_score: { en: "Error submitting score. Please try again.", pl: "Błąd zapisu wyniku. Spróbuj ponownie." },
  popup_update_close_button: { en: "Close", pl: "Zamknij" },
  daily_challenge_button_text: { en: "Daily Challenge", pl: "Wyzwanie Dnia" },
  daily_challenge_button_aria: { en: "Start Daily Challenge", pl: "Rozpocznij Wyzwanie Dnia" },
  daily_challenge_hud_label: { en: "Daily Challenge", pl: "Wyzwanie Dnia" },
  daily_leaderboard_title: { en: "Daily Ranking", pl: "Ranking Dnia" },
  daily_leaderboard_empty: { en: "No daily scores yet. Be the first today!", pl: "Brak wyników dnia. Bądź pierwszy dziś!" },
  leaderboard_tab_general: { en: "General", pl: "Ogólny" },
  leaderboard_tab_daily: { en: "Daily", pl: "Dzienny" },
  daily_streak_aria: { en: "Daily challenge streak: {count} days", pl: "Seria Wyzwania Dnia: {count} dni" },
  daily_retry_button_text: { en: "Play Again", pl: "Zagraj ponownie" },
};

const AnimatedScore: React.FC<{ finalScore: number }> = ({ finalScore }) => {
  const [displayScore, setDisplayScore] = useState(0);
  const scoreRef = useRef(0);

  useEffect(() => {
    if (finalScore === 0) return;
    
    let startTime: number | null = null;
    const duration = 2000;

    const animationFrame = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percentage = Math.min(progress / duration, 1);
      
      const newScore = Math.floor(finalScore * percentage);
      
      if (scoreRef.current !== newScore) {
        scoreRef.current = newScore;
        setDisplayScore(newScore);
      }

      if (progress < duration) {
        requestAnimationFrame(animationFrame);
      } else {
        setDisplayScore(finalScore);
      }
    };

    requestAnimationFrame(animationFrame);

  }, [finalScore]);

  return <span className="text-6xl sm:text-7xl font-semibold text-yellow-400">{displayScore.toLocaleString()}</span>;
};

// One-time cleanup of unlocks granted by the removed temporary TEST button.
// Subsequent achievement unlocks persist normally in localStorage.
const TEST_UNLOCK_RESET_KEY = 'colorConnectPostTestLockResetV1';
if (typeof window !== 'undefined') {
  try {
    if (!window.localStorage.getItem(TEST_UNLOCK_RESET_KEY)) {
      window.localStorage.removeItem(UNLOCKED_BACKGROUNDS_STORAGE_KEY);
      window.localStorage.removeItem(UNLOCKED_BALL_STYLES_STORAGE_KEY);
      window.localStorage.removeItem(SKULL_DAILY_STREAK_MET_STORAGE_KEY);
      window.localStorage.removeItem(SKULL_SCORE_MET_STORAGE_KEY);
      window.localStorage.setItem(TEST_UNLOCK_RESET_KEY, 'true');
    }
    // Always re-evaluate unlock rules retroactively on load from saved localStorage
    // records (daily streak, best score, longest chain, highest combo).
    // Never unlocks anything based on online leaderboard player names.
    const synced = syncRetroactiveUnlocksFromStorage(window.localStorage);
    const savedStyle = window.localStorage.getItem(BALL_STYLE_STORAGE_KEY);
    if (savedStyle && parseStoredBallStyle(savedStyle, synced.unlockedBallStyles) === 'default' && savedStyle !== 'default') {
      window.localStorage.setItem(BALL_STYLE_STORAGE_KEY, 'default');
    }
    const savedBg = window.localStorage.getItem(BACKGROUND_STORAGE_KEY);
    if (
      savedBg &&
      savedBg !== 'random' &&
      !isBackgroundUnlocked(savedBg as ScenicBackgroundId, synced.unlockedBackgrounds)
    ) {
      window.localStorage.setItem(BACKGROUND_STORAGE_KEY, 'random');
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [languageSelected, setLanguageSelected] = useState<boolean>(false);
  const [show2027Popup, setShow2027Popup] = useState<boolean>(false);
  const hasShown2027PopupRef = useRef<boolean>(false);
  const [showInstructionsPage, setShowInstructionsPage] = useState<boolean>(false); 
  const [showOptionsPage, setShowOptionsPage] = useState<boolean>(false); 
  const [currentOptionsView, setCurrentOptionsView] = useState<'main' | 'music' | 'graphics' | 'graphics_custom' | 'backgrounds' | 'grid_size'>('main');
  const [unlockedBallStyles, setUnlockedBallStyles] = useState<UnlockableBallStyleId[]>(() => {
    if (typeof window === 'undefined') return [];
    return readUnlockedBallStylesFromStorage(window.localStorage);
  });
  const unlockedBallStylesRef = useRef<UnlockableBallStyleId[]>(unlockedBallStyles);
  unlockedBallStylesRef.current = unlockedBallStyles;

  const [skullConditions, setSkullConditions] = useState<SkullUnlockConditionsState>(() => {
    if (typeof window === 'undefined') return { dailyStreak7Met: false, score25000Met: false };
    return readSkullConditionsFromStorage(window.localStorage);
  });
  const skullConditionsRef = useRef<SkullUnlockConditionsState>(skullConditions);
  skullConditionsRef.current = skullConditions;

  const [ballStyle, setBallStyle] = useState<BallStyle>(() => {
    if (typeof window === 'undefined') return 'default';
    try {
      const initialUnlocked = readUnlockedBallStylesFromStorage(window.localStorage);
      return parseStoredBallStyle(window.localStorage.getItem(BALL_STYLE_STORAGE_KEY), initialUnlocked);
    } catch {
      return 'default';
    }
  });
  const [currentGridSizeOption, setCurrentGridSizeOption] = useState<GridSizeOption>(() => detectDefaultGridSize());
  const hasUserSelectedGridSizeRef = useRef<boolean>(false);
  const [showFullLeaderboardPage, setShowFullLeaderboardPage] = useState<boolean>(false);
  const [currentMusicPath, setCurrentMusicPath] = useState<string>(() => pickRandomMusicTrack().path);
  const [musicVolume, setMusicVolume] = useState<number>(0.4); 
  const [showUpdatePopup, setShowUpdatePopup] = useState<boolean>(true);

  const [unlockedBackgrounds, setUnlockedBackgrounds] = useState<ScenicBackgroundId[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return parseStoredUnlockedBackgrounds(
        window.localStorage.getItem(UNLOCKED_BACKGROUNDS_STORAGE_KEY)
      );
    } catch {
      return [];
    }
  });
  const unlockedBackgroundsRef = useRef<ScenicBackgroundId[]>(unlockedBackgrounds);
  unlockedBackgroundsRef.current = unlockedBackgrounds;

  type UnlockToastItem =
    | { kind: 'background'; id: ScenicBackgroundId }
    | { kind: 'ballStyle'; id: UnlockableBallStyleId };

  const [unlockToastQueue, setUnlockToastQueue] = useState<UnlockToastItem[]>([]);
  useEffect(() => {
    if (unlockToastQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setUnlockToastQueue((prev) => prev.slice(1));
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [unlockToastQueue]);

  // Keep unlock state synced across tabs / external localStorage edits.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === UNLOCKED_BACKGROUNDS_STORAGE_KEY ||
        event.key === UNLOCKED_BALL_STYLES_STORAGE_KEY ||
        event.key === SKULL_DAILY_STREAK_MET_STORAGE_KEY ||
        event.key === SKULL_SCORE_MET_STORAGE_KEY ||
        event.key === DAILY_STREAK_STORAGE_KEY ||
        event.key === BEST_SCORE_STORAGE_KEY ||
        event.key === LONGEST_CHAIN_STORAGE_KEY ||
        event.key === HIGHEST_COMBO_STORAGE_KEY
      ) {
        const synced = syncRetroactiveUnlocksFromStorage(window.localStorage);
        unlockedBackgroundsRef.current = synced.unlockedBackgrounds;
        setUnlockedBackgrounds(synced.unlockedBackgrounds);
        skullConditionsRef.current = synced.skullConditions;
        setSkullConditions(synced.skullConditions);
        unlockedBallStylesRef.current = synced.unlockedBallStyles;
        setUnlockedBallStyles(synced.unlockedBallStyles);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const checkAndUnlockBackgrounds = useCallback(
    (progress: BackgroundUnlockProgress, showToast = true) => {
      const newlyUnlocked = evaluateBackgroundUnlocks(progress, unlockedBackgroundsRef.current);
      if (newlyUnlocked.length === 0) return;
      const nextUnlocked = Array.from(new Set([...unlockedBackgroundsRef.current, ...newlyUnlocked]));
      unlockedBackgroundsRef.current = nextUnlocked;
      setUnlockedBackgrounds(nextUnlocked);
      try {
        window.localStorage.setItem(
          UNLOCKED_BACKGROUNDS_STORAGE_KEY,
          JSON.stringify(nextUnlocked)
        );
      } catch {
        // Ignore storage quota or privacy-mode errors
      }
      if (showToast) {
        setUnlockToastQueue((prev) => [
          ...prev,
          ...newlyUnlocked.map((id) => ({ kind: 'background' as const, id })),
        ]);
      }
    },
    []
  );

  const checkAndUnlockBallStyles = useCallback(
    (progress: BallStyleUnlockProgress, showToast = true) => {
      const evaluation = evaluateBallStyleUnlocks(
        progress,
        unlockedBallStylesRef.current,
        skullConditionsRef.current
      );
      if (evaluation.skullConditionsChanged) {
        skullConditionsRef.current = evaluation.nextSkullConditions;
        setSkullConditions(evaluation.nextSkullConditions);
        writeSkullConditionsToStorage(window.localStorage, evaluation.nextSkullConditions);
      }
      if (evaluation.newlyUnlocked.length > 0) {
        unlockedBallStylesRef.current = evaluation.nextUnlocked;
        setUnlockedBallStyles(evaluation.nextUnlocked);
        writeUnlockedBallStylesToStorage(window.localStorage, evaluation.nextUnlocked);
        if (showToast) {
          setUnlockToastQueue((prev) => [
            ...prev,
            ...evaluation.newlyUnlocked.map((id) => ({ kind: 'ballStyle' as const, id })),
          ]);
        }
      }
    },
    []
  );

  const handleSelectBallStyle = useCallback((style: BallStyle) => {
    if (!isBallStyleUnlocked(style, unlockedBallStylesRef.current)) return;
    setBallStyle(style);
    try {
      window.localStorage.setItem(BALL_STYLE_STORAGE_KEY, style);
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, []);

  const [backgroundPreference, setBackgroundPreference] = useState<BackgroundPreference>(() => {
    if (typeof window === 'undefined') return 'random';
    try {
      return parseStoredBackgroundPreference(window.localStorage.getItem(BACKGROUND_STORAGE_KEY));
    } catch {
      return 'random';
    }
  });
  const [randomMenuBackgroundId] = useState<ScenicBackgroundId>(
    () => pickRandomScenicTheme(Math.random, unlockedBackgrounds).id
  );
  const [gameAreaScale, setGameAreaScale] = useState<number>(1);
  const [gameBoardBackgroundUrl, setGameBoardBackgroundUrl] = useState<string | null>(null);
  const [gameBoardTheme, setGameBoardTheme] = useState<BackgroundTheme | null>(null);

  const activeMenuTheme = resolveMenuBackground(
    backgroundPreference,
    randomMenuBackgroundId,
    unlockedBackgrounds
  );
  
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [gameMode, setGameMode] = useState<GameMode>('normal');
  const [dailyChallengeDate, setDailyChallengeDate] = useState<string>(() => getUtcDateString());
  const dailyRngRef = useRef<(() => number) | null>(null);
  const [dailyStreak, setDailyStreak] = useState<DailyStreakState>(() => {
    if (typeof window === 'undefined') return { lastCompletedDate: null, streak: 0 };
    try {
      return parseDailyStreak(window.localStorage.getItem(DAILY_STREAK_STORAGE_KEY));
    } catch {
      return { lastCompletedDate: null, streak: 0 };
    }
  });
  const dailyStreakRef = useRef<DailyStreakState>(dailyStreak);
  dailyStreakRef.current = dailyStreak;
  const hasUpdatedStreakThisRoundRef = useRef<boolean>(false);

  // Re-evaluate all unlock conditions retroactively on mount from saved localStorage
  // (daily streak, best score, longest chain, highest combo) without triggering duplicate toasts.
  useEffect(() => {
    const synced = syncRetroactiveUnlocksFromStorage(window.localStorage);
    if (synced.newlyUnlockedBackgrounds.length > 0) {
      unlockedBackgroundsRef.current = synced.unlockedBackgrounds;
      setUnlockedBackgrounds(synced.unlockedBackgrounds);
    }
    if (synced.newlyUnlockedBallStyles.length > 0) {
      unlockedBallStylesRef.current = synced.unlockedBallStyles;
      setUnlockedBallStyles(synced.unlockedBallStyles);
    }
    if (
      synced.skullConditions.dailyStreak7Met !== skullConditionsRef.current.dailyStreak7Met ||
      synced.skullConditions.score25000Met !== skullConditionsRef.current.score25000Met
    ) {
      skullConditionsRef.current = synced.skullConditions;
      setSkullConditions(synced.skullConditions);
    }
  }, []);

  const [leaderboardTab, setLeaderboardTab] = useState<GameMode>('normal');
  const [pausePhase, setPausePhase] = useState<PausePhase>('playing');
  const [resumeCountdown, setResumeCountdown] = useState<number>(RESUME_COUNTDOWN_SECONDS);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [gameOverAnimationPhase, setGameOverAnimationPhase] = useState<'initial' | 'score_tally' | 'final_screen'>('initial');
  const [score, setScore] = useState<number>(0);
  const scoreRef = useRef<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION_SECONDS);

  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [dailyHighScores, setDailyHighScores] = useState<HighScoreEntry[]>([]);
  const [isLoadingScores, setIsLoadingScores] = useState<boolean>(false);
  const [isLoadingDailyScores, setIsLoadingDailyScores] = useState<boolean>(false);
  const [scoresError, setScoresError] = useState<string | null>(null);
  const [dailyScoresError, setDailyScoresError] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>("");
  const [showNameInput, setShowNameInput] = useState<boolean>(false);
  const [hasSubmittedScoreThisSession, setHasSubmittedScoreThisSession] = useState<boolean>(false);
  const [currentPlayerRankDisplay, setCurrentPlayerRankDisplay] = useState<string | null>(null);


  const gridElementRef = useRef<HTMLDivElement>(null);
  const lastHoveredCellRef = useRef<Position | null>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);
  // Anti-cheat session data for the high-score endpoint: a one-time token
  // issued by the Netlify function at game start, plus move statistics the
  // server uses for plausibility checks. See RANKING-SECURITY.md.
  const gameTokenRef = useRef<string | null>(null);
  const tokenRequestRef = useRef<number>(0); // guards against stale token fetches
  const movesCountRef = useRef<number>(0);
  const maxChainRef = useRef<number>(0);

  const [dissolvingBalls, setDissolvingBalls] = useState<Position[]>([]);
  const [animatingBalls, setAnimatingBalls] = useState<Map<string, { fromRow: number }>>(new Map());
  const [activeExplosions, setActiveExplosions] = useState<ExplosionEffect[]>([]);
  const [activeSmallExplosions, setActiveSmallExplosions] = useState<ExplosionEffect[]>([]);
  const [burstEvents, setBurstEvents] = useState<ExplosionBurstEvent[]>([]);
  const [comboShatterEvents, setComboShatterEvents] = useState<ComboShatterEvent[]>([]);
  const [burstResetToken, setBurstResetToken] = useState<number>(0);
  const [boardShake, setBoardShake] = useState<{ tier: 'none' | 'large' | 'bomb'; nonce: number }>({ tier: 'none', nonce: 0 });
  const boardShakeTimeoutRef = useRef<number | null>(null);
  const burstCleanupTimeoutsRef = useRef<number[]>([]);
  const comboShatterTimeoutsRef = useRef<number[]>([]);
  const [comboState, setComboState] = useState<ComboState>(() => createInitialComboState());
  const comboStateRef = useRef<ComboState>(comboState);
  comboStateRef.current = comboState;
  const comboTimeoutRef = useRef<number | null>(null);
  const comboStartedAtRef = useRef<number | null>(null);
  const ballStyleRef = useRef<BallStyle>(ballStyle);
  ballStyleRef.current = ballStyle;
  const [isBoardUpdating, setIsBoardUpdating] = useState<boolean>(false);
  const [isShuffling, setIsShuffling] = useState<boolean>(false);
  const shuffleTimeoutRef = useRef<number | null>(null);
  const fallCleanupTimeoutRef = useRef<number | null>(null);
  const fallGenerationRef = useRef<number>(0);
  const [hintPositions, setHintPositions] = useState<Position[]>([]);
  const [idleResetNonce, setIdleResetNonce] = useState<number>(0);
  const [isRestartConfirming, setIsRestartConfirming] = useState<boolean>(false);
  const restartConfirmRef = useRef(createRestartConfirmation(RESTART_CONFIRM_WINDOW_MS));
  const restartConfirmTimeoutRef = useRef<number | null>(null);
  const [isUniversalBombOnBoard, setIsUniversalBombOnBoard] = useState<boolean>(false);
  const [isWebXrSupported, setIsWebXrSupported] = useState<boolean>(false);
  const [vrSession, setVrSession] = useState<XRSession | null>(null);
  const [vrNotice, setVrNotice] = useState<string | null>(null);
  const vrNoticeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    checkImmersiveVrSupport().then((supported) => {
      if (active) setIsWebXrSupported(supported);
    });
    return () => {
      active = false;
      if (vrNoticeTimeoutRef.current !== null) {
        window.clearTimeout(vrNoticeTimeoutRef.current);
        vrNoticeTimeoutRef.current = null;
      }
    };
  }, []);

  const { effectiveCellSize, effectiveHeartTextSizeClass, effectivePowerUpRingStyles, effectiveLineStrokeWidth, effectiveGameAreaTargetWidth, effectiveGameAreaTargetHeight } = React.useMemo(() => {
    let cellSize = SMARTPHONE_CELL_SIZE_PX;
    let heartText = 'text-4xl';
    let powerUpRing = { inset: 'inset-[-5px]', border: 'border-[3px]' };
    let lineStroke = "8";

    if (currentGridSizeOption === 'medium') {
      cellSize = 75;
      heartText = 'text-5xl';
      powerUpRing = { inset: 'inset-[-7px]', border: 'border-[4px]' };
      lineStroke = "10";
    } else if (currentGridSizeOption === 'large') {
      cellSize = 90;
      heartText = 'text-6xl';
      powerUpRing = { inset: 'inset-[-9px]', border: 'border-[4px]' };
      lineStroke = "12";
    } else if (currentGridSizeOption === 'xlarge') {
      cellSize = 105;
      heartText = 'text-7xl'; 
      powerUpRing = { inset: 'inset-[-11px]', border: 'border-[6px]' }; 
      lineStroke = "14"; 
    }
    const gameAreaTargetWidth = cellSize * BOARD_COLS + 16;
    const gameAreaTargetHeight = cellSize * BOARD_ROWS + 16;

    return {
      effectiveCellSize: cellSize,
      effectiveHeartTextSizeClass: heartText,
      effectivePowerUpRingStyles: powerUpRing,
      effectiveLineStrokeWidth: lineStroke,
      effectiveGameAreaTargetWidth: gameAreaTargetWidth,
      effectiveGameAreaTargetHeight: gameAreaTargetHeight
    };
  }, [currentGridSizeOption]);

  const t = useCallback((key: keyof typeof allTranslations, replacements?: Record<string, string | number>): string => {
    let translationTemplate = allTranslations[key]?.[language];
    if (!translationTemplate) {
      if (language !== 'en') {
          translationTemplate = allTranslations[key]?.['en'];
      }
      if (!translationTemplate) {
        if (String(key) === 'game_footer_instruction' || String(key) === 'welcome_subtitle') return ""; 
        return String(key); 
      }
    }
    if (replacements) {
      return Object.entries(replacements).reduce((acc, [placeholder, value]) => {
        return acc.replace(new RegExp(`{${placeholder}}`, 'g'), String(value));
      }, translationTemplate);
    }
    return translationTemplate;
  }, [language]);

  useEffect(() => {
    if (!languageSelected) return;

    const fetchHighScores = async () => {
      setIsLoadingScores(true);
      setScoresError(null);
      try {
        const response = await fetch('/api/high-scores', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) {
          throw new Error(`Read failed: ${response.status}`);
        }
        const data = await response.json();
        setHighScores(Array.isArray(data) ? (data as HighScoreEntry[]) : []);
      } catch (error: any) {
        console.error("Error fetching high scores:", error);
        setScoresError(error.message || t('api_error_load_scores'));
        setHighScores([]);
      } finally {
        setIsLoadingScores(false);
      }
    };

    const fetchDailyScores = async () => {
      setIsLoadingDailyScores(true);
      setDailyScoresError(null);
      try {
        const response = await fetch('/api/high-scores?mode=daily', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) {
          throw new Error(`Read failed: ${response.status}`);
        }
        const data = await response.json();
        setDailyHighScores(Array.isArray(data) ? (data as HighScoreEntry[]) : []);
      } catch (error: any) {
        console.error("Error fetching daily high scores:", error);
        setDailyScoresError(error.message || t('api_error_load_scores'));
        setDailyHighScores([]);
      } finally {
        setIsLoadingDailyScores(false);
      }
    };

    fetchHighScores();
    fetchDailyScores();
  }, [languageSelected, t]);

  useEffect(() => {
    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.volume = musicVolume;
    }
  }, [musicVolume]);

  useEffect(() => {
    let audio = backgroundMusicRef.current;
    const pathForAudioPlayback = resolvePlaybackMusicPath({
      selectedTrackPath: currentMusicPath,
      gameStarted,
      isGameOver,
      ballStyle,
    });
    document.body.dataset.musicTrack = pathForAudioPlayback;

    const absoluteAudioURL = new URL(pathForAudioPlayback, window.location.origin).href;
    let isDisposed = false;

    const removeGestureUnlockListeners = () => {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
    };

    const tryPlayAudio = (audioElement: HTMLAudioElement) => {
      if (isDisposed || shouldPauseMusic(pausePhase) || musicVolume <= 0 || !audioElement.paused) return;
      const playPromise = audioElement.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            removeGestureUnlockListeners();
          })
          .catch(() => {
            if (!isDisposed && !shouldPauseMusic(pausePhase) && musicVolume > 0) {
              window.addEventListener('pointerdown', handleFirstInteraction, { capture: true, passive: true });
              window.addEventListener('keydown', handleFirstInteraction, { capture: true, passive: true });
            }
          });
      }
    };

    function handleFirstInteraction() {
      if (backgroundMusicRef.current && !shouldPauseMusic(pausePhase) && musicVolume > 0) {
        tryPlayAudio(backgroundMusicRef.current);
      }
    }

    const handleCanPlayThrough = (event: Event) => {
      const audioElement = event.target as HTMLAudioElement;
      tryPlayAudio(audioElement);
    };

    const handlePlaying = () => {
      removeGestureUnlockListeners();
    };

    if (!audio) {
      audio = new Audio(absoluteAudioURL);
      audio.loop = true;
      audio.volume = musicVolume;
      audio.addEventListener('canplaythrough', handleCanPlayThrough);
      audio.addEventListener('playing', handlePlaying);
      backgroundMusicRef.current = audio;
      if (shouldPauseMusic(pausePhase) || musicVolume <= 0) {
        audio.pause();
      } else {
        tryPlayAudio(audio);
      }
    } else {
      audio.volume = musicVolume;
      audio.addEventListener('canplaythrough', handleCanPlayThrough);
      audio.addEventListener('playing', handlePlaying);
      const currentAudioSrcNormalized = new URL(audio.src, window.location.origin).pathname;
      const desiredSrcNormalized = new URL(pathForAudioPlayback, window.location.origin).pathname;
      if (currentAudioSrcNormalized !== desiredSrcNormalized) {
        audio.pause();
        audio.src = absoluteAudioURL;
        audio.load();
      }
      if (shouldPauseMusic(pausePhase) || musicVolume <= 0) {
        audio.pause();
      } else {
        tryPlayAudio(audio);
      }
    }

    return () => {
      isDisposed = true;
      removeGestureUnlockListeners();
      if (audio) {
        audio.removeEventListener('canplaythrough', handleCanPlayThrough);
        audio.removeEventListener('playing', handlePlaying);
      }
    };
  }, [currentMusicPath, gameStarted, ballStyle, isGameOver, pausePhase, musicVolume]);
  
  useEffect(() => {
    const handleViewportChange = () => {
      if (!hasUserSelectedGridSizeRef.current) {
        const detectedSize = detectDefaultGridSize();
        setCurrentGridSizeOption((prev) => (prev === detectedSize ? prev : detectedSize));
      }
      if (!gameStarted) {
        setGameAreaScale(1);
        return;
      }
      setGameAreaScale(
        computeGameAreaScale({
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          targetWidth: effectiveGameAreaTargetWidth,
          targetHeight: effectiveGameAreaTargetHeight,
          horizontalPadding: 16,
          verticalChromeHeight: 238,
        })
      );
    };
    handleViewportChange();
    window.addEventListener('resize', handleViewportChange);
    return () => window.removeEventListener('resize', handleViewportChange);
  }, [gameStarted, effectiveGameAreaTargetWidth, effectiveGameAreaTargetHeight]);

  useEffect(() => {
    if (gameStarted && !isGameOver) {
      if (ballStyle === 'nintendo_png') {
        document.body.style.fontFamily = NINTENDO_FONT_FAMILY;
      } else if (ballStyle === 'polityk_png') {
        document.body.style.fontFamily = POLITYK_FONT_FAMILY;
      } else {
        document.body.style.fontFamily = DEFAULT_FONT_FAMILY;
      }
    } else {
      document.body.style.fontFamily = DEFAULT_FONT_FAMILY;
    }
  }, [gameStarted, isGameOver, ballStyle]);



  // Scores are submitted ONLY through the Netlify function, which verifies
  // the one-time game token, elapsed time and score plausibility before
  // writing to Supabase with a server-side key. The client never inserts
  // directly (anon INSERT is blocked by RLS; see RANKING-SECURITY.md).
  const addHighScore = useCallback(async (name: string, currentScore: number): Promise<boolean> => {
    if (!name.trim() || currentScore <= 0) return false;

    setIsLoadingScores(true);
    setScoresError(null);

    try {
      if (!gameTokenRef.current) {
        // No session token (function unreachable at game start). Do not fall
        // back to a direct insert; the score simply cannot be saved.
        setScoresError(t('api_error_submit_score'));
        return false;
      }

      const response = await fetch('/api/high-scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit',
          token: gameTokenRef.current,
          name: name.trim(),
          score: currentScore,
          moves: movesCountRef.current,
          maxChain: maxChainRef.current,
        }),
      });

      if (!response.ok) throw new Error(`Submit failed: ${response.status}`);

      gameTokenRef.current = null; // token is one-time
      const updatedScoresData = await response.json().catch(() => null);
      if (gameMode === 'daily') {
        if (Array.isArray(updatedScoresData) && updatedScoresData.length > 0) {
          setDailyHighScores(updatedScoresData as HighScoreEntry[]);
        } else if (supabase.auth) {
          const { data } = await supabase
            .from('high_scores')
            .select('name, score, date')
            .eq('challenge_date', dailyChallengeDate)
            .order('score', { ascending: false })
            .limit(MAX_HIGH_SCORES);
          if (data) setDailyHighScores(data as HighScoreEntry[]);
        }
      } else {
        if (Array.isArray(updatedScoresData) && updatedScoresData.length > 0) {
          setHighScores(updatedScoresData as HighScoreEntry[]);
        } else if (supabase.auth) {
          // Score saved but no list returned; re-read publicly via anon key.
          const { data } = await supabase
            .from('high_scores')
            .select('name, score, date')
            .is('challenge_date', null)
            .order('score', { ascending: false })
            .limit(MAX_HIGH_SCORES);
          if (data) setHighScores(data as HighScoreEntry[]);
        }
      }
      return true;
    } catch (error: any) {
      console.error('Error submitting high score:', error);
      setScoresError(t('api_error_submit_score'));
      return false;
    } finally {
      setIsLoadingScores(false);
    }
  }, [t, gameMode, dailyChallengeDate]);

  const checkPossibleMoves = useCallback((currentBoard: BoardState): boolean => {
    return hasPossibleMoves(currentBoard);
  }, []);

  const createInitialBoard = useCallback((): BoardState => {
    let newBoard: BoardState;
    let hasMoves: boolean;
    let attempts = 0;
    do {
      newBoard = [];
      for (let r_init = 0; r_init < BOARD_ROWS; r_init++) {
        const row: CellState[] = [];
        for (let c_init = 0; c_init < BOARD_COLS; c_init++) {
          row.push(generateRandomBall(false)); 
        }
        newBoard.push(row);
      }
      hasMoves = checkPossibleMoves(newBoard);
      attempts++;
    } while (!hasMoves && attempts < 100);
    if (!hasMoves) {
      return shuffleBoardWithMove(newBoard).board;
    }
    return newBoard;
  }, [checkPossibleMoves]);
  
  const [board, setBoard] = useState<BoardState>(() => createInitialBoard());
  const boardRef = useRef<BoardState>(board);
  boardRef.current = board;
  const [selectedBalls, setSelectedBalls] = useState<SelectedBallEntity[]>([]);
  const selectedBallsRef = useRef<SelectedBallEntity[]>(selectedBalls);
  selectedBallsRef.current = selectedBalls;
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const isDraggingRef = useRef<boolean>(isDragging);
  isDraggingRef.current = isDragging;

  const playSoundEffect = useCallback((soundPath: string, volume?: number) => {
    try {
      const audio = new Audio(soundPath);
      if (typeof volume === 'number') {
        audio.volume = Math.max(0, Math.min(1, volume));
      }
      audio.play().catch(() => {});
    } catch (e) {}
  }, []);

  const triggerBoardShuffle = useCallback((targetBoard: BoardState) => {
    if (shuffleTimeoutRef.current !== null) {
      window.clearTimeout(shuffleTimeoutRef.current);
      shuffleTimeoutRef.current = null;
    }
    if (fallCleanupTimeoutRef.current !== null) {
      window.clearTimeout(fallCleanupTimeoutRef.current);
      fallCleanupTimeoutRef.current = null;
    }
    fallGenerationRef.current += 1;
    const { board: shuffledBoard } = shuffleBoardWithMove(targetBoard, dailyRngRef.current ?? Math.random);
    isDraggingRef.current = false;
    setIsDragging(false);
    setSelectedBalls([]);
    lastHoveredCellRef.current = null;
    setIsShuffling(true);
    setIsBoardUpdating(true);
    boardRef.current = shuffledBoard;
    setBoard(shuffledBoard);

    shuffleTimeoutRef.current = window.setTimeout(() => {
      shuffleTimeoutRef.current = null;
      setIsShuffling(false);
      setIsBoardUpdating(false);
    }, SHUFFLE_ANIMATION_DURATION_MS);
  }, []);

  const clearRestartConfirmation = useCallback(() => {
    if (restartConfirmTimeoutRef.current !== null) {
      window.clearTimeout(restartConfirmTimeoutRef.current);
      restartConfirmTimeoutRef.current = null;
    }
    restartConfirmRef.current.reset();
    setIsRestartConfirming(false);
  }, []);

  useEffect(() => {
    return () => {
      if (shuffleTimeoutRef.current !== null) {
        window.clearTimeout(shuffleTimeoutRef.current);
        shuffleTimeoutRef.current = null;
      }
      if (restartConfirmTimeoutRef.current !== null) {
        window.clearTimeout(restartConfirmTimeoutRef.current);
        restartConfirmTimeoutRef.current = null;
      }
      if (boardShakeTimeoutRef.current !== null) {
        window.clearTimeout(boardShakeTimeoutRef.current);
        boardShakeTimeoutRef.current = null;
      }
      burstCleanupTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
      burstCleanupTimeoutsRef.current = [];
      comboShatterTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
      comboShatterTimeoutsRef.current = [];
      if (comboTimeoutRef.current !== null) {
        window.clearTimeout(comboTimeoutRef.current);
        comboTimeoutRef.current = null;
      }
      comboStartedAtRef.current = null;
    };
  }, []);

  const isMainTimerActive = isTimerActive({ languageSelected, gameStarted, isGameOver, timeLeft, pausePhase });
  const isComboTimerRunning =
    comboState.count > 0 &&
    comboState.remainingMs > 0 &&
    !isShuffling &&
    isMainTimerActive;

  useEffect(() => {
    if (!isComboTimerRunning) {
      if (comboTimeoutRef.current !== null) {
        window.clearTimeout(comboTimeoutRef.current);
        comboTimeoutRef.current = null;
      }
      if (comboStartedAtRef.current !== null) {
        const elapsed = performance.now() - comboStartedAtRef.current;
        comboStartedAtRef.current = null;
        if (comboStateRef.current.count > 0 && comboStateRef.current.remainingMs > 0) {
          if (isGameOver || !gameStarted || timeLeft <= 0) {
            setComboState((prev) => (prev.count > 0 ? expireComboState(prev) : prev));
          } else {
            setComboState((prev) => advanceComboRemaining(prev, elapsed));
          }
        }
      }
      return;
    }

    if (comboTimeoutRef.current !== null) {
      window.clearTimeout(comboTimeoutRef.current);
    }
    const duration = Math.max(0, comboStateRef.current.remainingMs);
    comboStartedAtRef.current = performance.now();
    comboTimeoutRef.current = window.setTimeout(() => {
      comboTimeoutRef.current = null;
      comboStartedAtRef.current = null;
      const current = comboStateRef.current;
      if (current.count >= 1) {
        const colors = getComboThemeColors(current.multiplier);
        const shatterEvent: ComboShatterEvent = {
          id: crypto.randomUUID(),
          multiplier: current.multiplier,
          ballStyle: ballStyleRef.current,
          colors: colors.particles,
          glowColor: colors.glow,
        };
        setComboShatterEvents((prev) => [...prev, shatterEvent]);
        const cleanupId = window.setTimeout(() => {
          setComboShatterEvents((prev) => prev.filter((evt) => evt.id !== shatterEvent.id));
          comboShatterTimeoutsRef.current = comboShatterTimeoutsRef.current.filter((id) => id !== cleanupId);
        }, 750);
        comboShatterTimeoutsRef.current.push(cleanupId);
      }
      setComboState((prev) => expireComboState(prev));
    }, duration);

    return () => {
      if (comboTimeoutRef.current !== null) {
        window.clearTimeout(comboTimeoutRef.current);
        comboTimeoutRef.current = null;
      }
    };
  // Note: intentionally exclude timeLeft so 1s HUD ticks never reset the 4s combo timer.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isComboTimerRunning, comboState.deadlineVersion, isGameOver, gameStarted]);

  useEffect(() => {
    if (isShuffling || !isTimerActive({ languageSelected, gameStarted, isGameOver, timeLeft, pausePhase })) {
      if (timeLeft <= 0 && !isGameOver && gameStarted && languageSelected) {
        setPausePhase('playing');
        setIsGameOver(true); 
        playSoundEffect('/sounds/game-over.mp3');
      }
      return; 
    }

    if (timeLeft >= 1 && timeLeft <= 5) playSoundEffect('/sounds/countdown-tick.mp3');

    const timerId = setInterval(() => {
      setTimeLeft(prevTime => {
        if (prevTime <= 1) return 0; 
        return prevTime - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [gameStarted, isGameOver, timeLeft, languageSelected, pausePhase, isShuffling, setIsGameOver, playSoundEffect]);

  useEffect(() => {
    if (pausePhase !== 'resuming') return;
    if (!canTogglePause({ languageSelected, gameStarted, isGameOver, timeLeft })) {
      setPausePhase('playing');
      return;
    }

    if (musicVolume > 0) {
      playSoundEffect('/sounds/countdown-tick.mp3', musicVolume);
    }

    const timeoutId = window.setTimeout(() => {
      if (resumeCountdown <= 1) {
        setPausePhase('playing');
        setResumeCountdown(RESUME_COUNTDOWN_SECONDS);
      } else {
        setResumeCountdown(prev => prev - 1);
      }
    }, 1000);

    return () => window.clearTimeout(timeoutId);
  }, [pausePhase, resumeCountdown, languageSelected, gameStarted, isGameOver, timeLeft, musicVolume, playSoundEffect]);
  
  useEffect(() => {
    if (isGameOver) {
      if (gameMode === 'daily' && timeLeft <= 0 && !hasUpdatedStreakThisRoundRef.current) {
        hasUpdatedStreakThisRoundRef.current = true;
        const updated = updateDailyStreak(dailyStreakRef.current, dailyChallengeDate);
        dailyStreakRef.current = updated;
        setDailyStreak(updated);
        try {
          window.localStorage.setItem(DAILY_STREAK_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage quota or privacy-mode errors
        }
        checkAndUnlockBackgrounds({ dailyStreak: updated.streak });
        checkAndUnlockBallStyles({ dailyStreak: updated.streak });
      }
      if (score > 0) {
        recordPlayerRecordsInStorage(window.localStorage, { roundScore: score });
      }
      const activeBoardScores = gameMode === 'daily' ? dailyHighScores : highScores;
      if (!hasSubmittedScoreThisSession && score > 0) {
        const qualifies = activeBoardScores.length < MAX_HIGH_SCORES || score > (activeBoardScores[MAX_HIGH_SCORES - 1]?.score || 0);
        setShowNameInput(qualifies);
      } else {
        setShowNameInput(false); 
      }
    } else {
      setShowNameInput(false);
    }
  }, [isGameOver, score, highScores, dailyHighScores, gameMode, dailyChallengeDate, timeLeft, hasSubmittedScoreThisSession, checkAndUnlockBackgrounds, checkAndUnlockBallStyles]);
  
  useEffect(() => {
    if (isGameOver) {
      setGameOverAnimationPhase('initial');
      const timer1 = setTimeout(() => setGameOverAnimationPhase('score_tally'), 2000);
      const timer2 = setTimeout(() => setGameOverAnimationPhase('final_screen'), 4500);
      return () => { clearTimeout(timer1); clearTimeout(timer2); };
    }
  }, [isGameOver]);

  useEffect(() => {
    if (!gameStarted || isGameOver || score === 0) {
      setCurrentPlayerRankDisplay(null);
      return;
    }
    const activeScores = gameMode === 'daily' ? dailyHighScores : highScores;
    let scoresBetterThanCurrent = 0;
    for (const hs of activeScores) {
      if (hs.score > score) scoresBetterThanCurrent++;
    }
    const playerRank = scoresBetterThanCurrent + 1;
    if (playerRank <= MAX_HIGH_SCORES) {
      setCurrentPlayerRankDisplay(`${t('game_rank_label')} ${playerRank}`);
    } else {
      setCurrentPlayerRankDisplay(null);
    }
  }, [score, highScores, dailyHighScores, gameMode, gameStarted, isGameOver, t]);

  const isAdjacent = (pos1: Position, pos2: Position): boolean => {
    const dr = Math.abs(pos1.row - pos2.row);
    const dc = Math.abs(pos1.col - pos2.col);
    return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
  };

  const clearHintAndResetIdleTimer = useCallback(() => {
    setHintPositions(prev => (prev.length > 0 ? [] : prev));
    setIdleResetNonce(prev => prev + 1);
  }, []);

  const isHintEligible = canShowIdleHint({
    languageSelected,
    gameStarted,
    isGameOver,
    timeLeft,
    pausePhase,
    isShuffling,
    isBoardUpdating,
    isDragging,
  });

  useEffect(() => {
    setHintPositions(prev => (prev.length > 0 ? [] : prev));
    if (!isHintEligible) return;

    const timeoutId = window.setTimeout(() => {
      const chain = findHintChain(board);
      if (chain) {
        setHintPositions(chain);
      }
    }, IDLE_HINT_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, [isHintEligible, board, idleResetNonce]);

  const handleBallMouseDown = useCallback((e: React.MouseEvent | React.TouchEvent, row: number, col: number, ball: Ball) => {
    if (!e.isTrusted) return; // ANTI-BOT CHECK
    clearHintAndResetIdleTimer();
    if (pausePhase !== 'playing' || isShuffling || isBoardUpdating || !languageSelected || !gameStarted || isGameOver || timeLeft <= 0) return;
    if (ball.powerUpType === 'universalBomb') return;

    setIsDragging(true);
    setSelectedBalls([{ row, col, id: ball.id, color: ball.color, powerUpType: ball.powerUpType }]);
    lastHoveredCellRef.current = { row, col }; 
  }, [clearHintAndResetIdleTimer, pausePhase, isShuffling, isGameOver, timeLeft, gameStarted, languageSelected, isBoardUpdating]);
  
  const handleBallMouseEnter = useCallback((e: React.MouseEvent, row: number, col: number, ballHovered: Ball | null) => {
    if (!e.isTrusted) return; // ANTI-BOT CHECK
    if (pausePhase !== 'playing' || isShuffling || isBoardUpdating || !languageSelected || !gameStarted || isGameOver || timeLeft <= 0 || !isDragging || selectedBalls.length === 0 || !ballHovered) return;
    
    const currentHoveredPos: Position = { row, col };
    const lastSelected = selectedBalls[selectedBalls.length - 1];

    if (selectedBalls.length > 1) {
      const secondToLastSelected = selectedBalls[selectedBalls.length - 2];
      if (secondToLastSelected.row === row && secondToLastSelected.col === col) {
        setSelectedBalls(prev => prev.slice(0, -1));
        lastHoveredCellRef.current = currentHoveredPos; 
        return;
      }
    }

    if (selectedBalls.some(b => b.row === row && b.col === col)) return;

    if (isAdjacent(lastSelected, currentHoveredPos)) {
      let canSelect = false;
      if (ballHovered.powerUpType === 'universalBomb') {
        if (selectedBalls.length >= MIN_MATCH_LENGTH) canSelect = true;
      } else { 
        if (ballHovered.color === selectedBalls[0].color) canSelect = true;
      }
      if (canSelect) {
        setSelectedBalls(prev => [...prev, { row, col, id: ballHovered.id, color: ballHovered.color, powerUpType: ballHovered.powerUpType }]);
        lastHoveredCellRef.current = currentHoveredPos;
      }
    }
  }, [isDragging, selectedBalls, isGameOver, timeLeft, gameStarted, languageSelected, isBoardUpdating]);

  const processMatchAndRefill = useCallback((chainOverride?: SelectedBallEntity[]) => {
    const liveBoard = boardRef.current;
    const currentChainForLogic = chainOverride ? [...chainOverride] : [...selectedBalls];
    if (!isChainValidOnBoard(liveBoard, currentChainForLogic, MIN_MATCH_LENGTH)) {
      setSelectedBalls([]);
      setIsBoardUpdating(false); 
      return;
    }

    movesCountRef.current += 1;
    maxChainRef.current = Math.max(maxChainRef.current, currentChainForLogic.length);
    const chainBallsPositions = new Set<string>(currentChainForLogic.map(b => `${b.row}-${b.col}`));

    let currentScoreGain = (currentChainForLogic.length * currentChainForLogic.length * 10);
    let totalBonusPoints = 0;
    const uniqueBonusPositions = new Set<string>(); 

    const activatedColorBombs = currentChainForLogic.filter(selBall => liveBoard[selBall.row][selBall.col]?.powerUpType === 'colorBomb');

    activatedColorBombs.forEach(bombInChain => {
        for (let r = 0; r < BOARD_ROWS; r++) {
            for (let c = 0; c < BOARD_COLS; c++) {
                const bBall = liveBoard[r][c];
                if (bBall && bBall.color === bombInChain.color && bBall.powerUpType !== 'universalBomb') {
                    const posStr = `${r}-${c}`;
                    if (!chainBallsPositions.has(posStr) && !uniqueBonusPositions.has(posStr)) {
                        totalBonusPoints += COLOR_BOMB_EFFECT_POINTS_PER_BALL;
                        uniqueBonusPositions.add(posStr);
                    }
                }
            }
        }
    });
    
    const activatedUniversalBombs = currentChainForLogic.filter(selBall => liveBoard[selBall.row][selBall.col]?.powerUpType === 'universalBomb');

    activatedUniversalBombs.forEach(bombInChain => {
        const newExplosion: ExplosionEffect = { id: crypto.randomUUID(), row: bombInChain.row, col: bombInChain.col };
        setActiveExplosions(prev => [...prev, newExplosion]);
        setTimeout(() => setActiveExplosions(prev => prev.filter(exp => exp.id !== newExplosion.id)), EXPLOSION_ANIMATION_DURATION_MS);
        for (let r = Math.max(0, bombInChain.row - UNIVERSAL_BOMB_RADIUS); r <= Math.min(BOARD_ROWS - 1, bombInChain.row + UNIVERSAL_BOMB_RADIUS); r++) {
            for (let c = Math.max(0, bombInChain.col - UNIVERSAL_BOMB_RADIUS); c <= Math.min(BOARD_COLS - 1, bombInChain.col + UNIVERSAL_BOMB_RADIUS); c++) {
                if (liveBoard[r][c]) { 
                    const posStr = `${r}-${c}`;
                    if (!chainBallsPositions.has(posStr) && !uniqueBonusPositions.has(posStr)) {
                         totalBonusPoints += UNIVERSAL_BOMB_EFFECT_POINTS_PER_BALL;
                         uniqueBonusPositions.add(posStr);
                    }
                }
            }
        }
    });
    
    currentScoreGain += totalBonusPoints;

    // Combo progression: only chains of 3+ balls start, increment, refresh, and multiply score.
    const comboResult = applyComboMatch(comboStateRef.current, currentChainForLogic.length);
    if (comboResult.triggeredOrRefreshed) {
      comboStateRef.current = comboResult.nextState;
      setComboState(comboResult.nextState);
      if (comboResult.appliedMultiplier > 1) {
        currentScoreGain *= comboResult.appliedMultiplier;
      }
    }

    activatedColorBombs.forEach(bombInChain => {
      uniqueBonusPositions.forEach(posStr => {
        const [r_ex, c_ex] = posStr.split('-').map(Number);
        if (liveBoard[r_ex][c_ex]?.color === bombInChain.color) {
          const newSmallExplosion = { id: crypto.randomUUID(), row: r_ex, col: c_ex };
          setActiveSmallExplosions(prev => [...prev, newSmallExplosion]);
          setTimeout(() => setActiveSmallExplosions(prev => prev.filter(exp => exp.id !== newSmallExplosion.id)), SMALL_EXPLOSION_ANIMATION_DURATION_MS);
        }
      });
    });

    const finalDissolvingPositions = Array.from(new Set([...chainBallsPositions, ...uniqueBonusPositions])).map(s => {
      const [row, col] = s.split('-').map(Number);
      return { row, col };
    });

    // Snapshot dissolving balls before the board is cleared so every ball bursts in its own color & style.
    const hasColorBomb = activatedColorBombs.length > 0;
    const hasUniversalBomb = activatedUniversalBombs.length > 0;
    const burstBalls: ExplosionBurstBall[] = finalDissolvingPositions.map((pos) => {
      const cellBall = liveBoard[pos.row][pos.col];
      return {
        row: pos.row,
        col: pos.col,
        color: cellBall?.color ?? currentChainForLogic[0].color,
        powerUpType: cellBall?.powerUpType,
        isChainBall: chainBallsPositions.has(`${pos.row}-${pos.col}`),
      };
    });

    const anchorBalls =
      hasUniversalBomb
        ? activatedUniversalBombs
        : hasColorBomb
          ? activatedColorBombs
          : currentChainForLogic;
    const centerRow = anchorBalls.reduce((sum, b) => sum + b.row, 0) / anchorBalls.length;
    const centerCol = anchorBalls.reduce((sum, b) => sum + b.col, 0) / anchorBalls.length;

    const newBurstEvent: ExplosionBurstEvent = {
      id: crypto.randomUUID(),
      balls: burstBalls,
      ballStyle,
      chainLength: currentChainForLogic.length,
      scoreGain: currentScoreGain,
      hasColorBomb,
      hasUniversalBomb,
      centerRow,
      centerCol,
    };
    setBurstEvents((prev) => [...prev, newBurstEvent]);
    const cleanupTimer = window.setTimeout(() => {
      setBurstEvents((prev) => prev.filter((evt) => evt.id !== newBurstEvent.id));
      burstCleanupTimeoutsRef.current = burstCleanupTimeoutsRef.current.filter((id) => id !== cleanupTimer);
    }, 750);
    burstCleanupTimeoutsRef.current.push(cleanupTimer);

    const shakeTier = getBoardShakeTier(currentChainForLogic.length, hasColorBomb || hasUniversalBomb);
    if (shakeTier !== 'none') {
      if (boardShakeTimeoutRef.current !== null) {
        window.clearTimeout(boardShakeTimeoutRef.current);
      }
      setBoardShake((prev) => ({ tier: shakeTier, nonce: prev.nonce + 1 }));
      boardShakeTimeoutRef.current = window.setTimeout(() => {
        boardShakeTimeoutRef.current = null;
        setBoardShake((prev) => ({ tier: 'none', nonce: prev.nonce }));
      }, shakeTier === 'bomb' ? 480 : 380);
    }

    if (currentScoreGain > 0) {
      if (activatedColorBombs.length > 0) playSoundEffect('/sounds/color-bomb.mp3');
      else if (activatedUniversalBombs.length > 0) playSoundEffect('/sounds/bomb.mp3');
      else playSoundEffect('/sounds/match-success.mp3');

      const nextRoundScore = scoreRef.current + currentScoreGain;
      scoreRef.current = nextRoundScore;
      setScore(prev => prev + currentScoreGain);
      const unlockProgress = {
        roundScore: nextRoundScore,
        chainLength: currentChainForLogic.length,
        comboMultiplier: comboResult.triggeredOrRefreshed ? comboResult.nextState.multiplier : 1,
      };
      recordPlayerRecordsInStorage(window.localStorage, unlockProgress);
      checkAndUnlockBackgrounds(unlockProgress);
      checkAndUnlockBallStyles(unlockProgress);
      let timeBonus = 0;
      const len = currentChainForLogic.length; 
      if (len === 4) timeBonus = 2;
      else if (len === 5) timeBonus = 4;
      else if (len === 6) timeBonus = 6;
      else if (len === 7) timeBonus = 8;
      else if (len === 8) timeBonus = 10;
      else if (len > 8) timeBonus = 12;
      if (timeBonus > 0) setTimeLeft(prev => prev + timeBonus);
    }

    // Immediately settle gravity and refill the logical board right after triggering
    // the explosion so the player can select their next chain while balls fall into place.
    const refillResult = computeRefilledBoard(
      liveBoard,
      finalDissolvingPositions,
      (allowPowerUps, preventUniversalBomb) =>
        dailyRngRef.current
          ? generateSeededBall(dailyRngRef.current, allowPowerUps, preventUniversalBomb)
          : generateRandomBall(allowPowerUps, preventUniversalBomb)
    );

    boardRef.current = refillResult.board;
    setBoard(refillResult.board);
    setIsUniversalBombOnBoard(refillResult.isUniversalBombOnBoard);
    setAnimatingBalls(refillResult.animatingBalls);
    setDissolvingBalls([]);
    setSelectedBalls([]);
    setIsBoardUpdating(false);

    if (fallCleanupTimeoutRef.current !== null) {
      window.clearTimeout(fallCleanupTimeoutRef.current);
      fallCleanupTimeoutRef.current = null;
    }
    const generation = ++fallGenerationRef.current;
    fallCleanupTimeoutRef.current = window.setTimeout(() => {
      fallCleanupTimeoutRef.current = null;
      if (generation !== fallGenerationRef.current) return;
      setAnimatingBalls(new Map());
      const settledBoard = boardRef.current;
      if (
        shouldTriggerDeferredShuffle({
          timerGeneration: generation,
          currentGeneration: fallGenerationRef.current,
          isDragging: isDraggingRef.current,
          hasMoves: checkPossibleMoves(settledBoard),
        })
      ) {
        triggerBoardShuffle(settledBoard);
      }
    }, FALL_ANIMATION_DURATION_MS);
  }, [selectedBalls, ballStyle, checkPossibleMoves, triggerBoardShuffle, setScore, setTimeLeft, setBoard, playSoundEffect, checkAndUnlockBackgrounds, checkAndUnlockBallStyles]);

  useEffect(() => {
    const handleMouseUpGlobal = (e: MouseEvent) => {
      if (!e.isTrusted) return; // ANTI-BOT
      if (isBoardUpdating || !isDragging) return; 
      if (selectedBalls.length >= MIN_MATCH_LENGTH) processMatchAndRefill();
      else setSelectedBalls([]); 
      setIsDragging(false);
      lastHoveredCellRef.current = null;
    };
    const handleTouchEndGlobal = (e: TouchEvent) => {
      if (!e.isTrusted) return; // ANTI-BOT
      if (isBoardUpdating || !isDragging) return; 
      if (e.touches.length === 0) { 
          if (selectedBalls.length >= MIN_MATCH_LENGTH) processMatchAndRefill();
          else setSelectedBalls([]); 
          setIsDragging(false);
          lastHoveredCellRef.current = null;
      }
    };
    const handleTouchMoveGlobal = (e: TouchEvent) => {
      if (!e.isTrusted) return; // ANTI-BOT
      if (isBoardUpdating || !isDragging || !gridElementRef.current || e.touches.length === 0 || gameAreaScale === 0) return;
      e.preventDefault(); 
      const touch = e.touches[0];
      const gridRect = gridElementRef.current.getBoundingClientRect();
      const unscaledX = (touch.clientX - gridRect.left) / gameAreaScale;
      const unscaledY = (touch.clientY - gridRect.top) / gameAreaScale;
      let targetCol = Math.max(0, Math.min(BOARD_COLS - 1, Math.floor(unscaledX / effectiveCellSize)));
      let targetRow = Math.max(0, Math.min(BOARD_ROWS - 1, Math.floor(unscaledY / effectiveCellSize)));
      if (lastHoveredCellRef.current && lastHoveredCellRef.current.row === targetRow && lastHoveredCellRef.current.col === targetCol) return; 
      handleBallMouseEnter({isTrusted: true} as any, targetRow, targetCol, boardRef.current[targetRow][targetCol]); 
    };
    if (languageSelected && gameStarted && !isGameOver && timeLeft > 0 && pausePhase === 'playing' && !isShuffling) {
        document.addEventListener('mouseup', handleMouseUpGlobal);
        document.addEventListener('touchend', handleTouchEndGlobal);
        document.addEventListener('touchmove', handleTouchMoveGlobal, { passive: false }); 
    }
    return () => {
      document.removeEventListener('mouseup', handleMouseUpGlobal);
      document.removeEventListener('touchend', handleTouchEndGlobal);
      document.removeEventListener('touchmove', handleTouchMoveGlobal);
    };
  }, [
    isDragging, selectedBalls, processMatchAndRefill, isGameOver, timeLeft, gameStarted, languageSelected,
    board, handleBallMouseEnter, isBoardUpdating, gameAreaScale, effectiveCellSize, pausePhase, isShuffling
  ]);

  const handlePauseGame = useCallback(() => {
    if (!canTogglePause({ languageSelected, gameStarted, isGameOver, timeLeft })) return;
    clearRestartConfirmation();
    setIsDragging(false);
    setSelectedBalls([]);
    lastHoveredCellRef.current = null;
    setResumeCountdown(RESUME_COUNTDOWN_SECONDS);
    setPausePhase('paused');
  }, [clearRestartConfirmation, languageSelected, gameStarted, isGameOver, timeLeft]);

  const handleRequestResume = useCallback(() => {
    if (!canTogglePause({ languageSelected, gameStarted, isGameOver, timeLeft })) return;
    setResumeCountdown(RESUME_COUNTDOWN_SECONDS);
    setPausePhase('resuming');
  }, [languageSelected, gameStarted, isGameOver, timeLeft]);

  const handleResetGame = useCallback(() => {
    clearRestartConfirmation();
    if (shuffleTimeoutRef.current !== null) {
      window.clearTimeout(shuffleTimeoutRef.current);
      shuffleTimeoutRef.current = null;
    }
    dailyRngRef.current = null;
    hasUpdatedStreakThisRoundRef.current = false;
    setGameMode('normal');
    setIsShuffling(false);
    setHintPositions([]);
    setIdleResetNonce(prev => prev + 1);
    setPausePhase('playing');
    setResumeCountdown(RESUME_COUNTDOWN_SECONDS);
    setIsGameOver(false);
    setGameOverAnimationPhase('initial');
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(GAME_DURATION_SECONDS);
    setBoard(createInitialBoard());
    setSelectedBalls([]);
    setIsDragging(false);
    setShowNameInput(false);
    setPlayerName("");
    setHasSubmittedScoreThisSession(false);
    setScoresError(null);
    lastHoveredCellRef.current = null;
    if (fallCleanupTimeoutRef.current !== null) {
      window.clearTimeout(fallCleanupTimeoutRef.current);
      fallCleanupTimeoutRef.current = null;
    }
    fallGenerationRef.current += 1;
    setDissolvingBalls([]); 
    setAnimatingBalls(new Map());
    setActiveExplosions([]); 
    setActiveSmallExplosions([]);
    setBurstEvents([]);
    setComboShatterEvents([]);
    setComboState(createInitialComboState());
    comboStateRef.current = createInitialComboState();
    if (comboTimeoutRef.current !== null) {
      window.clearTimeout(comboTimeoutRef.current);
      comboTimeoutRef.current = null;
    }
    comboStartedAtRef.current = null;
    comboShatterTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    comboShatterTimeoutsRef.current = [];
    setBurstResetToken((prev) => prev + 1);
    setBoardShake((prev) => ({ tier: 'none', nonce: prev.nonce }));
    if (boardShakeTimeoutRef.current !== null) {
      window.clearTimeout(boardShakeTimeoutRef.current);
      boardShakeTimeoutRef.current = null;
    }
    burstCleanupTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    burstCleanupTimeoutsRef.current = [];
    setIsBoardUpdating(false);
    setGameStarted(false); 
    setShowOptionsPage(false); 
    setCurrentOptionsView('main'); 
    setShowInstructionsPage(false);
    setShowFullLeaderboardPage(false); 
    setCurrentPlayerRankDisplay(null);
    setGameBoardBackgroundUrl(null); 
    setGameBoardTheme(null);
    setIsUniversalBombOnBoard(false);
    gameTokenRef.current = null;
    tokenRequestRef.current += 1;
    movesCountRef.current = 0;
    maxChainRef.current = 0;
  }, [clearRestartConfirmation, createInitialBoard]);

  const requestNewGameToken = useCallback((mode: GameMode = 'normal') => {
    // Ask the server for a one-time game session token. The game starts
    // immediately either way; without a token the score just cannot be
    // saved at the end (no direct-insert fallback).
    const tokenRequestId = tokenRequestRef.current;
    fetch('/api/high-scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'start', mode }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Start failed: ${response.status}`);
        const data = await response.json();
        if (tokenRequestRef.current === tokenRequestId && typeof data?.token === 'string') {
          gameTokenRef.current = data.token;
          if (mode === 'daily' && typeof data?.challengeDate === 'string') {
            setDailyChallengeDate(data.challengeDate);
          }
        }
      })
      .catch((error) => {
        console.error('Could not start a high-score session:', error);
        if (tokenRequestRef.current === tokenRequestId) gameTokenRef.current = null;
      });
  }, []);

  const handleRestartGame = useCallback(() => {
    clearRestartConfirmation();
    if (shuffleTimeoutRef.current !== null) {
      window.clearTimeout(shuffleTimeoutRef.current);
      shuffleTimeoutRef.current = null;
    }
    hasUpdatedStreakThisRoundRef.current = false;
    setIsShuffling(false);
    setHintPositions([]);
    setIdleResetNonce(prev => prev + 1);
    setPausePhase('playing');
    setResumeCountdown(RESUME_COUNTDOWN_SECONDS);
    setIsGameOver(false);
    setGameOverAnimationPhase('initial');
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(GAME_DURATION_SECONDS);
    if (gameMode === 'daily') {
      const seededRng = createDailyRng(dailyChallengeDate);
      dailyRngRef.current = seededRng;
      setBoard(createSeededInitialBoard(seededRng));
    } else {
      dailyRngRef.current = null;
      setBoard(createInitialBoard());
    }
    setSelectedBalls([]);
    setIsDragging(false);
    setShowNameInput(false);
    setPlayerName("");
    setHasSubmittedScoreThisSession(false);
    setScoresError(null);
    lastHoveredCellRef.current = null;
    if (fallCleanupTimeoutRef.current !== null) {
      window.clearTimeout(fallCleanupTimeoutRef.current);
      fallCleanupTimeoutRef.current = null;
    }
    fallGenerationRef.current += 1;
    setDissolvingBalls([]);
    setAnimatingBalls(new Map());
    setActiveExplosions([]);
    setActiveSmallExplosions([]);
    setBurstEvents([]);
    setComboShatterEvents([]);
    setComboState(createInitialComboState());
    comboStateRef.current = createInitialComboState();
    if (comboTimeoutRef.current !== null) {
      window.clearTimeout(comboTimeoutRef.current);
      comboTimeoutRef.current = null;
    }
    comboStartedAtRef.current = null;
    comboShatterTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    comboShatterTimeoutsRef.current = [];
    setBurstResetToken((prev) => prev + 1);
    setBoardShake((prev) => ({ tier: 'none', nonce: prev.nonce }));
    if (boardShakeTimeoutRef.current !== null) {
      window.clearTimeout(boardShakeTimeoutRef.current);
      boardShakeTimeoutRef.current = null;
    }
    burstCleanupTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    burstCleanupTimeoutsRef.current = [];
    setIsBoardUpdating(false);
    setCurrentPlayerRankDisplay(null);
    setIsUniversalBombOnBoard(false);
    // Preserve current ball style, background, and music for instant restart.
    if (!gameBoardBackgroundUrl) {
      const resolved = resolveGameBackground(
        backgroundPreference,
        ballStyle,
        Math.random,
        unlockedBackgroundsRef.current
      );
      setGameBoardBackgroundUrl(resolved.url);
      setGameBoardTheme(resolved.theme);
    }
    gameTokenRef.current = null;
    tokenRequestRef.current += 1;
    movesCountRef.current = 0;
    maxChainRef.current = 0;
    setGameStarted(true);
    requestNewGameToken(gameMode);
  }, [clearRestartConfirmation, createInitialBoard, gameMode, dailyChallengeDate, gameBoardBackgroundUrl, backgroundPreference, ballStyle, requestNewGameToken]);

  const handleQuickRestartPress = useCallback(() => {
    if (!canTogglePause({ languageSelected, gameStarted, isGameOver, timeLeft }) || pausePhase !== 'playing') return;
    const result = restartConfirmRef.current.press(Date.now());
    if (result === 'confirmed') {
      handleRestartGame();
      return;
    }
    if (restartConfirmTimeoutRef.current !== null) {
      window.clearTimeout(restartConfirmTimeoutRef.current);
    }
    setIsRestartConfirming(true);
    restartConfirmTimeoutRef.current = window.setTimeout(() => {
      restartConfirmTimeoutRef.current = null;
      restartConfirmRef.current.reset();
      setIsRestartConfirming(false);
    }, RESTART_CONFIRM_WINDOW_MS);
  }, [languageSelected, gameStarted, isGameOver, timeLeft, pausePhase, handleRestartGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!canTogglePause({ languageSelected, gameStarted, isGameOver, timeLeft })) return;

      if (isPauseShortcutKey(e.key)) {
        if (shouldIgnorePauseKey(e.target as HTMLElement | null)) return;
        e.preventDefault();
        const next = getNextPausePhaseOnShortcut(pausePhase);
        if (next === 'paused' && pausePhase === 'playing') {
          handlePauseGame();
        } else if (next === 'resuming' && pausePhase === 'paused') {
          handleRequestResume();
        }
        return;
      }

      if (isRestartShortcutKey(e.key) && pausePhase === 'playing') {
        if (shouldIgnoreRestartKey(e.target as HTMLElement | null)) return;
        e.preventDefault();
        handleQuickRestartPress();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [languageSelected, gameStarted, isGameOver, timeLeft, pausePhase, handlePauseGame, handleRequestResume, handleQuickRestartPress]);

  const handleSelectBackgroundPreference = useCallback((next: BackgroundPreference) => {
    if (next !== 'random' && !isBackgroundUnlocked(next, unlockedBackgroundsRef.current)) {
      return;
    }
    setBackgroundPreference(next);
    try {
      window.localStorage.setItem(BACKGROUND_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, []);

  const handleCycleGameBackground = useCallback(() => {
    const nextId = getNextScenicBackgroundId(
      gameBoardBackgroundUrl,
      backgroundPreference,
      unlockedBackgroundsRef.current
    );
    const nextTheme = findBackgroundThemeById(nextId);
    setGameBoardBackgroundUrl(nextTheme.url);
    setGameBoardTheme(nextTheme);
    handleSelectBackgroundPreference(nextId);
  }, [gameBoardBackgroundUrl, backgroundPreference, handleSelectBackgroundPreference]);

  const handleStartGame = useCallback(() => {
    handleResetGame();
    setGameMode('normal');
    dailyRngRef.current = null;
    requestNewGameToken('normal');
    const resolved = resolveGameBackground(
      backgroundPreference,
      ballStyle,
      Math.random,
      unlockedBackgroundsRef.current
    );
    setGameBoardBackgroundUrl(resolved.url);
    setGameBoardTheme(resolved.theme);
    setGameStarted(true);
  }, [handleResetGame, requestNewGameToken, backgroundPreference, ballStyle]);

  const handleStartDailyGame = useCallback(() => {
    const todayUtc = getUtcDateString();
    handleResetGame();
    setGameMode('daily');
    setDailyChallengeDate(todayUtc);
    const seededRng = createDailyRng(todayUtc);
    dailyRngRef.current = seededRng;
    setBoard(createSeededInitialBoard(seededRng));
    requestNewGameToken('daily');
    const resolved = resolveGameBackground(
      backgroundPreference,
      ballStyle,
      Math.random,
      unlockedBackgroundsRef.current
    );
    setGameBoardBackgroundUrl(resolved.url);
    setGameBoardTheme(resolved.theme);
    setGameStarted(true);
  }, [handleResetGame, requestNewGameToken, backgroundPreference, ballStyle]);

  const showVrNotice = useCallback((message: string) => {
    setVrNotice(message);
    if (vrNoticeTimeoutRef.current !== null) {
      window.clearTimeout(vrNoticeTimeoutRef.current);
    }
    vrNoticeTimeoutRef.current = window.setTimeout(() => {
      vrNoticeTimeoutRef.current = null;
      setVrNotice(null);
    }, 5000);
  }, []);

  const handleEnterVr = useCallback(() => {
    if (vrSession) return;
    if (!isWebXrSupported) {
      showVrNotice(t('vr_not_supported_message'));
      return;
    }
    // Call requestSession synchronously inside user click gesture (required by Quest 3 / WebXR).
    requestImmersiveVrSession()
      .then((session) => {
        if (session) {
          setVrNotice(null);
          if (vrNoticeTimeoutRef.current !== null) {
            window.clearTimeout(vrNoticeTimeoutRef.current);
            vrNoticeTimeoutRef.current = null;
          }
          setVrSession(session);
        } else {
          showVrNotice(t('vr_not_supported_message'));
        }
      })
      .catch((error) => {
        console.error('Could not start WebXR VR session:', error);
        showVrNotice(t('vr_start_error_message'));
      });
  }, [isWebXrSupported, vrSession, showVrNotice, t]);

  const handleExitVr = useCallback(() => {
    if (vrSession) {
      vrSession.end().catch(() => {});
    }
  }, [vrSession]);

  const handleVrSessionEnded = useCallback(() => {
    setVrSession(null);
    setIsDragging(false);
    isDraggingRef.current = false;
    setSelectedBalls([]);
    selectedBallsRef.current = [];
  }, []);

  const handleVrSelectStart = useCallback(
    (row: number, col: number): 'none' | 'start' => {
      clearHintAndResetIdleTimer();
      if (
        pausePhase !== 'playing' ||
        isShuffling ||
        isBoardUpdating ||
        !languageSelected ||
        !gameStarted ||
        isGameOver ||
        timeLeft <= 0
      ) {
        return 'none';
      }
      const step = applyVrChainStep([], boardRef.current, row, col, true, MIN_MATCH_LENGTH);
      if (step.action !== 'start') return 'none';
      isDraggingRef.current = true;
      setIsDragging(true);
      selectedBallsRef.current = step.nextChain;
      setSelectedBalls(step.nextChain);
      return 'start';
    },
    [
      clearHintAndResetIdleTimer,
      pausePhase,
      isShuffling,
      isBoardUpdating,
      languageSelected,
      gameStarted,
      isGameOver,
      timeLeft,
    ]
  );

  const handleVrSelectMove = useCallback(
    (row: number, col: number): 'none' | 'extend' | 'backtrack' => {
      if (
        pausePhase !== 'playing' ||
        isShuffling ||
        isBoardUpdating ||
        !languageSelected ||
        !gameStarted ||
        isGameOver ||
        timeLeft <= 0 ||
        !isDraggingRef.current
      ) {
        return 'none';
      }
      const step = applyVrChainStep(
        selectedBallsRef.current,
        boardRef.current,
        row,
        col,
        false,
        MIN_MATCH_LENGTH
      );
      if (!step.changed) return 'none';
      selectedBallsRef.current = step.nextChain;
      setSelectedBalls(step.nextChain);
      return step.action === 'backtrack' ? 'backtrack' : 'extend';
    },
    [pausePhase, isShuffling, isBoardUpdating, languageSelected, gameStarted, isGameOver, timeLeft]
  );

  const handleVrSelectEnd = useCallback(() => {
    const chain = selectedBallsRef.current;
    isDraggingRef.current = false;
    setIsDragging(false);
    if (chain.length >= MIN_MATCH_LENGTH && !isBoardUpdating) {
      selectedBallsRef.current = [];
      processMatchAndRefill(chain);
    } else {
      selectedBallsRef.current = [];
      setSelectedBalls([]);
    }
  }, [isBoardUpdating, processMatchAndRefill]);

  const handleVrPauseToggle = useCallback(() => {
    if (!canTogglePause({ languageSelected, gameStarted, isGameOver, timeLeft })) return;
    if (pausePhase === 'playing') handlePauseGame();
    else if (pausePhase === 'paused') handleRequestResume();
  }, [languageSelected, gameStarted, isGameOver, timeLeft, pausePhase, handlePauseGame, handleRequestResume]);

  const handleVrToggleLeaderboardTab = useCallback(() => {
    setLeaderboardTab((prev) => (prev === 'daily' ? 'overall' : 'daily'));
  }, []);

  useEffect(() => {
    document.body.dataset.state = isGameOver
      ? 'gameover'
      : gameStarted
        ? (pausePhase === 'playing' ? 'playing' : 'paused')
        : 'title';
  }, [gameStarted, isGameOver, pausePhase]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setLanguage('pl');
      setLanguageSelected(true);
      setShowUpdatePopup(false);
      const resolved = resolveGameBackground(
        backgroundPreference,
        ballStyle,
        Math.random,
        unlockedBackgroundsRef.current
      );
      setGameBoardBackgroundUrl(resolved.url);
      setGameBoardTheme(resolved.theme);
      setGameStarted(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNameSubmit = async (e: React.FormEvent) => { 
    e.preventDefault();
    if (playerName.trim()) {
      if (await addHighScore(playerName, score)) {
        setHasSubmittedScoreThisSession(true);
        setPlayerName("");
      } 
    }
  };
  
  const handleLanguageSelect = (lang: Language) => {
    setLanguage(lang);
    setLanguageSelected(true);
    setShowUpdatePopup(false);
    if (!hasShown2027PopupRef.current && isNewYearFireworksDate()) {
      hasShown2027PopupRef.current = true;
      setShow2027Popup(true);
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setMusicVolume(v);
    if (backgroundMusicRef.current) backgroundMusicRef.current.volume = v;
  };

  const activeBackdropUrl = gameStarted ? (gameBoardBackgroundUrl || activeMenuTheme.url) : activeMenuTheme.url;
  const activeBackdropTheme = gameStarted ? (gameBoardTheme ?? findBackgroundThemeByUrl(gameBoardBackgroundUrl)) : activeMenuTheme;
  const isCustomThemedBallStyle = ballStyle === 'nintendo_png' || ballStyle === 'polityk_png' || ballStyle === 'flag2_png';

  const activeUnlockToast = unlockToastQueue.length > 0 ? unlockToastQueue[0] : null;
  const activeUnlockToastTheme =
    activeUnlockToast?.kind === 'background'
      ? findBackgroundThemeById(activeUnlockToast.id)
      : null;
  const activeUnlockToastStyle =
    activeUnlockToast?.kind === 'ballStyle'
      ? findUnlockableBallStyleMeta(activeUnlockToast.id)
      : null;
  const activeToastChrome = activeUnlockToast
    ? getLeaderboardChromePalette(activeUnlockToastTheme ?? activeBackdropTheme)
    : null;

  const renderWithBackdrop = (
    content: React.ReactNode,
    variant: 'menu' | 'game' = 'menu',
    showNewYearFireworks = false
  ) => (
    <div className="relative min-h-screen w-full isolate">
      <SceneBackdrop
        imageUrl={activeBackdropUrl}
        theme={activeBackdropTheme}
        variant={variant}
      />
      {showNewYearFireworks && <NewYearFireworks />}
      <div className="relative z-10 min-h-screen w-full">{content}</div>
      {activeUnlockToast && activeToastChrome && (activeUnlockToastTheme || activeUnlockToastStyle) && (
        <button
          key={`${activeUnlockToast.kind}-${activeUnlockToast.id}`}
          type="button"
          role="status"
          aria-live="polite"
          data-testid={
            activeUnlockToast.kind === 'background'
              ? 'background-unlock-toast'
              : 'ball-style-unlock-toast'
          }
          onClick={() => setUnlockToastQueue((prev) => prev.slice(1))}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 px-3.5 py-2.5 rounded-2xl backdrop-blur-md text-left max-w-[calc(100vw-2rem)] animate-fadeInScaleUp cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80"
          style={{
            background: activeToastChrome.panelBg,
            border: `1px solid ${activeToastChrome.podiumBorder.gold}`,
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.58), 0 0 22px rgba(244, 202, 115, 0.28)',
            fontFamily: "'Outfit', sans-serif",
          }}
        >
          {activeUnlockToastTheme ? (
            <div
              className="w-16 h-9 rounded-lg overflow-hidden shrink-0"
              style={{
                background: activeUnlockToastTheme.fallbackGradient,
                border: `1px solid ${activeToastChrome.logo.rimColor}`,
              }}
            >
              <img
                src={activeUnlockToastTheme.url}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          ) : activeUnlockToastStyle ? (
            <div
              className="w-12 h-12 rounded-lg overflow-hidden shrink-0 flex items-center justify-center p-1"
              style={{
                background: 'rgba(10, 14, 26, 0.7)',
                border: `1px solid ${activeToastChrome.logo.rimColor}`,
              }}
            >
              <img
                src={`/images/ball_styles/${activeUnlockToastStyle.folder}/yellow.png`}
                alt=""
                className="w-full h-full object-contain"
              />
            </div>
          ) : null}
          <div className="min-w-0 pr-1">
            <div
              className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.08em] uppercase"
              style={{ color: activeToastChrome.scoreText.gold }}
            >
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
              </svg>
              <span>
                {activeUnlockToast.kind === 'background'
                  ? language === 'pl' ? 'Odblokowano nowe tło!' : 'New background unlocked!'
                  : language === 'pl' ? 'Odblokowano nowy styl kulek!' : 'New ball style unlocked!'}
              </span>
            </div>
            <div
              className="text-sm font-bold truncate leading-snug"
              style={{ color: activeToastChrome.nameText }}
            >
              {activeUnlockToastTheme
                ? language === 'pl' ? activeUnlockToastTheme.labelPl : activeUnlockToastTheme.labelEn
                : activeUnlockToastStyle
                  ? language === 'pl' ? activeUnlockToastStyle.labelPl : activeUnlockToastStyle.labelEn
                  : ''}
            </div>
          </div>
        </button>
      )}
      <BuyMeACoffeeLink
        theme={activeBackdropTheme}
        language={language}
        languageSelected={languageSelected}
      />
    </div>
  );

  if (vrSession) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
        <VrGameExperience
          xrSession={vrSession}
          snapshot={{
            language,
            board,
            selectedBalls,
            hintPositions,
            animatingBalls,
            burstEvents,
            ballStyle,
            backgroundImageUrl: activeBackdropUrl,
            backgroundTheme: activeBackdropTheme,
            score,
            timeLeft,
            comboState,
            rankDisplay: currentPlayerRankDisplay,
            gameStarted,
            isGameOver,
            isShuffling,
            pausePhase,
            resumeCountdown,
            gameMode,
            dailyChallengeDate,
            leaderboardTab,
            highScores,
            dailyHighScores,
            showNameInput,
            isCustomThemedBallStyle,
          }}
          onSessionEnded={handleVrSessionEnded}
          onVrSelectStart={handleVrSelectStart}
          onVrSelectMove={handleVrSelectMove}
          onVrSelectEnd={handleVrSelectEnd}
          onStartGame={handleStartGame}
          onStartDailyGame={handleStartDailyGame}
          onRestartGame={handleRestartGame}
          onPauseToggle={handleVrPauseToggle}
          onCycleBackground={handleCycleGameBackground}
          onToggleLeaderboardTab={handleVrToggleLeaderboardTab}
          onExitVr={handleExitVr}
        />
      </Suspense>
    );
  }

  if (!languageSelected) {
    return renderWithBackdrop(
      <div className="flex flex-col items-center justify-center min-h-screen text-white px-4 pt-8 pb-16 sm:p-6 relative">
        {showUpdatePopup && (
          <UpdateModal
            theme={activeMenuTheme}
            onClose={() => setShowUpdatePopup(false)}
          />
        )}
        <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center text-amber-300 drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">{allTranslations.selectLanguageTitle.en} / {allTranslations.selectLanguageTitle.pl}</h1>
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
          <SculptedButton variant="sky" theme={activeMenuTheme} size="xl" onClick={() => handleLanguageSelect('en')}>
            {allTranslations.languageEnglish.en}
          </SculptedButton>
          <SculptedButton variant="crimson" theme={activeMenuTheme} size="xl" onClick={() => handleLanguageSelect('pl')}>
            {allTranslations.languagePolish.pl}
          </SculptedButton>
        </div>
        <VideoCarousel theme={activeMenuTheme} />
        <footer className="absolute bottom-4 sm:bottom-6 text-xs text-slate-300/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">{t('welcome_footer_built_with')}</footer>
      </div>,
      'menu',
      true
    );
  }

  const todayUtcForUi = getUtcDateString();
  const visibleDailyStreak = getVisibleStreakCount(dailyStreak, todayUtcForUi);
  const renderLeaderboardToggle = (theme: BackgroundTheme | null) => {
    const chrome = getLeaderboardChromePalette(theme);
    return (
      <div
        role="tablist"
        aria-label={language === 'pl' ? 'Typ rankingu' : 'Leaderboard type'}
        className="inline-flex items-center gap-1 p-1 rounded-xl mb-3"
        style={{
          background: chrome.panelBg,
          border: `1px solid ${chrome.logo.rimColor}`,
          boxShadow: '0 8px 20px rgba(0, 0, 0, 0.4)',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={leaderboardTab === 'normal'}
          data-testid="leaderboard-tab-normal"
          onClick={() => setLeaderboardTab('normal')}
          className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-[0.06em] transition-all cursor-pointer ${
            leaderboardTab === 'normal' ? 'text-slate-950' : 'text-slate-200 hover:text-white'
          }`}
          style={
            leaderboardTab === 'normal'
              ? { background: 'linear-gradient(180deg, #FDE68A 0%, #F59E0B 100%)' }
              : undefined
          }
        >
          {t('leaderboard_tab_general')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={leaderboardTab === 'daily'}
          data-testid="leaderboard-tab-daily"
          onClick={() => setLeaderboardTab('daily')}
          className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-[0.06em] transition-all cursor-pointer ${
            leaderboardTab === 'daily' ? 'text-slate-950' : 'text-slate-200 hover:text-white'
          }`}
          style={
            leaderboardTab === 'daily'
              ? { background: 'linear-gradient(180deg, #FDE68A 0%, #F59E0B 100%)' }
              : undefined
          }
        >
          {t('leaderboard_tab_daily')}
        </button>
      </div>
    );
  };

  if (showFullLeaderboardPage) {
    const isDailyTab = leaderboardTab === 'daily';
    const formattedUiDate = formatLocalDateDDMMYYYY(todayUtcForUi);
    const fullTitle = isDailyTab
      ? `${t('daily_leaderboard_title')} · ${formattedUiDate}`
      : t('full_leaderboard_page_title');
    return renderWithBackdrop(
      <div className="flex flex-col items-center justify-center min-h-screen text-white px-4 py-4 sm:py-5">
        <h1 className="mb-2 flex justify-center w-full" aria-label={fullTitle}>
          <TitleLogo
            theme={activeMenuTheme}
            variant="hero"
            titleText={isDailyTab ? t('daily_leaderboard_title') : 'Top 10'}
            subtitleText={isDailyTab ? formattedUiDate : (language === 'pl' ? 'Wyników' : 'High Scores')}
            ariaLabel={fullTitle}
            className="max-w-[300px] sm:max-w-[390px]"
          />
        </h1>
        {renderLeaderboardToggle(activeMenuTheme)}
        <LeaderboardTable
          entries={isDailyTab ? dailyHighScores : highScores}
          theme={activeMenuTheme}
          language={language}
          variant="full"
          title={fullTitle}
          isDaily={isDailyTab}
          isLoading={isDailyTab ? isLoadingDailyScores : isLoadingScores}
          errorMessage={(isDailyTab ? dailyScoresError : scoresError) ? t('api_error_load_scores') : null}
          loadingText={t('api_loading_scores')}
          emptyText={isDailyTab ? t('daily_leaderboard_empty') : t('welcome_no_high_scores')}
        />
        <SculptedButton
          variant="back"
          theme={activeMenuTheme}
          size="md"
          onClick={() => setShowFullLeaderboardPage(false)}
          className="mt-4 sm:mt-5 whitespace-nowrap"
        >
          {t('options_back_button_text')}
        </SculptedButton>
      </div>
    );
  }

  if (showOptionsPage) {
    if (currentOptionsView === 'backgrounds') {
      return renderWithBackdrop(
        <BackgroundPicker
          language={language}
          preference={backgroundPreference}
          activeMenuTheme={activeMenuTheme}
          unlockedBackgroundIds={unlockedBackgrounds}
          onSelect={handleSelectBackgroundPreference}
          onBack={() => setCurrentOptionsView('main')}
        />
      );
    }
    const optionsChrome = getLeaderboardChromePalette(activeMenuTheme);
    if (currentOptionsView === 'main') {
      return renderWithBackdrop(
        <div className="flex flex-col items-center justify-center min-h-screen text-white p-6">
          <h1 className="mb-6 flex justify-center w-full" aria-label={t('options_main_title')}>
            <TitleLogo theme={activeMenuTheme} variant="section" titleText={t('options_main_title')} />
          </h1>
          <div className="space-y-3.5 w-full max-w-sm">
            <SculptedButton variant="accent" theme={activeMenuTheme} size="lg" onClick={() => setCurrentOptionsView('backgrounds')} className="w-full">
              {t('options_backgrounds_button_text')}
            </SculptedButton>
            <SculptedButton variant="secondary" theme={activeMenuTheme} size="lg" onClick={() => setCurrentOptionsView('music')} className="w-full">
              {t('options_music_button_text')}
            </SculptedButton>
            <SculptedButton variant="secondary" theme={activeMenuTheme} size="lg" onClick={() => setCurrentOptionsView('graphics')} className="w-full">
              {t('options_graphics_button_text')}
            </SculptedButton>
            <SculptedButton variant="secondary" theme={activeMenuTheme} size="lg" onClick={() => setCurrentOptionsView('graphics_custom')} className="w-full">
              {t('graphics_options_custom_styles_button_text')}
            </SculptedButton>
            <SculptedButton variant="secondary" theme={activeMenuTheme} size="lg" onClick={() => setCurrentOptionsView('grid_size')} className="w-full">
              {t('options_grid_size_button_text')}
            </SculptedButton>
          </div>
          <SculptedButton
            variant="back"
            theme={activeMenuTheme}
            size="md"
            onClick={() => { setShowOptionsPage(false); setCurrentOptionsView('main'); }}
            className="mt-8 whitespace-nowrap"
          >
            {t('options_back_button_text')}
          </SculptedButton>
        </div>
      );
    } else if (currentOptionsView === 'music') {
      return renderWithBackdrop(
        <MusicOptions
          language={language}
          tracks={MUSIC_TRACKS.map(track => ({
            path: track.path,
            label: t(track.nameKey as any),
          }))}
          currentMusicPath={currentMusicPath}
          musicVolume={musicVolume}
          activeMenuTheme={activeMenuTheme}
          pageTitle={t('music_options_page_title')}
          volumeLabel={t('options_volume_label')}
          volumeAriaLabel={t('options_volume_aria_label')}
          backLabel={t('options_back_to_main_options_button_text')}
          onSelectTrack={setCurrentMusicPath}
          onVolumeChange={handleVolumeChange}
          onBack={() => setCurrentOptionsView('main')}
        />
      );
    } else if (currentOptionsView === 'graphics' || currentOptionsView === 'graphics_custom') {
      const styles: BallStyle[] =
        currentOptionsView === 'graphics'
          ? [
              'default',
              'heart',
              'gemstone',
              'square',
              'custom_png',
              'wolf_png',
              'planet_png',
              'fruit_png',
              'skull_png',
            ]
          : [
              'nintendo_png',
              'polityk_png',
              'flag_png',
              'flag2_png',
            ];
      return renderWithBackdrop(
        <BallStyleOptions
          language={language}
          mode={currentOptionsView === 'graphics' ? 'standard' : 'custom'}
          items={styles.map(style => ({
            style,
            label: t(`graphics_options_style_${style}` as any),
          }))}
          selectedStyle={ballStyle}
          unlockedBallStyleIds={unlockedBallStyles}
          skullConditions={skullConditions}
          activeMenuTheme={activeMenuTheme}
          pageTitle={t(currentOptionsView === 'graphics' ? 'graphics_options_page_title' : 'custom_styles_page_title')}
          backLabel={t('options_back_to_main_options_button_text')}
          onSelectStyle={handleSelectBallStyle}
          onBack={() => setCurrentOptionsView('main')}
        />
      );
    } else if (currentOptionsView === 'grid_size') {
      const sizeItems: { size: GridSizeOption; cellPx: number }[] = [
        { size: 'smartphone', cellPx: 60 },
        { size: 'medium', cellPx: 75 },
        { size: 'large', cellPx: 90 },
        { size: 'xlarge', cellPx: 105 },
      ];
      return renderWithBackdrop(
        <GridSizeOptions
          language={language}
          items={sizeItems.map(({ size, cellPx }) => ({
            size,
            cellPx,
            label: t(`grid_size_option_${size}_label` as any),
            description: t(`grid_size_option_${size}_desc` as any),
          }))}
          selectedSize={currentGridSizeOption}
          activeMenuTheme={activeMenuTheme}
          pageTitle={t('grid_size_options_page_title')}
          backLabel={t('options_back_to_main_options_button_text')}
          onSelectSize={(size) => {
            hasUserSelectedGridSizeRef.current = true;
            setCurrentGridSizeOption(size);
          }}
          onBack={() => setCurrentOptionsView('main')}
        />
      );
    }
  }

  if (showInstructionsPage) {
    return renderWithBackdrop(
      <InstructionsPanel
        language={language}
        activeMenuTheme={activeMenuTheme}
        pageTitle={t('instructions_page_title')}
        p1={t('welcome_instructions_p1')}
        p2={t('welcome_instructions_p2')}
        timeBonusInfo={t('welcome_time_bonus_info')}
        scoringInfo={t('welcome_scoring_info')}
        scoringExample={t('welcome_scoring_example')}
        comboInfo={t('welcome_combo_info')}
        colorBombTitle={t('welcome_powerup_color_bomb_title')}
        colorBombDesc={t('welcome_powerup_color_bomb_desc')}
        universalBombTitle={t('welcome_powerup_universal_bomb_title')}
        universalBombDesc={t('welcome_powerup_universal_bomb_desc')}
        backLabel={t('instructions_back_button_text')}
        onBack={() => setShowInstructionsPage(false)}
      />
    );
  }

  if (isGameOver) {
    const gameOverChrome = getLeaderboardChromePalette(activeBackdropTheme);
    const usesSpecialFont = ballStyle === 'nintendo_png' || ballStyle === 'polityk_png';
    return renderWithBackdrop(
      <div
        className="fixed inset-0 bg-slate-950/65 flex flex-col items-center justify-center z-50"
        style={!usesSpecialFont ? { fontFamily: "'Outfit', sans-serif" } : undefined}
      >
        {gameOverAnimationPhase === 'initial' && (<div className="text-center animate-fadeInScaleUp"><h1 className="text-5xl sm:text-7xl font-bold text-rose-400 px-4 drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]">{t(timeLeft <= 0 ? 'gameover_times_up_message' : 'gameover_no_moves_message')}</h1></div>)}
        {gameOverAnimationPhase === 'score_tally' && (<div className="text-center animate-fadeIn"><p className="text-3xl sm:text-4xl mb-4 text-slate-200">{t('gameover_your_score_label')}</p><AnimatedScore finalScore={score} /></div>)}
        {gameOverAnimationPhase === 'final_screen' && (
          <div className="relative w-full max-w-md mx-4 animate-fadeIn">
            <div className="relative z-20 -mb-2 px-8">
              <CrestRail
                uid="gameover-rail"
                position="top"
                accentStart={gameOverChrome.logo.accentStart}
                accentMid={gameOverChrome.logo.accentMid}
                accentEnd={gameOverChrome.logo.accentEnd}
                strokeDark={gameOverChrome.logo.strokeDark}
              />
            </div>
            <div
              className="relative z-10 w-full p-6 rounded-[22px] backdrop-blur-md flex flex-col items-center"
              style={{
                background: gameOverChrome.panelBg,
                border: `1px solid ${gameOverChrome.logo.rimColor}`,
                boxShadow: gameOverChrome.panelShadow,
              }}
            >
              { showNameInput ? (
                <div className="w-full">
                  {gameMode === 'daily' && (
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-300/90 text-center mb-1.5">
                      {t('daily_challenge_hud_label')} · {dailyChallengeDate}
                    </p>
                  )}
                  <h2 className="text-3xl sm:text-4xl font-bold text-amber-300 mb-3 text-center">{t('highscore_new_title')}</h2>
                  <p className="text-2xl sm:text-3xl mb-6 text-center tabular-nums">{t('gameover_your_score_label')}: <span className="font-semibold text-amber-300">{formatLeaderboardScore(score, language)}</span></p>
                  <form onSubmit={handleNameSubmit} className="w-full max-w-xs flex flex-col items-center mx-auto">
                    <input type="text" value={playerName} onChange={(e) => setPlayerName(e.target.value.slice(0,15))} className="w-full px-4 py-2 mb-4 border border-white/20 rounded-xl bg-slate-900/90 text-white focus:ring-2 focus:ring-amber-300 outline-none" maxLength={15} required aria-label={t('highscore_player_name_input_aria')} />
                    <SculptedButton type="submit" variant="accent" theme={activeBackdropTheme} size="lg" disabled={isLoadingScores}>
                      {isLoadingScores ? t('api_loading_scores') : t('highscore_submit_button_text')}
                    </SculptedButton>
                    {scoresError && <p className="mt-3 text-sm text-rose-400 text-center">{t('api_error_submit_score')}</p>}
                  </form>
                </div>
              ) : (
                <div className="text-center w-full">
                  {gameMode === 'daily' && (
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-300/90 mb-1">
                      {t('daily_challenge_hud_label')} · {dailyChallengeDate}
                    </p>
                  )}
                  <h1 className="text-4xl sm:text-5xl font-bold text-rose-400 mb-2">{t('gameover_title')}</h1>
                  <p className="text-xl sm:text-2xl mb-4 tabular-nums">{t('gameover_your_score_label')}: <span className="text-amber-300 font-semibold">{formatLeaderboardScore(score, language)}</span></p>
                  {gameMode === 'daily' && (
                    <div className="w-full mb-5 text-left">
                      <LeaderboardTable
                        entries={dailyHighScores}
                        theme={activeBackdropTheme}
                        language={language}
                        variant="compact"
                        title={`${t('daily_leaderboard_title')} · ${dailyChallengeDate}`}
                        isLoading={isLoadingDailyScores}
                        errorMessage={dailyScoresError ? t('api_error_load_scores') : null}
                        loadingText={t('api_loading_scores')}
                        emptyText={t('daily_leaderboard_empty')}
                      />
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    {gameMode === 'daily' && (
                      <SculptedButton variant="accent" theme={activeBackdropTheme} size="md" onClick={handleRestartGame}>
                        {t('daily_retry_button_text')}
                      </SculptedButton>
                    )}
                    <SculptedButton variant="primary" theme={activeBackdropTheme} size={gameMode === 'daily' ? 'md' : 'xl'} onClick={handleResetGame}>
                      {t('gameover_back_to_welcome_button_text')}
                    </SculptedButton>
                  </div>
                </div>
              )}
            </div>
            <div className="relative z-20 -mt-2 px-10">
              <CrestRail
                uid="gameover-rail"
                position="bottom"
                accentStart={gameOverChrome.logo.accentStart}
                accentMid={gameOverChrome.logo.accentMid}
                accentEnd={gameOverChrome.logo.accentEnd}
                strokeDark={gameOverChrome.logo.strokeDark}
              />
            </div>
          </div>
        )}
      </div>,
      'game'
    );
  }

  if (!gameStarted) { 
    const isDailyTab = leaderboardTab === 'daily';
    const formattedUiDate = formatLocalDateDDMMYYYY(todayUtcForUi);
    const compactEntries = (isDailyTab ? dailyHighScores : highScores).slice(0, TOP_SCORES_TO_DISPLAY);
    const compactTitle = isDailyTab
      ? `${t('daily_leaderboard_title')} · ${formattedUiDate}`
      : t('welcome_top_scores_title');

    return renderWithBackdrop(
      <div className="flex flex-col items-center justify-center min-h-screen text-white p-6">
        {show2027Popup && (
          <NewYear2027Popup onDone={() => setShow2027Popup(false)} />
        )}
        <h1 className="mb-3 flex justify-center w-full" aria-label={t('welcome_title')}>
          {/* Removable one-shot decorative logo intro (main menu only) */}
          <LogoChainOverlay>
            <TitleLogo theme={activeMenuTheme} variant="hero" />
          </LogoChainOverlay>
        </h1>
        <p className="text-lg sm:text-xl text-slate-200 mb-4 text-center max-w-md drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">{t('welcome_subtitle')}</p>
        {renderLeaderboardToggle(activeMenuTheme)}
        <LeaderboardTable
          entries={compactEntries}
          theme={activeMenuTheme}
          language={language}
          variant="compact"
          title={compactTitle}
          isLoading={isDailyTab ? isLoadingDailyScores : isLoadingScores}
          errorMessage={(isDailyTab ? dailyScoresError : scoresError) ? t('api_error_load_scores') : null}
          loadingText={t('api_loading_scores')}
          emptyText={isDailyTab ? t('daily_leaderboard_empty') : t('welcome_no_high_scores')}
          className="mb-7"
        />
        <div className="flex flex-col space-y-3.5 w-full max-w-xs sm:max-w-sm">
          <SculptedButton data-start="true" variant="primary" theme={activeMenuTheme} size="xl" onClick={handleStartGame} className="w-full">
            {t('welcome_start_button_text')}
          </SculptedButton>
          <SculptedButton
            data-testid="daily-challenge-button"
            variant="accent"
            theme={activeMenuTheme}
            size="lg"
            onClick={handleStartDailyGame}
            aria-label={t('daily_challenge_button_aria')}
            className="w-full"
          >
            <span>{t('daily_challenge_button_text')}</span>
            {visibleDailyStreak > 0 && (
              <span
                data-testid="daily-streak-badge"
                aria-label={t('daily_streak_aria', { count: visibleDailyStreak })}
                className="ml-2 inline-flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-0.5 text-sm font-extrabold text-amber-100 border border-amber-200/40 tabular-nums"
              >
                <span aria-hidden="true">🔥</span>
                <span>{visibleDailyStreak}</span>
              </span>
            )}
          </SculptedButton>
          <SculptedButton variant="secondary" theme={activeMenuTheme} size="lg" onClick={() => setShowInstructionsPage(true)} className="w-full">
            {t('welcome_instructions_button_text')}
          </SculptedButton>
          <SculptedButton variant="secondary" theme={activeMenuTheme} size="lg" onClick={() => setShowFullLeaderboardPage(true)} className="w-full">
            {t('welcome_full_leaderboard_button_text')}
          </SculptedButton>
          <SculptedButton variant="secondary" theme={activeMenuTheme} size="lg" onClick={() => { setShowOptionsPage(true); setCurrentOptionsView('main'); }} className="w-full">
            {t('welcome_options_button_text')}
          </SculptedButton>
          <SculptedButton
            data-testid="enter-vr-button"
            variant="secondary"
            theme={activeMenuTheme}
            size="lg"
            onClick={handleEnterVr}
            aria-label={t('enter_vr_button_aria')}
            className="w-full"
          >
            {t('enter_vr_button_text')}
          </SculptedButton>
          {vrNotice && (
            <button
              type="button"
              role="status"
              aria-live="polite"
              data-testid="vr-unavailable-notice"
              onClick={() => setVrNotice(null)}
              className="w-full rounded-xl border border-amber-300/45 bg-slate-950/85 px-4 py-2.5 text-center text-sm font-semibold text-amber-100 shadow-lg backdrop-blur-md cursor-pointer"
            >
              {vrNotice}
            </button>
          )}
        </div>
      </div>,
      'menu',
      true
    );
  }

  const usesSpecialFont = ballStyle === 'nintendo_png' || ballStyle === 'polityk_png';
  const gameChrome = getLeaderboardChromePalette(activeBackdropTheme);
  const scaledBoardWidthPx = Math.round(effectiveGameAreaTargetWidth * gameAreaScale);
  const footerInstructionText = t('game_footer_instruction');

  return renderWithBackdrop(
    <div
      className="flex flex-col items-center justify-center min-h-screen text-white px-2 py-2 sm:px-3 sm:py-3 relative overflow-hidden"
      style={!usesSpecialFont ? { fontFamily: "'Outfit', sans-serif" } : undefined}
    >
      <header className="mb-1.5 text-center flex justify-center">
        <h1 className="flex justify-center" aria-label={t('game_header_title')}>
          <TitleLogo theme={activeBackdropTheme} variant="compact" />
        </h1>
      </header>
      <div className="flex flex-col items-center">
        <GameHud
          theme={activeBackdropTheme}
          language={language}
          scoreLabel={t('game_score_display_label')}
          score={score}
          timeLabel={t('game_time_display_label')}
          formattedTime={formatTime(timeLeft)}
          isTimeLow={timeLeft <= 10}
          rankDisplay={currentPlayerRankDisplay}
          widthPx={scaledBoardWidthPx}
          onPause={handlePauseGame}
          pauseLabel={t('game_pause_button_text')}
          pauseAriaLabel={t('game_pause_button_aria')}
          isPaused={pausePhase !== 'playing'}
          modeBadge={gameMode === 'daily' ? `${t('daily_challenge_hud_label')} · ${dailyChallengeDate}` : null}
          comboState={comboState}
          comboTimerPaused={pausePhase !== 'playing' || isShuffling}
        />
        <div
          className="relative"
          data-testid="game-board-wrapper"
          data-grid-size={currentGridSizeOption}
          data-cell-size={effectiveCellSize}
          data-shuffling={isShuffling ? 'true' : 'false'}
          style={{
            width: `${scaledBoardWidthPx}px`,
            height: `${effectiveGameAreaTargetHeight * gameAreaScale}px`,
          }}
        >
          <div
            aria-hidden={isBoardCovered(pausePhase)}
            className={isShuffling && !isBoardCovered(pausePhase) ? 'transition-opacity duration-200 opacity-75 animate-pulse' : 'transition-opacity duration-200 opacity-100'}
            style={{
              width: 'max-content',
              transform: `scale(${gameAreaScale})`,
              transformOrigin: 'top left',
              visibility: isBoardCovered(pausePhase) ? 'hidden' : 'visible',
              pointerEvents: isBoardCovered(pausePhase) || isShuffling ? 'none' : 'auto',
            }}
          >
            <GameBoard 
              gridRef={gridElementRef} 
              board={board} 
              selectedBalls={selectedBalls} 
              hintPositions={hintPositions}
              dissolvingBalls={dissolvingBalls} 
              animatingBalls={animatingBalls} 
              activeExplosions={activeExplosions} 
              activeSmallExplosions={activeSmallExplosions}
              burstEvents={burstEvents}
              comboShatterEvents={comboShatterEvents}
              comboState={comboState}
              burstResetToken={burstResetToken}
              boardShake={boardShake}
              onBallMouseDown={handleBallMouseDown} 
              onBallMouseEnter={handleBallMouseEnter} 
              onBoardInteract={clearHintAndResetIdleTimer}
              backgroundImageUrl={gameBoardBackgroundUrl} 
              backgroundTheme={gameBoardTheme}
              ballStyle={ballStyle} 
              effectiveCellSize={effectiveCellSize} 
              effectiveLineStrokeWidth={effectiveLineStrokeWidth} 
              effectiveHeartTextSizeClass={effectiveHeartTextSizeClass} 
              effectivePowerUpRingStyles={effectivePowerUpRingStyles} 
            />
          </div>
          {isShuffling && pausePhase === 'playing' && (
            <div
              data-testid="shuffle-notice"
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4"
            >
              <div
                className="flex flex-col items-center gap-2 rounded-2xl px-5 py-4 text-center backdrop-blur-md max-w-[90%] animate-fadeInScaleUp"
                style={{
                  background: gameChrome.panelBg,
                  border: `1px solid ${gameChrome.logo.rimColor}`,
                  boxShadow: gameChrome.panelShadow,
                  animationDuration: '250ms',
                }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="w-7 h-7 animate-spin"
                  style={{ color: gameChrome.scoreText.gold, animationDuration: '900ms' }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12a9 9 0 0 1-15.5 6.36" />
                  <path d="M3 12a9 9 0 0 1 15.5-6.36" />
                  <polyline points="18 2 18.8 6 14.8 6.4" />
                  <polyline points="6 22 5.2 18 9.2 17.6" />
                </svg>
                <p
                  className="text-sm sm:text-base font-bold tracking-[0.02em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]"
                  style={{ color: gameChrome.logo.textTop }}
                >
                  {t('shuffle_no_moves_message')}
                </p>
              </div>
            </div>
          )}
          {pausePhase !== 'playing' && (
            <PauseOverlay
              phase={pausePhase}
              countdown={resumeCountdown}
              theme={activeBackdropTheme}
              titleText={t('pause_title')}
              resumingLabel={t('pause_resuming_label')}
              resumeLabel={t('pause_resume_button_text')}
              restartLabel={t('pause_restart_button_text')}
              menuLabel={t('pause_menu_button_text')}
              shortcutHint={t('pause_hint_shortcut')}
              onResume={handleRequestResume}
              onRestart={handleRestartGame}
              onMenu={handleResetGame}
            />
          )}
        </div>
      </div>
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3">
        {!isCustomThemedBallStyle && (
          <SculptedButton
            variant="secondary"
            theme={activeBackdropTheme}
            size="sm"
            ornate
            onClick={handleCycleGameBackground}
            title={activeBackdropTheme ? (language === 'pl' ? activeBackdropTheme.labelPl : activeBackdropTheme.labelEn) : undefined}
            aria-label={activeBackdropTheme ? `${t('game_next_background_label')} (${language === 'pl' ? activeBackdropTheme.labelPl : activeBackdropTheme.labelEn})` : t('game_next_background_label')}
            className="px-7 whitespace-nowrap"
          >
            {t('game_next_background_label')}
          </SculptedButton>
        )}
        <SculptedButton
          variant={isRestartConfirming ? 'danger' : 'secondary'}
          theme={activeBackdropTheme}
          size="sm"
          ornate
          data-testid="game-restart-button"
          onClick={handleQuickRestartPress}
          aria-label={isRestartConfirming ? t('game_restart_confirm_aria') : t('game_restart_button_aria')}
          title={isRestartConfirming ? t('game_restart_confirm_aria') : t('game_restart_button_aria')}
          className="px-7 min-w-[136px] whitespace-nowrap"
        >
          {isRestartConfirming ? t('game_restart_confirm_text') : t('game_restart_button_text')}
        </SculptedButton>
        <SculptedButton
          variant="back"
          theme={activeBackdropTheme}
          size="sm"
          ornate
          onClick={handleResetGame}
          className="px-7 whitespace-nowrap"
        >
          {t('game_reset_button_text')}
        </SculptedButton>
      </div>
      {footerInstructionText && (
        <footer className="mt-2 inline-flex items-center justify-center gap-2 text-xs sm:text-sm text-center tracking-[0.01em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={{ color: gameChrome.nameText, opacity: 0.78 }}>
          <span aria-hidden="true" className="w-1 h-1 rotate-45 hidden sm:inline-block" style={{ backgroundColor: gameChrome.logo.accentStart }} />
          <span>{footerInstructionText}</span>
          <span aria-hidden="true" className="w-1 h-1 rotate-45 hidden sm:inline-block" style={{ backgroundColor: gameChrome.logo.accentEnd }} />
        </footer>
      )}
    </div>,
    'game'
  );
};

export default App;
