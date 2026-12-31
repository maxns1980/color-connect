
import React, { useEffect, useId, useState } from 'react';
import { Ball, BallStyle } from '../types';
import { TAILWIND_BG_COLORS, BALL_COLORS, SMARTPHONE_CELL_SIZE_PX, FALL_ANIMATION_DURATION_MS } from '../constants';
import { getGemstonePalette } from '../lib/gemstones';
import { getHeartPalette } from '../lib/hearts';

interface BallCellProps {
  ball: Ball | null;
  rowIndex: number;
  isSelected: boolean;
  isHinted?: boolean;
  isDissolving: boolean;
  isFalling: boolean;
  fallSourceRow?: number;
  onMouseDown: (e: React.MouseEvent | React.TouchEvent) => void;
  onMouseEnter: (e: React.MouseEvent) => void;
  ballStyle: BallStyle;
  isPreview?: boolean;
  effectiveCellSize?: number;
  effectiveHeartTextSizeClass?: string;
  effectivePowerUpRingStyles?: { inset: string; border: string };
}

const BallCellComponent: React.FC<BallCellProps> = ({
  ball,
  rowIndex,
  isSelected,
  isHinted = false,
  isDissolving,
  isFalling,
  fallSourceRow,
  onMouseDown,
  onMouseEnter,
  ballStyle,
  isPreview = false,
  effectiveCellSize = SMARTPHONE_CELL_SIZE_PX,
  effectiveHeartTextSizeClass = 'text-4xl',
  effectivePowerUpRingStyles = { inset: 'inset-[-5px]', border: 'border-[3px]' }
}) => {
  const uid = useId().replace(/:/g, '');
  const currentCellSize = isPreview ? 40 : effectiveCellSize;
  const cellSizeStyle = { width: `${currentCellSize}px`, height: `${currentCellSize}px` };

  const ballDisplaySizeClass = isPreview
    ? 'w-full h-full'
    : ballStyle === 'polityk_png'
      ? 'w-[85%] h-[85%]'
      : ballStyle === 'wolf_png' || ballStyle === 'planet_png' || ballStyle === 'fruit_png' || ballStyle === 'skull_png'
        ? 'w-[84%] h-[84%]'
        : 'w-[75%] h-[75%]';

  const [initialFallRenderComplete, setInitialFallRenderComplete] = useState(false);

  useEffect(() => {
    if (isFalling) {
      setInitialFallRenderComplete(false);
      const rafId = requestAnimationFrame(() => {
        setInitialFallRenderComplete(true);
      });
      return () => cancelAnimationFrame(rafId);
    } else {
      setInitialFallRenderComplete(false); 
    }
  }, [isFalling, fallSourceRow, rowIndex]);

  let fallTransformStyle = {};
  if (ball && isFalling && fallSourceRow !== undefined && !isPreview) {
    const initialYOffset = (fallSourceRow - rowIndex) * currentCellSize;
    
    fallTransformStyle = {
      transform: initialFallRenderComplete ? 'translateY(0px)' : `translateY(${initialYOffset}px)`,
      transition: initialFallRenderComplete ? `transform ${FALL_ANIMATION_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1)` : 'none',
      zIndex: 10, 
    };
  }

  return (
    <div
      className={`ball-cell relative z-[1] ${isPreview ? 'p-0' : ''} flex items-center justify-center ${!isPreview ? 'border border-white/[0.06]' : ''} transition-all duration-150 ease-in-out`}
      style={{
        ...cellSizeStyle,
        ...(isSelected && !isPreview
          ? { background: 'radial-gradient(circle, rgba(253, 230, 138, 0.16) 0%, transparent 72%)' }
          : {}),
      }}
      onMouseDown={(e) => onMouseDown(e)}
      onMouseEnter={(e) => onMouseEnter(e)}
      onTouchStart={(e) => onMouseDown(e)} 
    >
      {ball && (
        <>
          {isHinted && !isPreview && !isSelected && !isDissolving && !isFalling && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[8%] rounded-full animate-idleHintGlow"
              style={{
                background: 'radial-gradient(circle, rgba(254, 240, 138, 0.52) 0%, rgba(255, 255, 255, 0.22) 48%, transparent 74%)',
              }}
            />
          )}
        <div
          data-hinted={isHinted && !isPreview && !isSelected && !isDissolving && !isFalling ? 'true' : undefined}
          className={`
            relative
            ${ballDisplaySizeClass} flex items-center justify-center
            ${!isPreview ? 'drop-shadow-[0_3px_6px_rgba(0,0,0,0.55)]' : ''}
            ${isDissolving
              ? 'opacity-0 scale-75 transition-opacity transition-transform duration-300 ease-in-out'
              : `opacity-100 ${isSelected && !isPreview ? 'scale-110' : 'scale-100'} transition-transform duration-100 ease-in-out`
            }
            ${isHinted && !isPreview && !isSelected && !isDissolving && !isFalling ? 'animate-idleHintPulse' : ''}
          `}
          style={fallTransformStyle} 
        >
          {ball.powerUpType === 'universalBomb' ? (
            <img
              src="/images/bomb.png" 
              alt="Bomb Ball"
              className={`
                w-full h-full object-contain
                ${!isDissolving ? 'animate-colorBombPulse' : ''} 
              `}
              draggable="false"
              onError={(e) => { 
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                    const fallbackDiv = document.createElement('div');
                    fallbackDiv.className = `${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-full flex items-center justify-center text-xs text-white`;
                    fallbackDiv.innerText = "BMB!";
                    parent.appendChild(fallbackDiv);
                }
              }}
            />
          ) : ballStyle === 'default' ? (
            <div className={`
              ${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-full relative overflow-hidden
              ${ball.color === 'black' ? 'ring-1 ring-white/30' : ball.color === 'white' ? 'ring-1 ring-slate-900/25' : 'ring-1 ring-white/15'}
              ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse ring-2 ring-amber-300' : ''}
            `}>
              <div
                className="absolute top-[12%] left-[16%] w-[30%] h-[22%] rounded-full bg-white/30 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          ) : ballStyle === 'heart' ? (() => {
            const heart = getHeartPalette(ball.color);
            const isColorBomb = ball.powerUpType === 'colorBomb' && !isDissolving;
            const gradId = `${uid}-heart-${ball.color}`;
            const heartPath =
              'M 32 55 C 30 53 7 38 7 23 C 7 14 14 9 22 9 C 27 9 30.5 11.8 32 15.5 C 33.5 11.8 37 9 42 9 C 50 9 57 14 57 23 C 57 38 34 53 32 55 Z';
            return (
              <svg
                viewBox="0 0 64 64"
                role="img"
                aria-label={`${ball.color} heart`}
                data-testid={`heart-${ball.color}`}
                className={`w-full h-full overflow-visible ${
                  isColorBomb ? 'animate-colorBombPulse drop-shadow-[0_0_8px_rgba(252,211,77,0.95)]' : ''
                }`}
              >
                <defs>
                  <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
                    <stop offset="0%" stopColor={heart.highlight} />
                    <stop offset="52%" stopColor={heart.base} />
                    <stop offset="100%" stopColor={heart.shadow} />
                  </radialGradient>
                </defs>
                {/* Sculpted body with radial shading */}
                <path
                  d={heartPath}
                  fill={`url(#${gradId})`}
                  stroke={isColorBomb ? '#FDE047' : heart.stroke}
                  strokeWidth={isColorBomb ? '2.6' : '2'}
                  strokeLinejoin="round"
                />
                {/* Soft inner top-edge sheen */}
                <path
                  d="M 11.5 22.5 C 11.5 16 16.5 12 22 12 C 26 12 29 14.2 31 17.6"
                  fill="none"
                  stroke={heart.gleam}
                  strokeOpacity="0.45"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                {/* Glossy specular highlight on left lobe */}
                <ellipse
                  cx="19"
                  cy="18.5"
                  rx="5.5"
                  ry="3"
                  transform="rotate(-28 19 18.5)"
                  fill={heart.gleam}
                  fillOpacity="0.62"
                />
                <circle
                  cx="14.5"
                  cy="24.5"
                  r="1.7"
                  fill={heart.gleam}
                  fillOpacity="0.48"
                />
              </svg>
            );
          })() : ballStyle === 'gemstone' ? (() => {
            const gem = getGemstonePalette(ball.color);
            const isColorBomb = ball.powerUpType === 'colorBomb' && !isDissolving;
            return (
              <svg
                viewBox="0 0 64 64"
                role="img"
                aria-label={`${ball.color} gemstone`}
                data-testid={`gemstone-${ball.color}`}
                className={`w-full h-full overflow-visible ${
                  isColorBomb ? 'animate-colorBombPulse drop-shadow-[0_0_8px_rgba(252,211,77,0.95)]' : ''
                }`}
              >
                {/* Crown facets */}
                <polygon points="17,10 21,24 5,24" fill={gem.crownLeft} />
                <polygon points="17,10 47,10 43,24 21,24" fill={gem.table} />
                <polygon points="47,10 59,24 43,24" fill={gem.crownRight} />
                {/* Pavilion facets */}
                <polygon points="5,24 21,24 32,57" fill={gem.pavilionLeft} />
                <polygon points="21,24 43,24 32,57" fill={gem.pavilionCenter} />
                <polygon points="43,24 59,24 32,57" fill={gem.pavilionRight} />
                {/* Internal facet catchlights */}
                <polyline
                  points="5,24 59,24"
                  fill="none"
                  stroke={gem.sparkle}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <polyline
                  points="17,10 21,24 32,57 43,24 47,10"
                  fill="none"
                  stroke={gem.sparkle}
                  strokeOpacity="0.32"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
                {/* Crisp specular table gleam */}
                <polygon
                  points="19.5,12.5 29,12.5 23.5,20"
                  fill={gem.sparkle}
                  fillOpacity="0.55"
                />
                {/* Outer faceted silhouette */}
                <polygon
                  points="17,10 47,10 59,24 32,57 5,24"
                  fill="none"
                  stroke={isColorBomb ? '#FDE047' : gem.stroke}
                  strokeWidth={isColorBomb ? '2.6' : '2'}
                  strokeLinejoin="round"
                />
              </svg>
            );
          })() : ballStyle === 'square' ? (
            <div className={`
              ${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-md
              ${ball.color === 'black' ? 'ring-1 ring-white/30' : ball.color === 'white' ? 'ring-1 ring-slate-900/25' : 'ring-1 ring-white/15'}
              ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse ring-2 ring-amber-300' : ''}
            `}>
            </div>
          ) : ballStyle === 'custom_png' ? (
            <img
              src={`/images/ball_styles/custom/${ball.color}.png`}
              alt={`${ball.color} custom image`}
              className={`
                w-full h-full object-contain
                ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
              `}
              draggable="false"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                    const fallbackDiv = document.createElement('div');
                    fallbackDiv.className = `${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-sm flex items-center justify-center text-xs text-white`;
                    fallbackDiv.innerText = "PNG?";
                    parent.appendChild(fallbackDiv);
                }
              }}
            />
           ) : ballStyle === 'nintendo_png' ? (
            <img
              src={`/images/ball_styles/nintendo/nintendo${BALL_COLORS.indexOf(ball.color) + 1}.png`}
              alt={`${ball.color} nintendo image`}
              className={`
                w-full h-full object-contain
                ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
              `}
              draggable="false"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                    const fallbackDiv = document.createElement('div');
                    fallbackDiv.className = `${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-sm flex items-center justify-center text-xs text-white`;
                    fallbackDiv.innerText = "NIN?"; 
                    parent.appendChild(fallbackDiv);
                }
              }}
            />
          ) : ballStyle === 'polityk_png' ? (
            <img
              src={`/images/ball_styles/polityk/polityk${BALL_COLORS.indexOf(ball.color) + 1}.png`}
              alt={`${ball.color} polityk image`}
              className={`
                w-full h-full object-contain
                ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
              `}
              draggable="false"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                    const fallbackDiv = document.createElement('div');
                    fallbackDiv.className = `${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-sm flex items-center justify-center text-xs text-white`;
                    fallbackDiv.innerText = "POL?"; 
                    parent.appendChild(fallbackDiv);
                }
              }}
            />
          ) : ballStyle === 'flag_png' ? ( 
            <img
              src={`/images/ball_styles/flag/flaga${BALL_COLORS.indexOf(ball.color) + 1}.png`}
              alt={`${ball.color} flag image`}
              className={`
                w-full h-full object-contain
                ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
              `}
              draggable="false"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                    const fallbackDiv = document.createElement('div');
                    fallbackDiv.className = `${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-sm flex items-center justify-center text-xs text-white`;
                    fallbackDiv.innerText = "FLG?"; 
                    parent.appendChild(fallbackDiv);
                }
              }}
            />
          ) : ballStyle === 'flag2_png' ? ( 
            <img
              src={`/images/ball_styles/flag2/flaga${BALL_COLORS.indexOf(ball.color) + 7}.png`} 
              alt={`${ball.color} flag 2 image`}
              className={`
                w-full h-full object-contain
                ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
              `}
              draggable="false"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                    const fallbackDiv = document.createElement('div');
                    fallbackDiv.className = `${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-sm flex items-center justify-center text-xs text-white`;
                    fallbackDiv.innerText = "FLG2?"; 
                    parent.appendChild(fallbackDiv);
                }
              }}
            />
          ) : ballStyle === 'wolf_png' || ballStyle === 'planet_png' || ballStyle === 'fruit_png' || ballStyle === 'skull_png' ? (
            (() => {
              const folder =
                ballStyle === 'wolf_png'
                  ? 'wolf'
                  : ballStyle === 'planet_png'
                    ? 'planet'
                    : ballStyle === 'fruit_png'
                      ? 'fruit'
                      : 'skull';
              return (
                <img
                  src={`/images/ball_styles/${folder}/${ball.color}.png`}
                  alt={`${ball.color} ${folder}`}
                  className={`
                    w-full h-full object-contain
                    ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse drop-shadow-[0_0_8px_rgba(252,211,77,0.95)]' : ''}
                  `}
                  draggable="false"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent) {
                      const fallbackDiv = document.createElement('div');
                      fallbackDiv.className = `${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-full flex items-center justify-center text-xs text-white`;
                      fallbackDiv.innerText = folder.slice(0, 3).toUpperCase();
                      parent.appendChild(fallbackDiv);
                    }
                  }}
                />
              );
            })()
          ) : null}
        </div>
        </>
      )}
    </div>
  );
};

