import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { ambientAudio } from '../utils/fireworkAudio';

export interface NightSkyCanvasHandle {
  launchAt: (x: number, y: number, isGrand?: boolean) => void;
  launchRandom: (isGrand?: boolean) => void;
  launchSalvo: (count?: number) => void;
}

interface NightSkyCanvasProps {
  celebrating: boolean;
  fireworkSoundEnabled: boolean;
  soundVolume: number; // 0-100
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftPhase: number;
  driftSpeed: number;
  alpha: number;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  isGrand: boolean;
  style: BurstStyle;
  trail: Array<{ x: number; y: number }>;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  gravity: number;
  drag: number;
  twinkle: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

type BurstStyle = 'chrysanthemum' | 'willow' | 'ring' | 'peony';

// Warm luxury winter palette harmonizing with the champagne-gold Christmas tree
const PALETTE = [
  '#fae2a7', // champagne gold
  '#f4c36d', // warm amber
  '#fff6e0', // soft ivory
  '#f2baa6', // rose gold
  '#dce7fb', // winter sky silver
  '#ffd88e', // honey starlight
];

const STYLES: BurstStyle[] = ['chrysanthemum', 'willow', 'ring', 'peony'];

export const NightSkyCanvas = forwardRef<NightSkyCanvasHandle, NightSkyCanvasProps>(
  function NightSkyCanvas({ celebrating, fireworkSoundEnabled, soundVolume }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const soundEnabledRef = useRef(fireworkSoundEnabled);
    const soundVolumeRef = useRef(soundVolume);
    const celebratingRef = useRef(celebrating);

    useEffect(() => {
      soundEnabledRef.current = fireworkSoundEnabled;
    }, [fireworkSoundEnabled]);

    useEffect(() => {
      soundVolumeRef.current = soundVolume;
    }, [soundVolume]);

    useEffect(() => {
      celebratingRef.current = celebrating;
    }, [celebrating]);

    const rocketsRef = useRef<Rocket[]>([]);
    const particlesRef = useRef<Particle[]>([]);
    const flashesRef = useRef<Flash[]>([]);
    const sizeRef = useRef({ w: 1440, h: 900 });

    const createRocket = (targetX: number, targetY: number, isGrand = false) => {
      const { w, h } = sizeRef.current;
      const startX = targetX + (Math.random() - 0.5) * Math.min(180, w * 0.14);
      const startY = h + 12;
      const distanceY = startY - targetY;
      const flightFrames = 38 + Math.random() * 14;
      const gravity = 0.085;
      const vy = -(distanceY / flightFrames + 0.5 * gravity * flightFrames);
      const vx = (targetX - startX) / flightFrames;
      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      const style = STYLES[Math.floor(Math.random() * STYLES.length)];

      rocketsRef.current.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY,
        color,
        isGrand,
        style,
        trail: [],
      });
    };

    const launchSalvo = (count = 5) => {
      const { w, h } = sizeRef.current;
      for (let i = 0; i < count; i++) {
        window.setTimeout(() => {
          const marginX = w * 0.12;
          const x = marginX + Math.random() * (w - marginX * 2);
          const y = h * (0.14 + Math.random() * 0.34);
          createRocket(x, y, i === Math.floor(count / 2));
        }, i * 240);
      }
    };

