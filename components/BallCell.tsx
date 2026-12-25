
import React, { useEffect, useState } from 'react';
import { Ball, BallStyle, BallColor } from '../types';
import { TAILWIND_BG_COLORS, TAILWIND_TEXT_COLORS, BALL_COLORS, SMARTPHONE_CELL_SIZE_PX, FALL_ANIMATION_DURATION_MS } from '../constants';

interface BallCellProps {
  ball: Ball | null;
  rowIndex: number;
  isSelected: boolean;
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
  
  const currentCellSize = isPreview ? 40 : effectiveCellSize;
  const cellSizeStyle = { width: `${currentCellSize}px`, height: `${currentCellSize}px` };
  
  const currentHeartTextSize = isPreview ? 'text-2xl' : effectiveHeartTextSizeClass;

  const ballDisplaySizeClass = isPreview 
    ? 'w-full h-full' 
    : (ballStyle === 'polityk_png' ? 'w-[85%] h-[85%]' : 'w-[75%] h-[75%]');

  const [initialFallRenderComplete, setInitialFallRenderComplete] = useState(false);

  useEffect(() => {
    if (isFalling) {
      requestAnimationFrame(() => {
        setInitialFallRenderComplete(true);
      });
    } else {
      setInitialFallRenderComplete(false); 
    }
  }, [isFalling]);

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
      className={`ball-cell ${isPreview ? 'p-0' : ''} flex items-center justify-center ${!isPreview ? 'border border-slate-600' : ''} transition-all duration-150 ease-in-out`}
      style={cellSizeStyle}
      onMouseDown={(e) => onMouseDown(e)}
      onMouseEnter={(e) => onMouseEnter(e)}
      onTouchStart={(e) => onMouseDown(e)} 
    >
      {ball && (
        <div
          className={`
            relative
            ${ballDisplaySizeClass} flex items-center justify-center
            ${!isPreview ? 'shadow-md' : ''}
            ${isDissolving
              ? 'opacity-0 scale-75 transition-opacity transition-transform duration-300 ease-in-out'
              : `opacity-100 ${isSelected && !isPreview ? 'scale-110' : 'scale-100'} transition-transform duration-100 ease-in-out`
            }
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
              ${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-full
              ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
            `}>
            </div>
          ) : ballStyle === 'heart' ? (
            <span
              className={`
                ${TAILWIND_TEXT_COLORS[ball.color]}
                ${currentHeartTextSize} 
                font-bold
                ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse inline-block' : ''}
              `}
              aria-label={`${ball.color} heart`}
            >
              ❤
            </span>
          ) : ballStyle === 'gemstone' ? (
            <div className={`
              ${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-full relative shadow-inner
              ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
            `}>
              <div
                className="absolute top-[10%] left-[10%] w-[35%] h-[35%] rounded-full opacity-80"
                style={{
                  background: 'radial-gradient(circle, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0) 60%)'
                }}
                aria-hidden="true"
              />
            </div>
          ) : ballStyle === 'square' ? (
            <div className={`
              ${TAILWIND_BG_COLORS[ball.color]} w-full h-full rounded-md
              ${ball.powerUpType === 'colorBomb' && !isDissolving ? 'animate-colorBombPulse' : ''}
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
          ) : null}
        </div>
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
