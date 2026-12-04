import { useCallback, useEffect, useRef } from 'react';
import type { BurstStyle } from '../types';

type Shape = 'rect' | 'circle' | 'star' | 'bubble' | 'candy' | 'trail';

interface Particle {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  vx: number;
  vy: number;
  gravity: number;
  friction: number;
  size: number;
  decay: number;
  alpha: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  shape: Shape;
}

interface CanvasSize {
  width: number;
  height: number;
  dpr: number;
}

const PALETTES: Record<string, string[]> = {
  confetti: ['#fde047', '#f43f5e', '#34d399', '#38bdf8', '#fb923c', '#fbbf24'],
  stars: ['#fde047', '#fef08a', '#ffffff', '#fbbf24', '#e0f2fe'],
  bubble: ['#67e8f9', '#a7f3d0', '#fbcfe8', '#fef08a', '#c4b5fd'],
  candy: ['#ff4d6d', '#ffffff', '#2ec4b6', '#ffb703', '#9d4edd'],
  firework: ['#ff2a6d', '#05d9e8', '#f7b801', '#ff5964', '#fdf8ee'],
  subtle: ['#fde047'],
};

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function createParticle(x: number, y: number, style: BurstStyle): Particle {
  const angle = Math.random() * Math.PI * 2;
  const speed = 2.4 + Math.random() * 8.2;
  const color = pick(PALETTES[style] ?? PALETTES.subtle);

  let shape: Shape = 'circle';
  let size = 4 + Math.random() * 5;
  let gravity = 0.22;
  let friction = 0.964;
  let decay = 0.017 + Math.random() * 0.018;
  let vy = Math.sin(angle) * speed - 1.4;

  switch (style) {
    case 'confetti':
      shape = Math.random() > 0.38 ? 'rect' : 'circle';
      size = 7 + Math.random() * 9;
      break;
    case 'stars':
      shape = Math.random() > 0.28 ? 'star' : 'circle';
      size = 8 + Math.random() * 10;
      gravity = 0.14;
      break;
    case 'bubble':
      shape = 'bubble';
      size = 10 + Math.random() * 17;
      gravity = -0.055;
      friction = 0.985;
      decay = 0.013 + Math.random() * 0.012;
      vy = Math.sin(angle) * speed - 0.8;
      break;
    case 'candy':
      shape = Math.random() > 0.45 ? 'candy' : 'circle';
      size = 8 + Math.random() * 10;
      break;
    case 'firework':
      shape = 'trail';
      size = 3.5 + Math.random() * 4.5;
      vy = Math.sin(angle) * speed * 1.35 - 2.5;
      decay = 0.019 + Math.random() * 0.014;
      break;
    default:
      shape = 'circle';
      size = 3.5 + Math.random() * 3.5;
      decay = 0.035;
      break;
  }

  return {
    x,
    y,
    previousX: x,
    previousY: y,
    vx: Math.cos(angle) * speed,
    vy,
    gravity,
    friction,
    size,
    decay,
    alpha: 1,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.18,
    color,
    shape,
  };
}

function updateParticle(particle: Particle) {
  particle.previousX = particle.x;
  particle.previousY = particle.y;
  particle.x += particle.vx;
  particle.y += particle.vy;
  particle.vy += particle.gravity;
  particle.vx *= particle.friction;
  particle.vy *= particle.friction;
  particle.rotation += particle.rotationSpeed;
  particle.alpha -= particle.decay;
}

function drawParticle(
  context: CanvasRenderingContext2D,
  particle: Particle,
) {
  if (particle.alpha <= 0) return;

  context.save();
  context.globalAlpha = Math.min(1, Math.max(0, particle.alpha));
  context.translate(particle.x, particle.y);
  context.rotate(particle.rotation);
  context.fillStyle = particle.color;

  switch (particle.shape) {
    case 'rect':
      context.fillRect(
        -particle.size / 2,
        -particle.size / 5,
        particle.size,
        particle.size / 2.5,
      );
      break;

    case 'star': {
      const outer = particle.size * 0.62;
      const inner = outer * 0.44;
      context.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.fill();
      break;
    }

    case 'bubble':
      context.strokeStyle = particle.color;
      context.lineWidth = 2.4;
      context.fillStyle = 'rgba(255, 255, 255, 0.18)';
      context.beginPath();
      context.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(
        -particle.size / 6,
        -particle.size / 6,
        Math.max(1, particle.size / 8),
        0,
        Math.PI * 2,
      );
      context.fill();
      break;

    case 'candy':
      context.beginPath();
      context.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, particle.size / 3.4, 0, Math.PI * 1.55);
      context.stroke();
      context.beginPath();
      context.arc(0, 0, particle.size / 7, 0, Math.PI * 2);
      context.fillStyle = 'rgba(255, 255, 255, 0.8)';
      context.fill();
      break;

    case 'trail':
      context.strokeStyle = particle.color;
      context.lineWidth = Math.max(1.4, particle.size * 0.5);
      context.lineCap = 'round';
      context.shadowColor = particle.color;
      context.shadowBlur = 10;
      context.beginPath();
      context.moveTo(
        particle.previousX - particle.x,
        particle.previousY - particle.y,
      );
      context.lineTo(0, 0);
      context.stroke();
      context.beginPath();
      context.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
      context.fill();
      break;

    default:
      context.beginPath();
      context.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
      context.fill();
      break;
  }

  context.restore();
}

/**
 * A single fixed canvas shared by every burst. The loop only runs while
 * particles are alive, so an idle page costs nothing.
 */
export function useBurstEffects(style: BurstStyle, reducedMotion: boolean) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const styleRef = useRef(style);
  const reducedRef = useRef(reducedMotion);
  const animateRef = useRef<() => void>(() => {});
  const sizeRef = useRef<CanvasSize>({ width: 0, height: 0, dpr: 1 });

  styleRef.current = style;
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let frame = 0;
    let running = false;

    const loop = () => {
      const { width, height } = sizeRef.current;
      context.clearRect(0, 0, width, height);

      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const particle = particles[i];
        updateParticle(particle);
        drawParticle(context, particle);
        if (particle.alpha <= 0) particles.splice(i, 1);
      }

      if (particles.length > 0) {
        frame = window.requestAnimationFrame(loop);
      } else {
        running = false;
        context.clearRect(0, 0, width, height);
      }
    };

    animateRef.current = () => {
      if (running) return;
      running = true;
      frame = window.requestAnimationFrame(loop);
    };

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(frame);
      particlesRef.current = [];
      context.clearRect(0, 0, sizeRef.current.width, sizeRef.current.height);
      animateRef.current = () => {};
    };
  }, []);

  const burst = useCallback(
    (x: number, y: number, intensity = 1) => {
      if (reducedRef.current) return;

      const burstStyle = styleRef.current;
      if (burstStyle === 'subtle') return;

      const fullCount =
        burstStyle === 'firework' ? 40 : burstStyle === 'confetti' ? 32 : 26;
      const count = Math.max(
        8,
        Math.round(fullCount * Math.min(1, Math.max(0.35, intensity))),
      );

      const particles = particlesRef.current;
      for (let i = 0; i < count; i += 1) {
        particles.push(createParticle(x, y, burstStyle));
      }

      // Keep the canvas responsive even if cards are clicked very fast.
      if (particles.length > 650) {
        particles.splice(0, particles.length - 650);
      }

      animateRef.current();
    },
    [],
  );

  return { canvasRef, burst };
}
