import React, { useId } from 'react';
import { BoardState, SelectedBallEntity, Ball, Position, BallStyle, ExplosionEffect } from '../types';
import BallCell from './BallCell';
import CrestRail from './CrestRail';
import ExplosionCanvas from './ExplosionCanvas';
import { BOARD_ROWS, BOARD_COLS, TAILWIND_STROKE_COLORS, MIN_MATCH_LENGTH, EXPLOSION_ANIMATION_DURATION_MS, SMALL_EXPLOSION_ANIMATION_DURATION_MS } from '../constants';
import { BackgroundTheme, getBackgroundFrameStyle } from '../lib/backgrounds';
import { getLeaderboardChromePalette } from '../lib/leaderboard';
import { ComboShatterEvent, ExplosionBurstEvent } from '../lib/explosions';
import { ComboState, getComboDisplayText, getComboThemeColors, isComboOverlayVisible } from '../lib/combo';

interface GameBoardProps {
  board: BoardState;
  selectedBalls: SelectedBallEntity[];
  hintPositions?: Position[];
  dissolvingBalls: Position[];
  animatingBalls: Map<string, { fromRow: number }>;
  activeExplosions: ExplosionEffect[];
  activeSmallExplosions: ExplosionEffect[];
  burstEvents?: ExplosionBurstEvent[];
  comboShatterEvents?: ComboShatterEvent[];
  comboState?: ComboState;
  burstResetToken?: number;
  boardShake?: { tier: 'none' | 'large' | 'bomb'; nonce: number };
  onBallMouseDown: (e: React.MouseEvent | React.TouchEvent, row: number, col: number, ball: Ball) => void;
  onBallMouseEnter: (e: React.MouseEvent, row: number, col: number, ball: Ball | null) => void;
  onBoardInteract?: () => void;
  gridRef: React.Ref<HTMLDivElement>;
  backgroundImageUrl: string | null;
  backgroundTheme?: BackgroundTheme | null;
  ballStyle: BallStyle;
  effectiveCellSize: number;
  effectiveLineStrokeWidth: string;
  effectiveHeartTextSizeClass: string;
  effectivePowerUpRingStyles: { inset: string; border: string };
}

