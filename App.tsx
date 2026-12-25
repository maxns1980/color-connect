
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameBoard from './components/GameBoard';
import BallCell from './components/BallCell';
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

const MUSIC_TRACKS = [
  { path: '/sounds/music-track-1.mp3', nameKey: 'music_track_1_name' },
  { path: '/sounds/music-track-2.mp3', nameKey: 'music_track_2_name' },
  { path: '/sounds/music-track-3.mp3', nameKey: 'music_track_3_name' },
  { path: '/sounds/music-track-4.mp3', nameKey: 'music_track_4_name' },
  { path: '/sounds/music-track-5.mp3', nameKey: 'music_track_5_name' },
  { path: '/sounds/music-track-6.mp3', nameKey: 'music_track_6_name' },
  { path: '/sounds/music-track-7.mp3', nameKey: 'music_track_7_name' },
  { path: '/sounds/music-track-8.mp3', nameKey: 'music_track_8_name' },
  { path: '/sounds/music-track-9.mp3', nameKey: 'music_track_9_name' },
  { path: '/sounds/music-track-10.mp3', nameKey: 'music_track_10_name' },
];

type Language = 'en' | 'pl';

const allTranslations = {
  selectLanguageTitle: { en: "Select Language", pl: "Wybierz Język" },
  languagePolish: { en: "Polski", pl: "Polski" },
  languageEnglish: { en: "English", pl: "English" },
  welcome_title: { en: "COLOR CONNECT v2.5", pl: "COLOR CONNECT v2.5" },
  welcome_subtitle: { en: "A fast-paced ball connecting puzzle game.", pl: "Szybka gra logiczna polegająca na łączeniu kulek." },
  welcome_instructions_button_text: { en: "How to Play", pl: "Jak Grać?" },
  welcome_options_button_text: { en: "Opcje", pl: "Opcje" }, 
  welcome_full_leaderboard_button_text: { en: "Full Leaderboard", pl: "Pełna Tablica Wyników"},
  welcome_top_scores_title: { en: `Top 3 Wyniki`, pl: `Top 3 Wyniki` },
  welcome_score_label: { en: "Score", pl: "Wynik" }, 
  welcome_date_label: { en: "Date", pl: "Data" }, 
  welcome_no_high_scores: { en: "No high scores yet. Be the first!", pl: "Brak najlepszych wyników. Bądź pierwszy!" },
  welcome_start_button_text: { en: "Start Game", pl: "Rozpocznij Grę" },
  welcome_start_button_aria: { en: "Start Game", pl: "Rozpocznij Grę" },
  welcome_footer_built_with: { en: "Built with Gemini", pl: "Stworzone z Gemini" },
  instructions_page_title: { en: "Game Instructions", pl: "Instrukcja Gry" },
  instructions_back_button_text: { en: "Back to Menu", pl: "Powrót do Menu" },
  welcome_instructions_p1: { en: `Connect ${MIN_MATCH_LENGTH} or more balls of the same color, horizontally or vertically.`, pl: `Połącz ${MIN_MATCH_LENGTH} lub więcej kulek tego samego koloru, poziomo lub pionowo.` },
  welcome_instructions_p2: { en: `You have ${GAME_DURATION_SECONDS / 60} minute to score as high as you can!`, pl: `Masz ${GAME_DURATION_SECONDS / 60} minutę, aby zdobyć jak najwięcej punktów!` },
  welcome_time_bonus_info: { en: "Connecting longer chains grants time bonuses: 4 balls = +2s, 5 = +4s, 6 = +6s, 7 = +8s, 8 = +10s, >8 = +12s.", pl: "Dłuższe łańcuchy dają bonusy czasowe: 4 kulki = +2s, 5 = +4s, 6 = +6s, 7 = +8s, 8 = +10s, >8 = +12s." },
  welcome_scoring_info: { en: "Points are awarded using the formula: (number of connected balls)² × 10.", pl: "Punkty są przyznawane według wzoru: (liczba połączonych kulek)² × 10." },
  welcome_scoring_example: { en: "For example, connecting 3 balls gives 3×3×10 = 90 points.", pl: "Na przykład, połączenie 3 kulek daje 3×3×10 = 90 punktów." },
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
  options_grid_size_button_text: { en: "Grid & Ball Size", pl: "Rozmiar Siatki i Kulek"},
  options_back_button_text: { en: "Back to Menu", pl: "Powrót do Menu" }, 
  graphics_options_custom_styles_button_text: { en: "Custom Styles", pl: "NIESTANDARDOWE STYLE KULEK" }, 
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

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [languageSelected, setLanguageSelected] = useState<boolean>(false);
  const [showInstructionsPage, setShowInstructionsPage] = useState<boolean>(false); 
  const [showOptionsPage, setShowOptionsPage] = useState<boolean>(false); 
  const [currentOptionsView, setCurrentOptionsView] = useState<'main' | 'music' | 'graphics' | 'graphics_custom' | 'grid_size'>('main');
  const [ballStyle, setBallStyle] = useState<BallStyle>('default');
  const [currentGridSizeOption, setCurrentGridSizeOption] = useState<GridSizeOption>('smartphone');
  const [showFullLeaderboardPage, setShowFullLeaderboardPage] = useState<boolean>(false);
  const [currentMusicPath, setCurrentMusicPath] = useState<string>(MUSIC_TRACKS[0].path); 
  const [musicVolume, setMusicVolume] = useState<number>(0.4); 
  const [showUpdatePopup, setShowUpdatePopup] = useState<boolean>(true);

  const [gameAreaScale, setGameAreaScale] = useState<number>(1);
  const [gameBoardBackgroundUrl, setGameBoardBackgroundUrl] = useState<string | null>(null);
  
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [gameOverAnimationPhase, setGameOverAnimationPhase] = useState<'initial' | 'score_tally' | 'final_screen'>('initial');
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION_SECONDS);

  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [isLoadingScores, setIsLoadingScores] = useState<boolean>(false);
  const [scoresError, setScoresError] = useState<string | null>(null);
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
  const [isBoardUpdating, setIsBoardUpdating] = useState<boolean>(false);
  const [isUniversalBombOnBoard, setIsUniversalBombOnBoard] = useState<boolean>(false);

  const { effectiveCellSize, effectiveHeartTextSizeClass, effectivePowerUpRingStyles, effectiveLineStrokeWidth, effectiveGameAreaTargetWidth } = React.useMemo(() => {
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
    const gameAreaTarget = cellSize * BOARD_COLS + 16; 

    return {
      effectiveCellSize: cellSize,
      effectiveHeartTextSizeClass: heartText,
      effectivePowerUpRingStyles: powerUpRing,
      effectiveLineStrokeWidth: lineStroke,
      effectiveGameAreaTargetWidth: gameAreaTarget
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
        if (!supabase.auth) {
            setScoresError("Supabase client not configured.");
            setHighScores([]);
            setIsLoadingScores(false);
            return;
        }
        const { data, error } = await supabase
          .from('high_scores')
          .select('name, score, date')
          .order('score', { ascending: false })
          .limit(MAX_HIGH_SCORES);

        if (error) throw error;
        setHighScores(data as HighScoreEntry[] || []); 
      } catch (error: any) {
        console.error("Error fetching high scores:", error);
        setScoresError(error.message || t('api_error_load_scores'));
        setHighScores([]); 
      } finally {
        setIsLoadingScores(false);
      }
    };

    fetchHighScores();
  }, [languageSelected, t]);

  useEffect(() => {
    if (!languageSelected) {
      if (backgroundMusicRef.current && !backgroundMusicRef.current.paused) {
        backgroundMusicRef.current.pause();
      }
      return;
    }
    let audio = backgroundMusicRef.current;
    let pathForAudioPlayback = currentMusicPath; 
    
    if (gameStarted && !isGameOver) {
      if (ballStyle === 'nintendo_png') {
        pathForAudioPlayback = '/sounds/nintendo.mp3'; 
      } else if (ballStyle === 'polityk_png') {
        pathForAudioPlayback = '/sounds/polityk.mp3';
      } else if (ballStyle === 'flag2_png') {
        pathForAudioPlayback = '/sounds/flag2-music.mp3';
      }
    }

    const absoluteAudioURL = new URL(pathForAudioPlayback, window.location.origin).href;
    const playWhenReady = (audioElement: HTMLAudioElement) => {
      if (audioElement.paused && audioElement.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
        audioElement.play().catch(() => {});
      }
    };
    const handleCanPlayThrough = (event: Event) => {
      const audioElement = event.target as HTMLAudioElement;
      playWhenReady(audioElement);
    };
    if (!audio) {
      audio = new Audio(absoluteAudioURL);
      audio.loop = true;
      audio.volume = musicVolume; 
      audio.addEventListener('canplaythrough', handleCanPlayThrough);
      backgroundMusicRef.current = audio;
      playWhenReady(audio); 
    } else {
      audio.volume = musicVolume; 
      const currentAudioSrcNormalized = new URL(audio.src, window.location.origin).pathname;
      const desiredSrcNormalized = new URL(pathForAudioPlayback, window.location.origin).pathname;
      if (currentAudioSrcNormalized !== desiredSrcNormalized) {
        audio.removeEventListener('canplaythrough', handleCanPlayThrough);
        audio.pause();
        audio.src = absoluteAudioURL; 
        audio.addEventListener('canplaythrough', handleCanPlayThrough);
        audio.load(); 
        playWhenReady(audio); 
      } else {
         playWhenReady(audio); 
      }
    }
    return () => {
      if (audio) audio.removeEventListener('canplaythrough', handleCanPlayThrough);
    };
  }, [languageSelected, currentMusicPath, musicVolume, gameStarted, ballStyle, isGameOver]);
  
  useEffect(() => {
    const calculateScale = () => {
      if (!gameStarted) {
        setGameAreaScale(1); 
        return;
      }
      const screenWidth = window.innerWidth;
      if (screenWidth < effectiveGameAreaTargetWidth) {
        const newScale = screenWidth / effectiveGameAreaTargetWidth;
        setGameAreaScale(Math.min(1, newScale)); 
      } else {
        setGameAreaScale(1);
      }
    };
    calculateScale(); 
    window.addEventListener('resize', calculateScale);
    return () => window.removeEventListener('resize', calculateScale);
  }, [gameStarted, effectiveGameAreaTargetWidth]);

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

  useEffect(() => {
    let timerId: number | undefined;
    const handleDocumentInteraction = (e: PointerEvent) => {
      if (!e.isTrusted) return;
      setShowUpdatePopup(false);
    };

    if (!languageSelected && showUpdatePopup) {
      timerId = window.setTimeout(() => {
        setShowUpdatePopup(false);
      }, 8000);

      document.addEventListener('pointerdown', handleDocumentInteraction);

      return () => {
        clearTimeout(timerId);
        document.removeEventListener('pointerdown', handleDocumentInteraction);
      };
    }
    return () => {
      clearTimeout(timerId);
      document.removeEventListener('pointerdown', handleDocumentInteraction);
    };
  }, [languageSelected, showUpdatePopup]);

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
      if (Array.isArray(updatedScoresData) && updatedScoresData.length > 0) {
        setHighScores(updatedScoresData as HighScoreEntry[]);
      } else if (supabase.auth) {
        // Score saved but no list returned; re-read publicly via anon key.
        const { data } = await supabase
          .from('high_scores')
          .select('name, score, date')
          .order('score', { ascending: false })
          .limit(MAX_HIGH_SCORES);
        if (data) setHighScores(data as HighScoreEntry[]);
      }
      return true;
    } catch (error: any) {
      console.error('Error submitting high score:', error);
      setScoresError(t('api_error_submit_score'));
      return false;
    } finally {
      setIsLoadingScores(false);
    }
  }, [t]);

  const checkPossibleMoves = useCallback((currentBoard: BoardState): boolean => {
    const rows = currentBoard.length;
    const cols = currentBoard[0].length;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const firstBall = currentBoard[r][c];
            if (!firstBall || firstBall.powerUpType === 'universalBomb') continue;
            if (c + 1 < cols) {
                const secondBall = currentBoard[r][c + 1];
                if (secondBall && secondBall.powerUpType !== 'universalBomb' && secondBall.color === firstBall.color) return true; 
            }
            if (r + 1 < rows) {
                const secondBall = currentBoard[r + 1][c];
                if (secondBall && secondBall.powerUpType !== 'universalBomb' && secondBall.color === firstBall.color) return true; 
            }
        }
    }
    return false; 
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
    return newBoard;
  }, [checkPossibleMoves]);
  
  const [board, setBoard] = useState<BoardState>(() => createInitialBoard());
  const [selectedBalls, setSelectedBalls] = useState<SelectedBallEntity[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const playSoundEffect = useCallback((soundPath: string) => {
    try {
      const audio = new Audio(soundPath);
      audio.play().catch(() => {});
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (!languageSelected || !gameStarted || isGameOver || timeLeft <= 0) {
      if (timeLeft <= 0 && !isGameOver && gameStarted && languageSelected) {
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
  }, [gameStarted, isGameOver, timeLeft, languageSelected, setIsGameOver, playSoundEffect]);
  
  useEffect(() => {
    if (isGameOver) {
      if (!hasSubmittedScoreThisSession && score > 0) {
        const qualifies = highScores.length < MAX_HIGH_SCORES || score > (highScores[MAX_HIGH_SCORES - 1]?.score || 0);
        setShowNameInput(qualifies);
      } else {
        setShowNameInput(false); 
      }
    } else {
      setShowNameInput(false);
    }
  }, [isGameOver, score, highScores, hasSubmittedScoreThisSession]);
  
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
    let scoresBetterThanCurrent = 0;
    for (const hs of highScores) {
      if (hs.score > score) scoresBetterThanCurrent++;
    }
    const playerRank = scoresBetterThanCurrent + 1;
    if (playerRank <= MAX_HIGH_SCORES) {
      setCurrentPlayerRankDisplay(`${t('game_rank_label')} ${playerRank}`);
    } else {
      setCurrentPlayerRankDisplay(null);
    }
  }, [score, highScores, gameStarted, isGameOver, t]);

  const isAdjacent = (pos1: Position, pos2: Position): boolean => {
    const dr = Math.abs(pos1.row - pos2.row);
    const dc = Math.abs(pos1.col - pos2.col);
    return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
  };

  const handleBallMouseDown = useCallback((e: React.MouseEvent | React.TouchEvent, row: number, col: number, ball: Ball) => {
    if (!e.isTrusted) return; // ANTI-BOT CHECK
    if (isBoardUpdating || !languageSelected || !gameStarted || isGameOver || timeLeft <= 0) return;
    if (ball.powerUpType === 'universalBomb') return;

    setIsDragging(true);
    setSelectedBalls([{ row, col, id: ball.id, color: ball.color, powerUpType: ball.powerUpType }]);
    lastHoveredCellRef.current = { row, col }; 
  }, [isGameOver, timeLeft, gameStarted, languageSelected, isBoardUpdating]);
  
  const handleBallMouseEnter = useCallback((e: React.MouseEvent, row: number, col: number, ballHovered: Ball | null) => {
    if (!e.isTrusted) return; // ANTI-BOT CHECK
    if (isBoardUpdating || !languageSelected || !gameStarted || isGameOver || timeLeft <= 0 || !isDragging || selectedBalls.length === 0 || !ballHovered) return;
    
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

  const processMatchAndRefill = useCallback(() => {
    if (selectedBalls.length < MIN_MATCH_LENGTH) {
      setSelectedBalls([]);
      setIsBoardUpdating(false); 
      return;
    }

    setIsBoardUpdating(true);
    movesCountRef.current += 1;
    maxChainRef.current = Math.max(maxChainRef.current, selectedBalls.length);
    const currentChainForLogic = [...selectedBalls];
    const chainBallsPositions = new Set<string>(currentChainForLogic.map(b => `${b.row}-${b.col}`));

    let currentScoreGain = (currentChainForLogic.length * currentChainForLogic.length * 10);
    let totalBonusPoints = 0;
    const uniqueBonusPositions = new Set<string>(); 

    const activatedColorBombs = currentChainForLogic.filter(selBall => board[selBall.row][selBall.col]?.powerUpType === 'colorBomb');

    activatedColorBombs.forEach(bombInChain => {
        for (let r = 0; r < BOARD_ROWS; r++) {
            for (let c = 0; c < BOARD_COLS; c++) {
                const bBall = board[r][c];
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
    
    const activatedUniversalBombs = currentChainForLogic.filter(selBall => board[selBall.row][selBall.col]?.powerUpType === 'universalBomb');

    activatedUniversalBombs.forEach(bombInChain => {
        const newExplosion: ExplosionEffect = { id: crypto.randomUUID(), row: bombInChain.row, col: bombInChain.col };
        setActiveExplosions(prev => [...prev, newExplosion]);
        setTimeout(() => setActiveExplosions(prev => prev.filter(exp => exp.id !== newExplosion.id)), EXPLOSION_ANIMATION_DURATION_MS);
        for (let r = Math.max(0, bombInChain.row - UNIVERSAL_BOMB_RADIUS); r <= Math.min(BOARD_ROWS - 1, bombInChain.row + UNIVERSAL_BOMB_RADIUS); r++) {
            for (let c = Math.max(0, bombInChain.col - UNIVERSAL_BOMB_RADIUS); c <= Math.min(BOARD_COLS - 1, bombInChain.col + UNIVERSAL_BOMB_RADIUS); c++) {
                if (board[r][c]) { 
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

    activatedColorBombs.forEach(bombInChain => {
      uniqueBonusPositions.forEach(posStr => {
        const [r_ex, c_ex] = posStr.split('-').map(Number);
        if (board[r_ex][c_ex]?.color === bombInChain.color) {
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

    setDissolvingBalls(finalDissolvingPositions);

    if (currentScoreGain > 0) {
      if (activatedColorBombs.length > 0) playSoundEffect('/sounds/color-bomb.mp3');
      else if (activatedUniversalBombs.length > 0) playSoundEffect('/sounds/bomb.mp3');
      else playSoundEffect('/sounds/match-success.mp3');

      setScore(prev => prev + currentScoreGain);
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
    
    setSelectedBalls([]);

    setTimeout(() => {
      let newBoard = board.map(row => row.map(cell => cell ? { ...cell } : null));
      finalDissolvingPositions.forEach(pos => newBoard[pos.row][pos.col] = null);

      const newAnimatingBallsMap = new Map<string, { fromRow: number }>();
      for (let c = 0; c < BOARD_COLS; c++) {
        let writeRow = BOARD_ROWS - 1;
        for (let r = BOARD_ROWS - 1; r >= 0; r--) {
          if (newBoard[r][c] !== null) {
            const ballToMove = newBoard[r][c]!;
            if (r !== writeRow) {
              newAnimatingBallsMap.set(ballToMove.id, { fromRow: r });
              newBoard[writeRow][c] = ballToMove;
              newBoard[r][c] = null;
            }
            writeRow--;
          }
        }
      }
      
      let localIsUBOnBoard = false;
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          if (newBoard[r][c]?.powerUpType === 'universalBomb') { localIsUBOnBoard = true; break; }
        }
        if (localIsUBOnBoard) break;
      }

      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          if (newBoard[r][c] === null) {
            const newBall = generateRandomBall(true, localIsUBOnBoard); 
            newBoard[r][c] = newBall;
            if (newBall.powerUpType === 'universalBomb') localIsUBOnBoard = true; 
            newAnimatingBallsMap.set(newBall.id, { fromRow: r - BOARD_ROWS });
          }
        }
      }
      
      setBoard(newBoard);
      setIsUniversalBombOnBoard(localIsUBOnBoard); 
      setAnimatingBalls(newAnimatingBallsMap);
      setDissolvingBalls([]);

      setTimeout(() => {
        setAnimatingBalls(new Map());
        if (!checkPossibleMoves(newBoard)) setIsGameOver(true);
        setIsBoardUpdating(false);
      }, FALL_ANIMATION_DURATION_MS);
    }, DISSOLVE_ANIMATION_DURATION_MS);
  }, [board, selectedBalls, checkPossibleMoves, setIsGameOver, setScore, setTimeLeft, setBoard, isUniversalBombOnBoard, playSoundEffect]);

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
      handleBallMouseEnter({isTrusted: true} as any, targetRow, targetCol, board[targetRow][targetCol]); 
    };
    if (languageSelected && gameStarted && !isGameOver && timeLeft > 0) {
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
    board, handleBallMouseEnter, isBoardUpdating, gameAreaScale, effectiveCellSize
  ]);

  const handleResetGame = useCallback(() => {
    setIsGameOver(false);
    setGameOverAnimationPhase('initial');
    setScore(0);
    setTimeLeft(GAME_DURATION_SECONDS);
    setBoard(createInitialBoard());
    setSelectedBalls([]);
    setIsDragging(false);
    setShowNameInput(false);
    setPlayerName("");
    setHasSubmittedScoreThisSession(false);
    lastHoveredCellRef.current = null;
    setDissolvingBalls([]); 
    setAnimatingBalls(new Map());
    setActiveExplosions([]); 
    setActiveSmallExplosions([]);
    setIsBoardUpdating(false);
    setGameStarted(false); 
    setShowOptionsPage(false); 
    setCurrentOptionsView('main'); 
    setShowInstructionsPage(false);
    setShowFullLeaderboardPage(false); 
    setCurrentPlayerRankDisplay(null);
    setGameBoardBackgroundUrl(null); 
    setIsUniversalBombOnBoard(false);
    gameTokenRef.current = null;
    tokenRequestRef.current += 1;
    movesCountRef.current = 0;
    maxChainRef.current = 0;
  }, [createInitialBoard]);

  const handleStartGame = () => {
    handleResetGame();
    // Ask the server for a one-time game session token. The game starts
    // immediately either way; without a token the score just cannot be
    // saved at the end (no direct-insert fallback).
    const tokenRequestId = tokenRequestRef.current;
    fetch('/api/high-scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'start' }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Start failed: ${response.status}`);
        const data = await response.json();
        if (tokenRequestRef.current === tokenRequestId && typeof data?.token === 'string') {
          gameTokenRef.current = data.token;
        }
      })
      .catch((error) => {
        console.error('Could not start a high-score session:', error);
        if (tokenRequestRef.current === tokenRequestId) gameTokenRef.current = null;
      });
    let bg: string | null = null;
    const defs = ['/images/backgrounds/background-1.jpg', '/images/backgrounds/background-2.jpg', '/images/backgrounds/background-3.jpg', '/images/backgrounds/background-4.jpg', '/images/backgrounds/background-5.jpg'];
    const flags = ['/images/backgrounds/flag2-background1.jpg', '/images/backgrounds/flag2-background2.jpg', '/images/backgrounds/flag2-background3.jpg', '/images/backgrounds/flag2-background4.jpg', '/images/backgrounds/flag2-background5.jpg', '/images/backgrounds/flag2-background6.jpg'];
    if (ballStyle === 'nintendo_png') bg = '/images/backgrounds/nintendo-background.jpg';
    else if (ballStyle === 'polityk_png') bg = '/images/backgrounds/polityk-background.jpg';
    else if (ballStyle === 'flag2_png') bg = flags[Math.floor(Math.random() * flags.length)];
    else bg = defs[Math.floor(Math.random() * defs.length)];
    setGameBoardBackgroundUrl(bg);
    setGameStarted(true);
  };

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

  if (!languageSelected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900 relative">
        {showUpdatePopup && (
          <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4" aria-modal="true" role="dialog">
            <div className="bg-slate-800 p-6 rounded-lg shadow-xl max-w-md w-full text-white border border-purple-500 overflow-y-auto max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
              <p className="text-slate-300 mb-4 text-center">Tap anywhere to close</p>
              <div className="text-center">
                <h2 className="text-2xl font-bold text-yellow-400 mb-0">Update v2.5</h2>
                <p className="font-bold text-yellow-400 mb-4">18/08/2025</p>
              </div>
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-purple-300 mb-1">Polski:</h3>
                <ul className="list-disc list-inside text-slate-300 space-y-1 pl-2"><li>Drobne zmiany wizualne</li><li>Nowe kulki niestandardowe</li></ul>
              </div>
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-purple-300 mb-1">English:</h3>
                <ul className="list-disc list-inside text-slate-300 space-y-1 pl-2"><li>Minor visual changes</li><li>New custom balls</li></ul>
              </div>
              <hr className="border-slate-600 my-4" />
              <div className="text-center">
                <h2 className="text-2xl font-bold text-yellow-400 mb-0">Update v2.1</h2>
                <p className="font-bold text-yellow-400 mb-4">06/06/2025</p>
              </div>
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-purple-300 mb-1">Polski:</h3>
                <ul className="list-disc list-inside text-slate-300 space-y-1 pl-2"><li>2 dodatkowe utwory: Nie Pytaj i Elektro Rytm</li><li>Dodano dźwięk i animację Bomby Kolorowej</li></ul>
              </div>
            </div>
          </div>
        )}
        <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center text-yellow-400">{allTranslations.selectLanguageTitle.en} / {allTranslations.selectLanguageTitle.pl}</h1>
        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-6">
          <button onClick={() => handleLanguageSelect('en')} className="px-8 py-4 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg shadow-xl text-xl sm:text-2xl transition-all duration-150 hover:scale-105">{allTranslations.languageEnglish.en}</button>
          <button onClick={() => handleLanguageSelect('pl')} className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg shadow-xl text-xl sm:text-2xl transition-all duration-150 hover:scale-105">{allTranslations.languagePolish.pl}</button>
        </div>
        <div className="mt-10 mb-2">
          <iframe width="240" height="135" src="https://www.youtube.com/embed/da4lbjllLO0" title="YouTube" frameBorder="0" allowFullScreen className="rounded-lg shadow-xl"></iframe>
        </div>
         <footer className="absolute bottom-6 text-xs text-slate-500">{t('welcome_footer_built_with')}</footer>
      </div>
    );
  }

  if (showFullLeaderboardPage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900">
        <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center text-yellow-400">{t('full_leaderboard_page_title')}</h1>
        <div className="bg-slate-800 p-6 rounded-lg w-full max-w-md cursor-pointer border-2 animate-glowing-border" onClick={() => setShowFullLeaderboardPage(false)} role="button">
          {highScores.slice(0, 10).map((entry, index) => (
            <div key={index} className="text-center mb-4">
              <p className="text-lg"><span className="text-purple-300">{index + 1}. {entry.name}: </span><span className="text-yellow-400 font-semibold">{entry.score}</span></p>
              <p className="text-sm text-slate-500">{entry.date}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (showOptionsPage) {
    if (currentOptionsView === 'main') {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900">
          <h1 className="text-4xl sm:text-5xl font-bold mb-12 text-center text-yellow-400">{t('options_main_title')}</h1>
          <div className="space-y-5 w-full max-w-sm">
            <button onClick={() => setCurrentOptionsView('music')} className="w-full px-8 py-4 bg-green-500 hover:bg-green-600 rounded-xl shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('options_music_button_text')}</button>
            <button onClick={() => setCurrentOptionsView('graphics')} className="w-full px-8 py-4 bg-green-500 hover:bg-green-600 rounded-xl shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('options_graphics_button_text')}</button>
            <button onClick={() => setCurrentOptionsView('graphics_custom')} className="w-full px-8 py-4 bg-green-500 hover:bg-green-600 rounded-xl shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('graphics_options_custom_styles_button_text')}</button>
            <button onClick={() => setCurrentOptionsView('grid_size')} className="w-full px-8 py-4 bg-green-500 hover:bg-green-600 rounded-xl shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('options_grid_size_button_text')}</button>
          </div>
          <button onClick={() => { setShowOptionsPage(false); setCurrentOptionsView('main');}} className="mt-12 px-8 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg shadow-xl text-xl transition-all hover:scale-105">{t('options_back_button_text')}</button>
        </div>);
    } else if (currentOptionsView === 'music') {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900">
          <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center text-yellow-400">{t('music_options_page_title')}</h1>
          <div className="bg-slate-800 p-6 rounded-lg shadow-xl max-w-md w-full">
            <div className="space-y-3">
              {MUSIC_TRACKS.map(track => (<button key={track.path} onClick={() => setCurrentMusicPath(track.path)} className={`w-full px-6 py-3 font-semibold rounded-lg shadow-md transition-all ${currentMusicPath === track.path ? 'bg-purple-600 text-white' : 'bg-slate-600 text-slate-200'}`}>{t(track.nameKey as any)}</button>))}
            </div>
            <div className="mt-8 w-full">
              <label className="block text-lg text-slate-300 mb-2 text-center">{t('options_volume_label')}</label>
              <input type="range" min="0" max="1" step="0.01" value={musicVolume} onChange={handleVolumeChange} className="w-full accent-purple-500" />
            </div>
          </div>
          <button onClick={() => setCurrentOptionsView('main')} className="mt-8 px-8 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg shadow-xl text-xl transition-all hover:scale-105">{t('options_back_to_main_options_button_text')}</button>
        </div>);
    } else if (currentOptionsView === 'graphics' || currentOptionsView === 'graphics_custom') {
      const styles: BallStyle[] = currentOptionsView === 'graphics' ? ['default', 'heart', 'gemstone', 'square', 'custom_png'] : ['nintendo_png', 'polityk_png', 'flag_png', 'flag2_png'];
      return (
        <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900">
          <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center text-yellow-400">{t(currentOptionsView === 'graphics' ? 'graphics_options_page_title' : 'custom_styles_page_title')}</h1>
          <div className="bg-slate-800 p-6 rounded-lg shadow-xl max-w-md w-full space-y-4">
            {styles.map(style => (
              <div key={style} onClick={() => setBallStyle(style)} className={`p-4 rounded-lg cursor-pointer transition-all ${ballStyle === style ? 'bg-slate-700 ring-2 ring-purple-500' : 'bg-slate-600'}`}>
                <div className="flex flex-wrap justify-center gap-2">
                  {BALL_COLORS.map(c => <BallCell key={c} ball={{id:c, color:c}} rowIndex={0} isSelected={false} isDissolving={false} isFalling={false} onMouseDown={()=>{}} onMouseEnter={()=>{}} ballStyle={style} isPreview={true} />)}
                </div>
              </div>
            ))}
          </div>
          <button onClick={() => setCurrentOptionsView('main')} className="mt-8 px-8 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg shadow-xl text-xl transition-all hover:scale-105">{t('options_back_to_main_options_button_text')}</button>
        </div>);
    } else if (currentOptionsView === 'grid_size') {
      const sizes: GridSizeOption[] = ['smartphone', 'medium', 'large', 'xlarge'];
      return (
        <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900">
          <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center text-yellow-400">{t('grid_size_options_page_title')}</h1>
          <div className="bg-slate-800 p-6 rounded-lg shadow-xl max-lg w-full space-y-4">
            {sizes.map(size => (<button key={size} onClick={() => setCurrentGridSizeOption(size)} className={`w-full p-4 text-left font-semibold rounded-lg shadow-md transition-all ${currentGridSizeOption === size ? 'bg-purple-600' : 'bg-slate-600'}`}><span className="block text-lg">{t(`grid_size_option_${size}_label` as any)}</span><span className="block text-xs text-slate-300 font-normal">{t(`grid_size_option_${size}_desc` as any)}</span></button>))}
          </div>
          <button onClick={() => setCurrentOptionsView('main')} className="mt-8 px-8 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg shadow-xl text-xl transition-all hover:scale-105">{t('options_back_to_main_options_button_text')}</button>
        </div>);
    }
  }

  if (showInstructionsPage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900">
        <h1 className="text-4xl sm:text-5xl font-bold mb-8 text-center text-yellow-400">{t('instructions_page_title')}</h1>
        <div className="bg-slate-800 p-6 rounded-lg shadow-xl max-w-2xl w-full space-y-4 text-slate-300 overflow-y-auto max-h-[70vh]">
          <p className="text-lg">{t('welcome_instructions_p1')}</p>
          <p className="text-lg">{t('welcome_instructions_p2')}</p>
          <hr className="border-slate-700" />
          <p className="text-md">{t('welcome_time_bonus_info')}</p>
          <hr className="border-slate-700" />
          <p className="text-md">{t('welcome_scoring_info')}</p>
          <p className="text-md">{t('welcome_scoring_example')}</p>
          <hr className="border-slate-700" />
          <div><h3 className="text-xl font-semibold text-purple-300 mb-1">{t('welcome_powerup_color_bomb_title')}</h3><p className="text-md">{t('welcome_powerup_color_bomb_desc')}</p></div>
          <hr className="border-slate-700" />
          <div><h3 className="text-xl font-semibold text-purple-300 mb-1">{t('welcome_powerup_universal_bomb_title')}</h3><p className="text-md"><img src="/images/bomb.png" alt="bomb" className="inline-block w-6 h-6 mr-2" />{t('welcome_powerup_universal_bomb_desc')}</p></div>
        </div>
        <button onClick={() => setShowInstructionsPage(false)} className="mt-8 px-8 py-3 bg-blue-500 hover:bg-blue-600 rounded-lg shadow-xl text-xl transition-all hover:scale-105">{t('instructions_back_button_text')}</button>
      </div>
    );
  }

  if (isGameOver) {
    return (
      <div className="fixed inset-0 bg-slate-900 flex flex-col items-center justify-center z-50 bg-opacity-80 backdrop-blur-sm">
        {gameOverAnimationPhase === 'initial' && (<div className="text-center animate-fadeInScaleUp"><h1 className="text-5xl sm:text-7xl font-bold text-red-500 px-4">{t(timeLeft <= 0 ? 'gameover_times_up_message' : 'gameover_no_moves_message')}</h1></div>)}
        {gameOverAnimationPhase === 'score_tally' && (<div className="text-center animate-fadeIn"><p className="text-3xl sm:text-4xl mb-4 text-slate-300">{t('gameover_your_score_label')}</p><AnimatedScore finalScore={score} /></div>)}
        {gameOverAnimationPhase === 'final_screen' && (
           <div className="animate-fadeIn w-full max-w-md p-4 flex flex-col items-center">
            { showNameInput ? (
              <div className="w-full">
                <h2 className="text-3xl sm:text-4xl font-bold text-yellow-400 mb-3 text-center">{t('highscore_new_title')}</h2>
                <p className="text-2xl sm:text-3xl mb-6 text-center">{t('gameover_your_score_label')}: <span className="font-semibold">{score.toLocaleString()}</span></p>
                <form onSubmit={handleNameSubmit} className="w-full max-w-xs flex flex-col items-center mx-auto">
                  <input type="text" value={playerName} onChange={(e) => setPlayerName(e.target.value.slice(0,15))} className="w-full px-4 py-2 mb-4 border rounded-md bg-slate-700 text-white focus:ring-2 focus:ring-purple-500 outline-none" maxLength={15} required />
                  <button type="submit" disabled={isLoadingScores} className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg shadow-xl text-xl disabled:opacity-50">{isLoadingScores ? t('api_loading_scores') : t('highscore_submit_button_text')}</button>
                  {scoresError && <p className="mt-3 text-sm text-red-400 text-center">{t('api_error_submit_score')}</p>}
                </form>
              </div>
            ) : (
              <div className="text-center">
                 <h1 className="text-5xl sm:text-6xl font-bold text-red-500 mb-4">{t('gameover_title')}</h1>
                 <p className="text-2xl sm:text-3xl mb-8">{t('gameover_your_score_label')}: <span className="text-yellow-400 font-semibold">{score.toLocaleString()}</span></p>
                 <button onClick={handleResetGame} className="px-8 py-4 bg-green-500 hover:bg-green-600 text-white font-bold rounded-lg shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('gameover_back_to_welcome_button_text')}</button>
              </div>
            )}
           </div>
        )}
      </div>
    );
  }

  if (!gameStarted) { 
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-white p-6 bg-slate-900">
        <h1 className="text-5xl sm:text-7xl font-extrabold mb-6 text-center bg-clip-text text-transparent bg-gradient-to-r from-purple-500 via-pink-500 to-red-600 animate-hue-rotate">{t('welcome_title')}</h1>
        <p className="text-lg sm:text-xl text-slate-300 mb-6 text-center max-w-md">{t('welcome_subtitle')}</p>
        <div className="mb-8 p-4 bg-slate-800 rounded-lg w-full max-w-md border-2 animate-glowing-border">
          <h2 className="text-2xl font-semibold text-yellow-400 mb-4 text-center">{t('welcome_top_scores_title')}</h2>
          {highScores.slice(0, TOP_SCORES_TO_DISPLAY).map((entry, index) => (
            <div key={index} className="text-center mb-2">
              <p className="text-base"><span className="text-purple-300">{index + 1}. {entry.name}: </span><span className="text-yellow-400 font-semibold">{entry.score}</span></p>
            </div>
          ))}
        </div>
        <div className="flex flex-col space-y-4 w-full max-w-xs sm:max-w-sm">
            <button onClick={handleStartGame} className="w-full px-10 py-5 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl shadow-xl text-2xl sm:text-3xl transition-all hover:scale-105">{t('welcome_start_button_text')}</button>
            <button onClick={() => setShowInstructionsPage(true)} className="w-full px-8 py-4 bg-sky-500 hover:bg-sky-600 rounded-xl shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('welcome_instructions_button_text')}</button>
            <button onClick={() => setShowFullLeaderboardPage(true)} className="w-full px-8 py-4 bg-teal-500 hover:bg-teal-600 rounded-xl shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('welcome_full_leaderboard_button_text')}</button>
            <button onClick={() => { setShowOptionsPage(true); setCurrentOptionsView('main'); }} className="w-full px-8 py-4 bg-indigo-500 hover:bg-indigo-600 rounded-xl shadow-xl text-xl sm:text-2xl transition-all hover:scale-105">{t('welcome_options_button_text')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white p-4 relative overflow-hidden">
      <header className="mb-6 text-center"><h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-500 to-red-500">{t('game_header_title')}</h1></header>
      <div className="flex flex-col items-center">
        <div className="mb-2 flex items-center justify-around" style={{ width: `${(effectiveCellSize * BOARD_COLS + 16) * gameAreaScale}px` }}>
          <div className="text-xl sm:text-2xl font-semibold bg-slate-700 px-3 py-1 rounded-lg"><span>{t('game_score_display_label')}:</span><span className="text-yellow-400 ml-1">{score}</span></div>
          <div className="text-xl sm:text-2xl font-semibold bg-slate-700 px-3 py-1 rounded-lg"><span>{t('game_time_display_label')}:</span><span className={`ml-1 ${timeLeft <= 10 ? "text-red-500 animate-pulse" : "text-green-400"}`}>{formatTime(timeLeft)}</span></div>
        </div>
        <div className="h-7 mb-1 flex items-center justify-center" role="status">
          {currentPlayerRankDisplay && (<span className="text-center text-sm sm:text-base text-purple-300 font-semibold">{currentPlayerRankDisplay}</span>)}
        </div>
        <div style={{ transform: `scale(${gameAreaScale})`, transformOrigin: 'top center' }}>
          <GameBoard 
            gridRef={gridElementRef} 
            board={board} 
            selectedBalls={selectedBalls} 
            dissolvingBalls={dissolvingBalls} 
            animatingBalls={animatingBalls} 
            activeExplosions={activeExplosions} 
            activeSmallExplosions={activeSmallExplosions}
            onBallMouseDown={handleBallMouseDown} 
            onBallMouseEnter={handleBallMouseEnter} 
            backgroundImageUrl={gameBoardBackgroundUrl} 
            ballStyle={ballStyle} 
            effectiveCellSize={effectiveCellSize} 
            effectiveLineStrokeWidth={effectiveLineStrokeWidth} 
            effectiveHeartTextSizeClass={effectiveHeartTextSizeClass} 
            effectivePowerUpRingStyles={effectivePowerUpRingStyles} 
          />
        </div>
      </div>
      <button onClick={handleResetGame} className="mt-6 px-6 py-3 bg-pink-600 hover:bg-pink-700 rounded-lg shadow-md transition-colors text-base">{t('game_reset_button_text')}</button>
      <footer className="mt-4 text-xs sm:text-sm text-slate-400 text-center">{t('game_footer_instruction')}</footer>
    </div>
  );
};

export default App;
