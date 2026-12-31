import React, { useEffect, useRef } from 'react';
import { BALL_COLORS, BOARD_COLS, BOARD_ROWS } from '../constants';
import { BallColor } from '../types';
import {
  ComboShatterEvent,
  EXPLOSION_CANVAS_BLEED_PX,
  ExplosionBurstEvent,
  FlashEffect,
  Particle,
  ScorePopup,
  Shockwave,
  createBurstEffect,
  createComboShatterEffect,
} from '../lib/explosions';

interface ExplosionCanvasProps {
  burstEvents: ExplosionBurstEvent[];
  comboShatterEvents?: ComboShatterEvent[];
  effectiveCellSize: number;
  resetToken?: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number,
  points: number
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, size: number) {
  const s = size * 0.62;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.15, s * 0.2, -s * 1.25, -s * 0.85, 0, -s * 0.25);
  ctx.bezierCurveTo(s * 1.25, -s * 0.85, s * 1.15, s * 0.2, 0, s * 0.85);
  ctx.closePath();
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  t: number,
  fruitImages: Map<BallColor, HTMLImageElement>,
  skullImages: Map<BallColor, HTMLImageElement>
) {
  const fade = t < 0.2 ? 1 : Math.max(0, 1 - Math.pow((t - 0.2) / 0.8, 1.55));
  const scale = p.kind === 'bubble'
    ? 0.85 + Math.sin(t * Math.PI) * 0.35
    : 1 - t * 0.42;
  const r = Math.max(0.5, p.size * scale);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(p.x, p.y);

  const drawAngle = p.alignToVelocity
    ? Math.atan2(p.vy, p.vx)
    : p.angle;
  ctx.rotate(drawAngle);

  switch (p.kind) {
    case 'bubble': {
      // Soft translucent soap/glass bubble with crisp rim & highlight arc
      ctx.globalAlpha = fade * 0.68;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = fade * 0.92;
      ctx.strokeStyle = p.highlightColor || '#FFFFFF';
      ctx.lineWidth = Math.max(1, r * 0.16);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = fade * 0.78;
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.32, Math.max(0.8, r * 0.24), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crystal': {
      // Sharp faceted triangular shard
      ctx.beginPath();
      ctx.moveTo(r * 1.4, 0);
      ctx.lineTo(-r * 0.55, -r * 0.68);
      ctx.lineTo(-r * 0.9, r * 0.15);
      ctx.lineTo(-r * 0.2, r * 0.65);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();

      // Inner bright facet sheen
      ctx.strokeStyle = p.strokeColor || '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.globalAlpha = fade * 0.85;
      ctx.stroke();

      if (p.isBrightCore) {
        drawStar(ctx, r * 0.95, r * 0.2, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = fade * 0.9;
        ctx.fill();
      }
      break;
    }

    case 'heart': {
      drawHeart(ctx, r * 1.15);
      ctx.fillStyle = p.color;
      ctx.fill();
      if (p.strokeColor) {
        ctx.strokeStyle = p.strokeColor;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = fade * 0.65;
      ctx.beginPath();
      ctx.arc(-r * 0.28, -r * 0.22, Math.max(0.7, r * 0.18), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'square': {
      const side = r * 1.55;
      drawRoundedRect(ctx, -side / 2, -side / 2, side, side, side * 0.22);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = p.highlightColor || 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.globalAlpha = fade * 0.7;
      ctx.stroke();
      break;
    }

    case 'pixel': {
      // Crisp hard-edged retro pixel blocks (matching custom pixel skull art)
      const side = Math.max(3, Math.round(r * 1.45));
      ctx.fillStyle = p.color;
      ctx.fillRect(-side / 2, -side / 2, side, side);
      ctx.strokeStyle = p.strokeColor || '#09090B';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-side / 2, -side / 2, side, side);
      break;
    }

    case 'arcade_star': {
      // Bright 5-point coin star
      drawStar(ctx, r * 1.25, r * 0.52, 5);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.9;
      ctx.globalAlpha = fade * 0.85;
      ctx.stroke();
      break;
    }

    case 'neon_spark': {
      // Glowing electric streak aligned along velocity
      const len = r * 2.5;
      const thick = Math.max(1.8, r * 0.42);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = fade * 0.42;
      drawRoundedRect(ctx, -len * 0.75, -thick * 1.35, len * 1.5, thick * 2.7, thick * 1.35);
      ctx.fill();

      ctx.globalAlpha = fade;
      ctx.fillStyle = p.highlightColor || '#FFFFFF';
      drawRoundedRect(ctx, -len * 0.5, -thick * 0.55, len, thick * 1.1, thick * 0.55);
      ctx.fill();
      break;
    }

    case 'ribbon': {
      // Fluttering confetti ribbon that twists smoothly as it falls
      const flutter = Math.cos(p.wobblePhase + t * p.wobbleSpeed);
      const w = r * 1.85;
      const h = Math.max(1.8, r * 0.72 * Math.abs(flutter) + 1.1);
      ctx.fillStyle = p.color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-w / 2, -h / 2, w, h * 0.35);
      break;
    }

    case 'droplet': {
      // Sleek liquid/glass teardrop oriented with velocity
      ctx.beginPath();
      ctx.moveTo(r * 1.45, 0);
      ctx.quadraticCurveTo(r * 0.15, -r * 0.9, -r * 0.95, 0);
      ctx.quadraticCurveTo(r * 0.15, r * 0.9, r * 1.45, 0);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = fade * 0.75;
      ctx.beginPath();
      ctx.arc(r * 0.25, -r * 0.18, Math.max(0.7, r * 0.2), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ember': {
      // Fiery elongated flame shard for Universal Bomb
      ctx.beginPath();
      ctx.moveTo(r * 1.5, 0);
      ctx.quadraticCurveTo(0, -r * 0.85, -r * 1.05, 0);
      ctx.quadraticCurveTo(0, r * 0.85, r * 1.5, 0);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      if (p.isBrightCore) {
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = fade * 0.88;
        ctx.beginPath();
        ctx.arc(r * 0.2, 0, Math.max(1, r * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'spark_dot': {
      const len = r * 2.1;
      const thick = Math.max(1.5, r * 0.36);
      ctx.fillStyle = p.color;
      drawRoundedRect(ctx, -len * 0.5, -thick * 0.5, len, thick, thick * 0.5);
      ctx.fill();
      break;
    }

    case 'wolf_pack': {
      if (p.variant === 'bone') {
        // Cartoon mini bone
        const len = r * 1.15;
        const thick = r * 0.44;
        const knob = r * 0.38;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.strokeColor || '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-len * 0.72, -thick * 0.5, len * 1.44, thick, thick * 0.45);
        ctx.fill();
        ctx.stroke();
        for (const [kx, ky] of [
          [-len * 0.75, -thick * 0.45],
          [-len * 0.75, thick * 0.45],
          [len * 0.75, -thick * 0.45],
          [len * 0.75, thick * 0.45],
        ]) {
          ctx.beginPath();
          ctx.arc(kx, ky, knob, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (p.variant === 'paw') {
        // Crisp wolf paw print (central pad + 4 toe pads)
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.highlightColor || 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.25, r * 0.62, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (const [tx, ty, tr] of [
          [-r * 0.64, -r * 0.28, r * 0.24],
          [-r * 0.24, -r * 0.62, r * 0.25],
          [r * 0.24, -r * 0.62, r * 0.25],
          [r * 0.64, -r * 0.28, r * 0.24],
        ]) {
          ctx.beginPath();
          ctx.arc(tx, ty, tr, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Fluffy tapered fur tuft
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.15);
        ctx.quadraticCurveTo(r * 0.68, -r * 0.25, r * 0.34, r * 0.72);
        ctx.quadraticCurveTo(0, r * 0.32, -r * 0.28, r * 0.92);
        ctx.quadraticCurveTo(-r * 0.78, r * 0.1, 0, -r * 1.15);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.highlightColor || 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 0.8;
        ctx.globalAlpha = fade * 0.65;
        ctx.stroke();
      }
      break;
    }

    case 'cosmos_ring': {
      if (p.variant === 'ring') {
        // Tilted glowing planetary ring with tiny planet core
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.6, r * 0.28);
        ctx.globalAlpha = fade * 0.92;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.48, r * 0.52, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(0.8, r * 0.12);
        ctx.globalAlpha = fade * 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.12, r * 0.36, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = p.highlightColor || '#FFFFFF';
        ctx.globalAlpha = fade * 0.95;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1.5, r * 0.28), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp twinkling 4-point celestial star
        drawStar(ctx, r * 1.38, r * 0.34, 4);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = fade * 0.92;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1.0, r * 0.26), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'fruit_splash': {
      if (p.variant === 'mini_fruit') {
        const img = p.ballColor ? fruitImages.get(p.ballColor) : undefined;
        const popScale = t < 0.14 ? 0.7 + (t / 0.14) * 0.45 : Math.max(0.45, 1.15 - (t - 0.14) * 0.65);
        const drawSize = Math.max(6, p.size * 2.25 * popScale);
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        } else {
          // Graceful fallback before sprite image finishes decoding
          const fallbackR = drawSize * 0.42;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, fallbackR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4ADE80';
          ctx.beginPath();
          ctx.ellipse(fallbackR * 0.25, -fallbackR * 0.85, fallbackR * 0.34, fallbackR * 0.18, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.beginPath();
          ctx.arc(-fallbackR * 0.28, -fallbackR * 0.28, fallbackR * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.variant === 'leaf') {
        // Fluttering fresh green leaf with central vein
        const flutter = 0.65 + 0.35 * Math.abs(Math.cos(p.wobblePhase + t * p.wobbleSpeed));
        ctx.scale(1, flutter);
        ctx.beginPath();
        ctx.moveTo(-r * 1.2, 0);
        ctx.quadraticCurveTo(0, -r * 0.95, r * 1.25, 0);
        ctx.quadraticCurveTo(0, r * 0.95, -r * 1.2, 0);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = p.strokeColor || '#14532D';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.95, 0);
        ctx.lineTo(r * 0.95, 0);
        ctx.strokeStyle = '#DCFCE7';
        ctx.lineWidth = 0.85;
        ctx.globalAlpha = fade * 0.72;
        ctx.stroke();
      } else {
        // Glossy fruit juice splash droplet oriented with velocity
        ctx.beginPath();
        ctx.moveTo(r * 1.48, 0);
        ctx.quadraticCurveTo(r * 0.12, -r * 0.88, -r * 0.95, 0);
        ctx.quadraticCurveTo(r * 0.12, r * 0.88, r * 1.48, 0);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = fade * 0.78;
        ctx.beginPath();
        ctx.arc(r * 0.25, -r * 0.2, Math.max(0.8, r * 0.22), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'skull_smoke': {
      if (p.variant === 'mini_skull') {
        const img = p.ballColor ? skullImages.get(p.ballColor) : undefined;
        const popScale = t < 0.14 ? 0.7 + (t / 0.14) * 0.45 : Math.max(0.45, 1.15 - (t - 0.14) * 0.65);
        const drawSize = Math.max(6, p.size * 2.28 * popScale);
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        } else {
          // Graceful fallback before sprite image finishes decoding
          const fallbackR = drawSize * 0.4;
          ctx.fillStyle = p.color;
          ctx.strokeStyle = p.strokeColor || '#334155';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, -fallbackR * 0.1, fallbackR * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(-fallbackR * 0.3, -fallbackR * 0.12, fallbackR * 0.2, 0, Math.PI * 2);
          ctx.arc(fallbackR * 0.3, -fallbackR * 0.12, fallbackR * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.variant === 'smoke') {
        // Billowing soft toxic green smoke puff that expands as it rises & fades
        const smokeRadius = r * (0.95 + t * 0.75);
        ctx.globalAlpha = fade * 0.62;
        const grad = ctx.createRadialGradient(0, 0, smokeRadius * 0.12, 0, 0, smokeRadius);
        grad.addColorStop(0, p.highlightColor || '#BBF7D0');
        grad.addColorStop(0.45, p.color);
        grad.addColorStop(1, 'rgba(21, 128, 61, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, smokeRadius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Tumbling cracked bone shard / mini bone
        const len = r * 1.1;
        const thick = r * 0.42;
        const knob = r * 0.36;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.strokeColor || '#334155';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-len * 0.7, -thick * 0.5, len * 1.4, thick, thick * 0.4);
        ctx.fill();
        ctx.stroke();
        for (const [kx, ky] of [
          [-len * 0.72, -thick * 0.42],
          [-len * 0.72, thick * 0.42],
          [len * 0.72, -thick * 0.42],
          [len * 0.72, thick * 0.42],
        ]) {
          ctx.beginPath();
          ctx.arc(kx, ky, knob, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      break;
    }
  }

  ctx.restore();
}

function drawShockwave(ctx: CanvasRenderingContext2D, sw: Shockwave, t: number) {
  const eased = 1 - Math.pow(1 - t, 2.4);
  const radius = sw.startRadius + (sw.endRadius - sw.startRadius) * eased;
  const alpha = Math.max(0, 1 - Math.pow(t, 1.35));
  const lineWidth = Math.max(1.2, sw.lineWidth * (1 - t * 0.72));

  ctx.save();
  if (sw.secondaryColor) {
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = sw.secondaryColor;
    ctx.lineWidth = lineWidth * 2.1;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = alpha * 0.95;
  ctx.strokeStyle = sw.color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFlash(
  ctx: CanvasRenderingContext2D,
  flash: FlashEffect,
  t: number,
  boardX: number,
  boardY: number,
  boardW: number,
  boardH: number
) {
  const alpha = flash.alpha * Math.max(0, Math.pow(1 - t, 1.8));
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createRadialGradient(
    flash.x,
    flash.y,
    0,
    flash.x,
    flash.y,
    flash.radius
  );
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.32, flash.color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;

  if (flash.isFullBoard) {
    ctx.fillRect(boardX, boardY, boardW, boardH);
  } else {
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawScorePopup(ctx: CanvasRenderingContext2D, pop: ScorePopup, t: number) {
  const isMajor = pop.tier === 'large' || pop.tier === 'bomb';
  const baseSize =
    pop.tier === 'bomb'
      ? 36
      : pop.tier === 'large'
        ? 31
        : pop.tier === 'medium'
          ? 23
          : 18;

  // Snappy elastic pop-in scale then gentle settle
  let scale: number;
  if (t < 0.22) {
    const p = t / 0.22;
    scale = 0.45 + (1.28 - 0.45) * (1 - Math.pow(1 - p, 3));
  } else if (t < 0.38) {
    const p = (t - 0.22) / 0.16;
    scale = 1.28 - 0.24 * p;
  } else {
    scale = 1.04 - (t - 0.38) * 0.14;
  }

  const risePx = isMajor ? 58 : 42;
  const y = pop.y - risePx * (1 - Math.pow(1 - t, 1.8));
  const alpha = t < 0.62 ? 1 : Math.max(0, 1 - (t - 0.62) / 0.38);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(pop.x, y);
  ctx.scale(scale, scale);
  ctx.font = `900 ${baseSize}px 'Outfit', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  if (isMajor) {
    ctx.strokeStyle = pop.glowColor;
    ctx.lineWidth = 8;
    ctx.globalAlpha = alpha * 0.42;
    ctx.strokeText(pop.text, 0, 0);
  }

  ctx.globalAlpha = alpha;
  ctx.strokeStyle = pop.strokeColor;
  ctx.lineWidth = isMajor ? 5.5 : 4;
  ctx.strokeText(pop.text, 0, 0);

  ctx.fillStyle = pop.color;
  ctx.fillText(pop.text, 0, 0);
  ctx.restore();
}

const ExplosionCanvas: React.FC<ExplosionCanvasProps> = ({
  burstEvents,
  comboShatterEvents = [],
  effectiveCellSize,
  resetToken = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const flashesRef = useRef<FlashEffect[]>([]);
  const popupsRef = useRef<ScorePopup[]>([]);
  const seenEventIdsRef = useRef<Set<string>>(new Set());
  const seenShatterIdsRef = useRef<Set<string>>(new Set());
  const fruitImagesRef = useRef<Map<BallColor, HTMLImageElement>>(new Map());
  const skullImagesRef = useRef<Map<BallColor, HTMLImageElement>>(new Map());
  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  // Preload fruit and skull sprites once so mini-sprite particles render crisply from the first burst
  useEffect(() => {
    if (typeof Image === 'undefined') return;
    const preloadFolder = (cache: Map<BallColor, HTMLImageElement>, folder: 'fruit' | 'skull') => {
      for (const color of BALL_COLORS) {
        if (cache.has(color)) continue;
        const img = new Image();
        img.decoding = 'async';
        img.src = `/images/ball_styles/${folder}/${color}.png`;
        cache.set(color, img);
      }
    };
    preloadFolder(fruitImagesRef.current, 'fruit');
    preloadFolder(skullImagesRef.current, 'skull');
  }, []);

  const boardWidth = BOARD_COLS * effectiveCellSize;
  const boardHeight = BOARD_ROWS * effectiveCellSize;
  const canvasWidth = boardWidth + EXPLOSION_CANVAS_BLEED_PX * 2;
  const canvasHeight = boardHeight + EXPLOSION_CANVAS_BLEED_PX * 2;

  const dimsRef = useRef({ boardWidth, boardHeight, canvasWidth, canvasHeight });
  dimsRef.current = { boardWidth, boardHeight, canvasWidth, canvasHeight };

  // Keep canvas resolution synced to logical dimensions & capped DPR (max 2 for smooth mobile perf)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }, [canvasWidth, canvasHeight]);

  const stopLoop = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastFrameTimeRef.current = 0;
  };

  const renderFrame = (now: number) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      stopLoop();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      stopLoop();
      return;
    }

    const {
      boardWidth: curBoardW,
      boardHeight: curBoardH,
      canvasWidth: curCanvasW,
      canvasHeight: curCanvasH,
    } = dimsRef.current;

    if (lastFrameTimeRef.current === 0) {
      lastFrameTimeRef.current = now;
    }
    const dt = Math.min(Math.max((now - lastFrameTimeRef.current) / 1000, 0), 0.05);
    lastFrameTimeRef.current = now;

    ctx.clearRect(0, 0, curCanvasW, curCanvasH);

    // Flashes first (under shockwaves & sharp shards)
    const nextFlashes: FlashEffect[] = [];
    for (const flash of flashesRef.current) {
      flash.life += dt;
      if (flash.life < flash.maxLife) {
        drawFlash(
          ctx,
          flash,
          flash.life / flash.maxLife,
          EXPLOSION_CANVAS_BLEED_PX,
          EXPLOSION_CANVAS_BLEED_PX,
          curBoardW,
          curBoardH
        );
        nextFlashes.push(flash);
      }
    }
    flashesRef.current = nextFlashes;

    // Shockwaves
    const nextShockwaves: Shockwave[] = [];
    for (const sw of shockwavesRef.current) {
      sw.life += dt;
      if (sw.life < sw.maxLife) {
        drawShockwave(ctx, sw, sw.life / sw.maxLife);
        nextShockwaves.push(sw);
      }
    }
    shockwavesRef.current = nextShockwaves;

    // Particles with velocity, drag, gravity, rotation & fade
    const nextParticles: Particle[] = [];
    for (const p of particlesRef.current) {
      p.life += dt;
      if (p.life < p.maxLife) {
        const dragFactor = Math.exp(-p.drag * dt);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.angularVelocity * dt;
        drawParticle(ctx, p, p.life / p.maxLife, fruitImagesRef.current, skullImagesRef.current);
        nextParticles.push(p);
      }
    }
    particlesRef.current = nextParticles;

    // Animated score popups on top
    const nextPopups: ScorePopup[] = [];
    for (const pop of popupsRef.current) {
      pop.life += dt;
      if (pop.life < pop.maxLife) {
        drawScorePopup(ctx, pop, pop.life / pop.maxLife);
        nextPopups.push(pop);
      }
    }
    popupsRef.current = nextPopups;

    const hasActiveEffects =
      particlesRef.current.length > 0 ||
      shockwavesRef.current.length > 0 ||
      flashesRef.current.length > 0 ||
      popupsRef.current.length > 0;

    if (hasActiveEffects) {
      rafIdRef.current = requestAnimationFrame(renderFrame);
    } else {
      ctx.clearRect(0, 0, curCanvasW, curCanvasH);
      stopLoop();
    }
  };

  // Clear everything cleanly on game reset/restart
  useEffect(() => {
    stopLoop();
    particlesRef.current = [];
    shockwavesRef.current = [];
    flashesRef.current = [];
    popupsRef.current = [];
    seenEventIdsRef.current.clear();
    seenShatterIdsRef.current.clear();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dimsRef.current.canvasWidth, dimsRef.current.canvasHeight);
    }
  }, [resetToken]);

  // Spawn newly arrived burst events
  useEffect(() => {
    let addedAny = false;
    for (const evt of burstEvents) {
      if (seenEventIdsRef.current.has(evt.id)) continue;
      seenEventIdsRef.current.add(evt.id);

      const generated = createBurstEffect(evt, effectiveCellSize, EXPLOSION_CANVAS_BLEED_PX);
      particlesRef.current.push(...generated.particles);
      shockwavesRef.current.push(...generated.shockwaves);
      flashesRef.current.push(...generated.flashes);
      if (generated.scorePopup) {
        popupsRef.current.push(generated.scorePopup);
      }
      addedAny = true;
    }

    // Keep the seen-ID set bounded
    if (seenEventIdsRef.current.size > 60) {
      const liveIds = new Set(burstEvents.map((e) => e.id));
      for (const id of seenEventIdsRef.current) {
        if (!liveIds.has(id)) {
          seenEventIdsRef.current.delete(id);
        }
      }
    }

    if (addedAny && rafIdRef.current === null) {
      lastFrameTimeRef.current = 0;
      rafIdRef.current = requestAnimationFrame(renderFrame);
    }
  }, [burstEvents, effectiveCellSize]);

  // Spawn combo shatter bursts reusing the exact same canvas particle loop
  useEffect(() => {
    let addedAny = false;
    for (const evt of comboShatterEvents) {
      if (seenShatterIdsRef.current.has(evt.id)) continue;
      seenShatterIdsRef.current.add(evt.id);

      const generated = createComboShatterEffect(evt, effectiveCellSize, EXPLOSION_CANVAS_BLEED_PX);
      particlesRef.current.push(...generated.particles);
      shockwavesRef.current.push(...generated.shockwaves);
      addedAny = true;
    }

    if (seenShatterIdsRef.current.size > 30) {
      const liveIds = new Set(comboShatterEvents.map((e) => e.id));
      for (const id of seenShatterIdsRef.current) {
        if (!liveIds.has(id)) {
          seenShatterIdsRef.current.delete(id);
        }
      }
    }

    if (addedAny && rafIdRef.current === null) {
      lastFrameTimeRef.current = 0;
      rafIdRef.current = requestAnimationFrame(renderFrame);
    }
  }, [comboShatterEvents, effectiveCellSize]);

  // Cleanup animation frame on unmount
  useEffect(() => {
    return () => {
      stopLoop();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute z-30"
      style={{
        left: `${8 - EXPLOSION_CANVAS_BLEED_PX}px`,
        top: `${8 - EXPLOSION_CANVAS_BLEED_PX}px`,
        width: `${canvasWidth}px`,
        height: `${canvasHeight}px`,
      }}
    />
  );
};

export default ExplosionCanvas;