const GameBoard: React.FC<GameBoardProps> = ({
  board,
  selectedBalls,
  hintPositions = [],
  dissolvingBalls,
  animatingBalls,
  activeExplosions,
  activeSmallExplosions,
  burstEvents = [],
  comboShatterEvents = [],
  comboState,
  burstResetToken = 0,
  boardShake = { tier: 'none', nonce: 0 },
  onBallMouseDown,
  onBallMouseEnter,
  onBoardInteract,
  gridRef,
  backgroundImageUrl,
  backgroundTheme = null,
  ballStyle,
  effectiveCellSize,
  effectiveLineStrokeWidth,
  effectiveHeartTextSizeClass,
  effectivePowerUpRingStyles
}) => {
  const uid = useId().replace(/:/g, '');
  const svgWidth = BOARD_COLS * effectiveCellSize;
  const svgHeight = BOARD_ROWS * effectiveCellSize;
  const frameStyle = getBackgroundFrameStyle(backgroundTheme);
  const chrome = getLeaderboardChromePalette(backgroundTheme);
  const numericStrokeWidth = Number(effectiveLineStrokeWidth) || 8;

  const linePoints = selectedBalls
    .map(ball => `${ball.col * effectiveCellSize + effectiveCellSize / 2},${ball.row * effectiveCellSize + effectiveCellSize / 2}`)
    .join(' ');

  const currentLineColor = selectedBalls.length > 0 ? TAILWIND_STROKE_COLORS[selectedBalls[0].color] : 'stroke-transparent';

  const shakeClass =
    boardShake.tier === 'bomb'
      ? (boardShake.nonce % 2 === 0 ? 'animate-boardShakeBombA' : 'animate-boardShakeBombB')
      : boardShake.tier === 'large'
        ? (boardShake.nonce % 2 === 0 ? 'animate-boardShakeLargeA' : 'animate-boardShakeLargeB')
        : '';

  const showComboOverlay = comboState ? isComboOverlayVisible(comboState) : false;
  const comboColors = getComboThemeColors(comboState?.multiplier ?? 1);
  const comboBumpClass =
    comboState && comboState.bumpNonce > 0
      ? (comboState.bumpNonce % 2 === 0 ? 'animate-comboTextBumpA' : 'animate-comboTextBumpB')
      : '';
  const comboFontSizePx = Math.round(svgWidth * 0.165);

  return (
    <div
      data-board-shake={boardShake.tier}
      className={`relative p-2 rounded-[22px] backdrop-blur-md transition-all duration-500 ${shakeClass}`}
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none',
        background: chrome.panelBg,
        border: `1px solid ${chrome.logo.rimColor}`,
        boxShadow: chrome.panelShadow,
      }}
    >
      {/* Top & bottom ornamental CrestRails matching LeaderboardTable & menu frames */}
      <div className="pointer-events-none absolute -top-2 inset-x-8 sm:inset-x-12 z-20">
        <CrestRail
          uid={uid}
          position="top"
          accentStart={chrome.logo.accentStart}
          accentMid={chrome.logo.accentMid}
          accentEnd={chrome.logo.accentEnd}
          strokeDark={chrome.logo.strokeDark}
        />
      </div>
      <div className="pointer-events-none absolute -bottom-2 inset-x-10 sm:inset-x-14 z-20">
        <CrestRail
          uid={uid}
          position="bottom"
          accentStart={chrome.logo.accentStart}
          accentMid={chrome.logo.accentMid}
          accentEnd={chrome.logo.accentEnd}
          strokeDark={chrome.logo.strokeDark}
        />
      </div>

      <div
        ref={gridRef}
        onMouseDownCapture={onBoardInteract}
        onTouchStartCapture={onBoardInteract}
        className="relative grid gap-0 rounded-[14px] overflow-hidden"
        style={{
          gridTemplateRows: `repeat(${BOARD_ROWS}, ${effectiveCellSize}px)`,
          gridTemplateColumns: `repeat(${BOARD_COLS}, ${effectiveCellSize}px)`,
          backgroundImage: backgroundImageUrl ? `url(${backgroundImageUrl})` : frameStyle.fallbackGradient,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          boxShadow: 'inset 0 0 0 1px rgba(255, 253, 246, 0.12), inset 0 2px 14px rgba(0, 0, 0, 0.48)',
          overflow: 'hidden',
        }}
      >
        {/* Subtle scrim so all 6 ball colors (including black and white) stay legible on every illustration */}
        <div
          className="absolute inset-0 pointer-events-none transition-colors duration-500"
          style={{ backgroundColor: frameStyle.boardTint }}
          aria-hidden="true"
        />
        {board.map((rowState, rowIndex) =>
          rowState.map((cell, colIndex) => {
            const isCellDissolving = dissolvingBalls.some(dBall => dBall.row === rowIndex && dBall.col === colIndex);
            
            const animationData = cell ? animatingBalls.get(cell.id) : undefined;
            const isCellFalling = !!animationData;
            const fallSourceRowForCell = animationData?.fromRow;

            const isCellHinted = hintPositions.some(hPos => hPos.row === rowIndex && hPos.col === colIndex);

            return (
              <BallCell
                key={`${rowIndex}-${colIndex}-${cell?.id || 'empty'}`}
                ball={cell}
                rowIndex={rowIndex}
                isSelected={selectedBalls.some(b => b.row === rowIndex && b.col === colIndex)}
                isHinted={isCellHinted}
                isDissolving={isCellDissolving}
                isFalling={isCellFalling}
                fallSourceRow={fallSourceRowForCell}
                onMouseDown={(e) => {
                  if (cell) {
                    onBallMouseDown(e, rowIndex, colIndex, cell);
                  }
                }}
                onMouseEnter={(e) => {
                  onBallMouseEnter(e, rowIndex, colIndex, cell);
                }}
                ballStyle={ballStyle}
                effectiveCellSize={effectiveCellSize}
                effectiveHeartTextSizeClass={effectiveHeartTextSizeClass}
                effectivePowerUpRingStyles={effectivePowerUpRingStyles}
                isPreview={false}
              />
            );
          })
        )}
      </div>
      {selectedBalls.length >= MIN_MATCH_LENGTH && (
        <svg
          className="absolute top-2 left-2 pointer-events-none z-10"
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        >
          <polyline
            points={linePoints}
            className={`${currentLineColor} transition-all duration-50 ease-linear`}
            fill="none"
            strokeWidth={numericStrokeWidth + 6}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.3"
          />
          <polyline
            points={linePoints}
            className={`${currentLineColor} transition-all duration-50 ease-linear`}
            fill="none"
            strokeWidth={effectiveLineStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {activeExplosions.map(explosion => (
        <div
          key={explosion.id}
          className="explosion-visual"
          style={{
            left: `${explosion.col * effectiveCellSize + effectiveCellSize / 2 - effectiveCellSize / 2}px`,
            top: `${explosion.row * effectiveCellSize + effectiveCellSize / 2 - effectiveCellSize / 2}px`,
            width: `${effectiveCellSize}px`,
            height: `${effectiveCellSize}px`,
            '--explosion-duration': `${EXPLOSION_ANIMATION_DURATION_MS}ms`
          } as React.CSSProperties}
        />
      ))}
       {activeSmallExplosions.map(explosion => (
        <div
          key={`small-${explosion.id}`}
          className="small-explosion-visual"
          style={{
            left: `${explosion.col * effectiveCellSize}px`,
            top: `${explosion.row * effectiveCellSize}px`,
            width: `${effectiveCellSize}px`,
            height: `${effectiveCellSize}px`,
            '--small-explosion-duration': `${SMALL_EXPLOSION_ANIMATION_DURATION_MS}ms`
          } as React.CSSProperties}
        />
      ))}
      {showComboOverlay && comboState && (
        <div
          data-testid="combo-overlay"
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-2 left-2 z-20 flex items-center justify-center overflow-hidden rounded-[14px]"
          style={{ width: `${svgWidth}px`, height: `${svgHeight}px` }}
        >
          <div
            className="flex items-center justify-center whitespace-nowrap"
            style={{ transform: 'rotate(-18deg)', width: '124%' }}
          >
            <span
              key={`combo-bump-${comboState.bumpNonce}`}
              className={`inline-block font-black uppercase tracking-[0.06em] leading-none ${
                comboBumpClass || 'animate-comboTextPulse'
              }`}
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: `${comboFontSizePx}px`,
                color: comboColors.text,
                WebkitTextStroke: `2.5px ${comboColors.stroke}`,
                textShadow: `0 0 22px ${comboColors.glow}, 0 2px 10px rgba(0, 0, 0, 0.55)`,
                willChange: 'transform, opacity',
              }}
            >
              {getComboDisplayText(comboState)}
            </span>
          </div>
        </div>
      )}
      <ExplosionCanvas
        burstEvents={burstEvents}
        comboShatterEvents={comboShatterEvents}
        effectiveCellSize={effectiveCellSize}
        resetToken={burstResetToken}
      />
    </div>
  );
};

export default GameBoard;