    useImperativeHandle(ref, () => ({
      launchAt: (x: number, y: number, isGrand = false) => {
        const { h } = sizeRef.current;
        const clampedY = Math.max(h * 0.08, Math.min(h * 0.62, y));
        createRocket(x, clampedY, isGrand);
      },
      launchRandom: (isGrand = false) => {
        const { w, h } = sizeRef.current;
        const x = w * (0.12 + Math.random() * 0.76);
        const y = h * (0.12 + Math.random() * 0.36);
        createRocket(x, y, isGrand);
      },
      launchSalvo,
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      let width = window.innerWidth;
      let height = window.innerHeight;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);

      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeRef.current = { w: width, h: height };
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      // Build soft layered snowflakes
      const flakeCount = prefersReducedMotion ? 24 : Math.min(95, Math.floor((width * height) / 14500));
      const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.9 + Math.random() * 2.1,
        speedY: (prefersReducedMotion ? 0.18 : 0.35) + Math.random() * (prefersReducedMotion ? 0.25 : 0.95),
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.016,
        alpha: 0.22 + Math.random() * 0.48,
      }));

      const explode = (rocket: Rocket) => {
        const count = rocket.isGrand ? 115 : 72;
        const baseSpeed = rocket.isGrand ? 5.6 : 4.2;
        const secondaryColor = PALETTE[(PALETTE.indexOf(rocket.color) + 2) % PALETTE.length];

        flashesRef.current.push({
          x: rocket.x,
          y: rocket.y,
          radius: rocket.isGrand ? 180 : 120,
          alpha: rocket.isGrand ? 0.34 : 0.22,
          color: rocket.color,
        });

        if (soundEnabledRef.current) {
          ambientAudio.playFireworkBurst((soundVolumeRef.current / 100) * 0.45, rocket.isGrand);
        }

        if (rocket.style === 'ring') {
          const ringCount = rocket.isGrand ? 64 : 44;
          for (let i = 0; i < ringCount; i++) {
            const angle = (Math.PI * 2 * i) / ringCount;
            const speed = baseSpeed * (0.94 + Math.random() * 0.08);
            particlesRef.current.push({
              x: rocket.x,
              y: rocket.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              color: rocket.color,
              alpha: 1,
              decay: 0.012 + Math.random() * 0.006,
              size: 2.1,
              gravity: 0.04,
              drag: 0.972,
              twinkle: true,
              trail: [],
            });
          }
          // Inner delicate star core
          for (let i = 0; i < 24; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = baseSpeed * 0.45 * (0.4 + Math.random() * 0.6);
            particlesRef.current.push({
              x: rocket.x,
              y: rocket.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              color: secondaryColor,
              alpha: 1,
              decay: 0.016 + Math.random() * 0.008,
              size: 1.6,
              gravity: 0.05,
              drag: 0.96,
              twinkle: false,
              trail: [],
            });
          }
          return;
        }

        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed =
            rocket.style === 'peony'
              ? baseSpeed * (0.35 + Math.random() * 0.72)
              : baseSpeed * (0.55 + Math.random() * 0.62);

          const isWillow = rocket.style === 'willow';
          particlesRef.current.push({
            x: rocket.x,
            y: rocket.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 5 === 0 ? secondaryColor : rocket.color,
            alpha: 1,
            decay: isWillow ? 0.0072 + Math.random() * 0.004 : 0.0115 + Math.random() * 0.008,
            size: isWillow ? 1.8 : 1.7 + Math.random() * 1.1,
            gravity: isWillow ? 0.075 : 0.055,
            drag: isWillow ? 0.962 : 0.968,
            twinkle: Math.random() > 0.35,
            trail: [],
          });
        }
      };

      let animId = 0;
      let lastAutoFire = 0;

      const render = (time: number) => {
        ctx.clearRect(0, 0, width, height);

        // Automatic continuous fireworks celebration after midnight
        if (celebratingRef.current && time - lastAutoFire > (prefersReducedMotion ? 1600 : 720 + Math.random() * 780)) {
          lastAutoFire = time;
          const x = width * (0.1 + Math.random() * 0.8);
          const y = height * (0.12 + Math.random() * 0.34);
          createRocket(x, y, Math.random() > 0.62);
          if (!prefersReducedMotion && Math.random() > 0.66) {
            const x2 = width * (0.12 + Math.random() * 0.76);
            const y2 = height * (0.14 + Math.random() * 0.32);
            createRocket(x2, y2, false);
          }
        }

        // Draw subtle sky bloom flashes
        for (let i = flashesRef.current.length - 1; i >= 0; i--) {
          const f = flashesRef.current[i];
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
          grad.addColorStop(0, `${f.color}${Math.round(f.alpha * 255).toString(16).padStart(2, '0')}`);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
          f.alpha -= 0.014;
          f.radius += 2.2;
          if (f.alpha <= 0.01) {
            flashesRef.current.splice(i, 1);
          }
        }

        // Draw & update rockets
        for (let i = rocketsRef.current.length - 1; i >= 0; i--) {
          const r = rocketsRef.current[i];
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 9) r.trail.shift();

          r.x += r.vx;
          r.y += r.vy;
          r.vy += 0.085;

          if (r.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(r.trail[0].x, r.trail[0].y);
            for (let t = 1; t < r.trail.length; t++) {
              ctx.lineTo(r.trail[t].x, r.trail[t].y);
            }
            ctx.strokeStyle = 'rgba(250, 226, 167, 0.55)';
            ctx.lineWidth = r.isGrand ? 2.4 : 1.7;
            ctx.stroke();
          }

          ctx.fillStyle = '#fff9ea';
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.isGrand ? 2.8 : 2.1, 0, Math.PI * 2);
          ctx.fill();

          if (r.vy >= -0.4 || r.y <= r.targetY) {
            explode(r);
            rocketsRef.current.splice(i, 1);
          }
        }

        // Draw & update firework particles
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 6) p.trail.shift();

          p.vx *= p.drag;
          p.vy *= p.drag;
          p.vy += p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0.01) {
            particlesRef.current.splice(i, 1);
            continue;
          }

          const twinkleFactor = p.twinkle && p.alpha < 0.55 ? 0.55 + Math.random() * 0.45 : 1;
          const renderAlpha = Math.max(0, Math.min(1, p.alpha * twinkleFactor));

          if (p.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let t = 1; t < p.trail.length; t++) {
              ctx.lineTo(p.trail[t].x, p.trail[t].y);
            }
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = renderAlpha * 0.48;
            ctx.lineWidth = p.size * 0.72;
            ctx.stroke();
          }

          ctx.fillStyle = p.color;
          ctx.globalAlpha = renderAlpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Draw gently falling snow
        ctx.fillStyle = '#f8f9fc';
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.driftPhase += f.driftSpeed;
          f.x += Math.sin(f.driftPhase) * 0.35;
          f.y += f.speedY;

          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x < -8) f.x = width + 8;
          if (f.x > width + 8) f.x = -8;

          ctx.globalAlpha = f.alpha;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        animId = window.requestAnimationFrame(render);
      };

      animId = window.requestAnimationFrame(render);

      return () => {
        window.cancelAnimationFrame(animId);
        window.removeEventListener('resize', resize);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 h-full w-full"
      />
    );
  }
);
