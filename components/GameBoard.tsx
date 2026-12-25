
import React from 'react';
import { BoardState, SelectedBallEntity, Ball, Position, BallStyle, ExplosionEffect } from '../types';
import BallCell from './BallCell';
import { BOARD_ROWS, BOARD_COLS, TAILWIND_STROKE_COLORS, MIN_MATCH_LENGTH, EXPLOSION_ANIMATION_DURATION_MS, SMALL_EXPLOSION_ANIMATION_DURATION_MS } from '../constants';

interface GameBoardProps {
  board: BoardState;
  selectedBalls: SelectedBallEntity[];
  dissolvingBalls: Position[];
  animatingBalls: Map<string, { fromRow: number }>;
  activeExplosions: ExplosionEffect[];
  activeSmallExplosions: ExplosionEffect[];
  onBallMouseDown: (e: React.MouseEvent | React.TouchEvent, row: number, col: number, ball: Ball) => void;
  onBallMouseEnter: (e: React.MouseEvent, row: number, col: number, ball: Ball | null) => void;
  gridRef: React.Ref<HTMLDivElement>;
  backgroundImageUrl: string | null;
  ballStyle: BallStyle;
  effectiveCellSize: number;
  effectiveLineStrokeWidth: string;
  effectiveHeartTextSizeClass: string;
  effectivePowerUpRingStyles: { inset: string; border: string };
}

const GameBoard: React.FC<GameBoardProps> = ({
  board,
  selectedBalls,
  dissolvingBalls,
  animatingBalls,
  activeExplosions,
  activeSmallExplosions,
  onBallMouseDown,
  onBallMouseEnter,
  gridRef,
  backgroundImageUrl,
  ballStyle,
  effectiveCellSize,
  effectiveLineStrokeWidth,
  effectiveHeartTextSizeClass,
  effectivePowerUpRingStyles
}) => {
  const svgWidth = BOARD_COLS * effectiveCellSize;
  const svgHeight = BOARD_ROWS * effectiveCellSize;

  const linePoints = selectedBalls
    .map(ball => `${ball.col * effectiveCellSize + effectiveCellSize / 2},${ball.row * effectiveCellSize + effectiveCellSize / 2}`)
    .join(' ');

  const currentLineColor = selectedBalls.length > 0 ? TAILWIND_STROKE_COLORS[selectedBalls[0].color] : 'stroke-transparent';

  return (
    <div
      className="relative p-2 rounded-lg shadow-2xl"
      style={{ userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none' }}
    >
      <div
        ref={gridRef}
        className="grid gap-0"
        style={{
          gridTemplateRows: `repeat(${BOARD_ROWS}, ${effectiveCellSize}px)`,
          gridTemplateColumns: `repeat(${BOARD_COLS}, ${effectiveCellSize}px)`,
          backgroundImage: backgroundImageUrl ? `url(${backgroundImageUrl})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          overflow: 'hidden',
        }}
      >
        {board.map((rowState, rowIndex) =>
          rowState.map((cell, colIndex) => {
            const isCellDissolving = dissolvingBalls.some(dBall => dBall.row === rowIndex && dBall.col === colIndex);
            
            const animationData = cell ? animatingBalls.get(cell.id) : undefined;
            const isCellFalling = !!animationData;
            const fallSourceRowForCell = animationData?.fromRow;

            return (
              <BallCell
                key={`${rowIndex}-${colIndex}-${cell?.id || 'empty'}`}
                ball={cell}
                rowIndex={rowIndex}
                isSelected={selectedBalls.some(b => b.row === rowIndex && b.col === colIndex)}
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
          className="absolute top-2 left-2 pointer-events-none"
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        >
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
    </div>
  );
};

export default GameBoard;