const areBallCellPropsEqual = (prevProps: BallCellProps, nextProps: BallCellProps): boolean => {
  if (prevProps.ball && nextProps.ball) {
    if (
      prevProps.ball.id !== nextProps.ball.id ||
      prevProps.ball.color !== nextProps.ball.color ||
      prevProps.ball.powerUpType !== nextProps.ball.powerUpType
    ) {
      return false;
    }
  } else if (prevProps.ball !== nextProps.ball) {
    return false;
  }

  if (
    prevProps.isSelected !== nextProps.isSelected ||
    prevProps.isHinted !== nextProps.isHinted ||
    prevProps.isDissolving !== nextProps.isDissolving ||
    prevProps.isFalling !== nextProps.isFalling ||
    prevProps.fallSourceRow !== nextProps.fallSourceRow ||
    prevProps.ballStyle !== nextProps.ballStyle ||
    prevProps.isPreview !== nextProps.isPreview
  ) {
    return false;
  }

  if (
    prevProps.effectiveCellSize !== nextProps.effectiveCellSize ||
    prevProps.effectiveHeartTextSizeClass !== nextProps.effectiveHeartTextSizeClass ||
    (prevProps.effectivePowerUpRingStyles && nextProps.effectivePowerUpRingStyles && 
        (prevProps.effectivePowerUpRingStyles.inset !== nextProps.effectivePowerUpRingStyles.inset ||
         prevProps.effectivePowerUpRingStyles.border !== nextProps.effectivePowerUpRingStyles.border)) ||
    (!prevProps.effectivePowerUpRingStyles && nextProps.effectivePowerUpRingStyles) ||
    (prevProps.effectivePowerUpRingStyles && !nextProps.effectivePowerUpRingStyles)
  ) {
    return false;
  }
  
  if (prevProps.onMouseDown !== nextProps.onMouseDown ||
      prevProps.onMouseEnter !== nextProps.onMouseEnter) {
    return false;
  }

  return true;
};

const BallCell = React.memo(BallCellComponent, areBallCellPropsEqual);

export default BallCell;
