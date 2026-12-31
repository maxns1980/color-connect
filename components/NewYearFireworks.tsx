import React, { useEffect, useRef, useState } from 'react';
import { isNewYearFireworksDate, msUntilNextLocalMidnight } from '../lib/newYearFireworks';

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: { x: number; y: number }[];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  twinklePhase: number;
  trail: { x: number; y: number }[];
}

interface BurstFlash {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

const FIREWORK_PALETTES: readonly (readonly string[])[] = [
  ['#FEF08A', '#FACC15', '#F59E0B', '#FFFFFF'], // Warm gold & champagne
  ['#FDA4AF', '#F43F5E', '#FEF08A', '#FFFFFF'], // Ruby & gold
  ['#7DD3FC', '#38BDF8', '#E0F2FE', '#FDE047'], // Sapphire & spark gold
  ['#86EFAC', '#22C55E', '#FEF08A', '#FFFFFF'], // Emerald & pearl
  ['#D8B4FE', '#A855F7', '#FDE047', '#FFFFFF'], // Royal violet & gold
  ['#FDBA74', '#FB923C', '#FEF3C7', '#FFFFFF'], // Amber sunburst
];

const MAX_ROCKETS = 3;
const MAX_SPARKS = 420;

/**
 * Full-viewport background New Year's fireworks canvas.
 * Active ONLY from December 31, 2026 through January 5, 2027 inclusive
 * (player's local time) and automatically turns off at local midnight on January 6, 2027.
 * Non-interactive (`pointer-events-none`) so it never blocks clicking.
 */
const NewYearFireworks: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isActiveDate, setIsActiveDate] = useState<boolean>(() => isNewYearFireworksDate());

  // Automatically toggle active status at local midnight (Dec 30->31 or Jan 1->2).
  useEffect(() => {
    let timerId: number | null = null;
    const scheduleCheck = () => {
      const now = new Date();
      setIsActiveDate(isNewYearFireworksDate(now));
      timerId = window.setTimeout(scheduleCheck, msUntilNextLocalMidnight(now));
    };
    timerId = window.setTimeout(scheduleCheck, msUntilNextLocalMidnight(new Date()));
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    if (!isActiveDate) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId: number | null = null;
    let lastTs = 0;
    let nextLaunchIn = 0.25;
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let flashes: BurstFlash[] = [];

    const resize = () => {
      width = Math.max(320, window.innerWidth);
      height = Math.max(240, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const launchRocket = () => {
      if (rockets.length >= MAX_ROCKETS) return;
      const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const startX = width * (0.1 + Math.random() * 0.8);
      const targetY = height * (0.12 + Math.random() * 0.38);
      const speedY = 460 + Math.random() * 210;
      const driftX = (Math.random() - 0.5) * 90;
      rockets.push({
        x: startX,
        y: height + 12,
        vx: driftX,
        vy: -speedY,
        targetY,
        color: palette[0],
        trail: [],
      });
    };

    const explodeRocket = (rocket: Rocket) => {
      const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const kindRoll = Math.random();
      const isRing = kindRoll < 0.25;
      const isWillow = kindRoll >= 0.25 && kindRoll < 0.5;
      const count = isRing ? 34 : isWillow ? 40 : 48;
      const baseSpeed = isWillow ? 150 : 195 + Math.random() * 85;

      flashes.push({
        x: rocket.x,
        y: rocket.y,
        radius: 90 + Math.random() * 45,
        color: palette[0],
        life: 0,
        maxLife: 0.34,
      });

      const availableSlots = Math.max(0, MAX_SPARKS - sparks.length);
      const spawnCount = Math.min(count, availableSlots);

      for (let i = 0; i < spawnCount; i++) {
        const angle = isRing
          ? (Math.PI * 2 * i) / spawnCount + (Math.random() - 0.5) * 0.08
          : (Math.PI * 2 * i) / spawnCount + (Math.random() - 0.5) * 0.28;
        const speedFactor = isRing
          ? 0.92 + Math.random() * 0.12
          : isWillow
            ? 0.45 + Math.random() * 0.65
            : 0.38 + Math.random() * 0.78;
        const speed = baseSpeed * speedFactor;

        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: isWillow ? 115 : 88,
          drag: isWillow ? 1.45 : 1.75,
          size: 1.6 + Math.random() * 2.1,
          color: palette[i % palette.length],
          life: 0,
          maxLife: (isWillow ? 1.35 : 0.95) + Math.random() * 0.55,
          twinklePhase: Math.random() * Math.PI * 2,
          trail: [],
        });
      }

      // Subtle inner gold core ring for classic chrysanthemum depth
      if (!isRing && sparks.length + 14 <= MAX_SPARKS) {
        const innerColor = palette[palette.length - 1];
        for (let i = 0; i < 14; i++) {
          const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.2;
          const speed = baseSpeed * (0.28 + Math.random() * 0.2);
          sparks.push({
            x: rocket.x,
            y: rocket.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            gravity: 75,
            drag: 2.1,
            size: 1.4 + Math.random() * 1.3,
            color: innerColor,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.3,
            twinklePhase: Math.random() * Math.PI * 2,
            trail: [],
          });
        }
      }
    };

    const tick = (ts: number) => {
      if (document.hidden) {
        lastTs = ts;
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (lastTs === 0) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.clearRect(0, 0, width, height);

      // Launch cadence with occasional twin bursts for festive feel
      nextLaunchIn -= dt;
      if (nextLaunchIn <= 0) {
        launchRocket();
        if (Math.random() < 0.32) {
          launchRocket();
        }
        nextLaunchIn = 0.85 + Math.random() * 1.05;
      }

      // Ambient burst glow flashes
      const nextFlashes: BurstFlash[] = [];
      for (const f of flashes) {
        f.life += dt;
        if (f.life >= f.maxLife) continue;
        const p = f.life / f.maxLife;
        const alpha = (1 - p) * (1 - p) * 0.34;
        ctx.save();
        ctx.globalAlpha = alpha;
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * (0.65 + p * 0.5));
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.35, f.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * (0.65 + p * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        nextFlashes.push(f);
      }
      flashes = nextFlashes;

      // Ascending rockets
      const nextRockets: Rocket[] = [];
      for (const r of rockets) {
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 120 * dt;

        // Draw golden ascent trail
        if (r.trail.length > 1) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < r.trail.length; i++) {
            const frac = i / r.trail.length;
            ctx.globalAlpha = frac * 0.65;
            ctx.strokeStyle = i > r.trail.length - 3 ? '#FFFFFF' : r.color;
            ctx.lineWidth = Math.max(0.8, frac * 2.4);
            ctx.beginPath();
            ctx.moveTo(r.trail[i - 1].x, r.trail[i - 1].y);
            ctx.lineTo(r.trail[i].x, r.trail[i].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Bright rocket head
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -40) {
          explodeRocket(r);
        } else {
          nextRockets.push(r);
        }
      }
      rockets = nextRockets;

      // Exploding spark particles with delicate curved trails & twinkle
      const nextSparks: Spark[] = [];
      for (const s of sparks) {
        s.life += dt;
        if (s.life >= s.maxLife) continue;
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 5) s.trail.shift();

        const dragFactor = Math.exp(-s.drag * dt);
        s.vx *= dragFactor;
        s.vy = s.vy * dragFactor + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const p = s.life / s.maxLife;
        const fade = p < 0.25 ? 1 : Math.max(0, 1 - Math.pow((p - 0.25) / 0.75, 1.4));
        const twinkle = p > 0.55 ? 0.55 + 0.45 * Math.sin(ts * 0.025 + s.twinklePhase) : 1;
        const alpha = fade * twinkle * 0.88;

        // Soft curved streak
        if (s.trail.length > 1 && alpha > 0.03) {
          ctx.save();
          ctx.strokeStyle = s.color;
          ctx.lineCap = 'round';
          ctx.globalAlpha = alpha * 0.45;
          ctx.lineWidth = Math.max(0.7, s.size * 0.75);
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let i = 1; i < s.trail.length; i++) {
            ctx.lineTo(s.trail[i].x, s.trail[i].y);
          }
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
          ctx.restore();
        }

        // Glowing spark head
        if (alpha > 0.03) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, Math.max(0.8, s.size * (1 - p * 0.35)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        nextSparks.push(s);
      }
      sparks = nextSparks;

      rafId = requestAnimationFrame(tick);
    };

    // Kick off immediately with a welcoming opening volley
    launchRocket();
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isActiveDate]);

  if (!isActiveDate) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="new-year-fireworks"
      className="pointer-events-none select-none fixed inset-0 z-[2] w-full h-full"
    />
  );
};

export default NewYearFireworks;
