import React, { useEffect, useRef } from 'react';

const PARTICLE_COUNT = 10;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  isCyan: boolean;
}

/**
 * Lightweight Deep Graphite ambient background with smooth Electric Orange &
 * Signal Cyan cursor glow and subtle capped particle trail.
 * Uses multi-stop radial gradients (zero heavy CSS blur filters) and disables
 * interactive pointer effects on coarse pointers or prefers-reduced-motion.
 */
export const CursorBackground: React.FC = React.memo(() => {
  const orangeGlowRef = useRef<HTMLDivElement>(null);
  const cyanGlowRef = useRef<HTMLDivElement>(null);
  const pointerDotRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isCoarse || reduced) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      if (canvas) {
        canvas.width = width;
        canvas.height = height;
      }
    };
    resize();

    let targetX = width * 0.5;
    let targetY = height * 0.35;
    let glowX = targetX;
    let glowY = targetY;
    let dotX = targetX;
    let dotY = targetY;
    let visible = false;
    let interactiveHover = false;
    let lastSpawn = 0;
    let rafId = 0;

    const particles: Particle[] = [];

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const el = e.target as HTMLElement | null;
      interactiveHover = Boolean(el?.closest('a, button, input, select, textarea, [role="button"]'));

      const now = performance.now();
      if (now - lastSpawn > 55 && particles.length < PARTICLE_COUNT) {
        lastSpawn = now;
        const angle = Math.random() * Math.PI * 2;
        particles.push({
          x: targetX,
          y: targetY,
          vx: Math.cos(angle) * 0.45,
          vy: Math.sin(angle) * 0.45 - 0.15,
          life: 0,
          maxLife: 28 + Math.random() * 14,
          isCyan: Math.random() > 0.45,
        });
      }
    };

    const onLeave = () => {
      visible = false;
    };

    const render = () => {
      glowX += (targetX - glowX) * 0.09;
      glowY += (targetY - glowY) * 0.09;
      dotX += (targetX - dotX) * 0.32;
      dotY += (targetY - dotY) * 0.32;

      if (orangeGlowRef.current) {
        orangeGlowRef.current.style.transform = `translate3d(${glowX - 240}px, ${glowY - 240}px, 0)`;
        orangeGlowRef.current.style.opacity = visible ? '1' : '0';
      }
      if (cyanGlowRef.current) {
        cyanGlowRef.current.style.transform = `translate3d(${glowX - 160}px, ${glowY - 190}px, 0)`;
        cyanGlowRef.current.style.opacity = visible ? (interactiveHover ? '1' : '0.72') : '0';
      }
      if (pointerDotRef.current) {
        const scale = interactiveHover ? 1.55 : 1;
        pointerDotRef.current.style.transform = `translate3d(${dotX - 5}px, ${dotY - 5}px, 0) scale(${scale})`;
        pointerDotRef.current.style.opacity = visible ? '0.9' : '0';
        pointerDotRef.current.style.borderColor = interactiveHover ? '#FF9F1C' : '#38BDF8';
      }

      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += 1;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          p.x += p.vx;
          p.y += p.vy;
          const alpha = (1 - p.life / p.maxLife) * 0.45;
          ctx.fillStyle = p.isCyan
            ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
            : `rgba(255, 159, 28, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Static subtle corner radial accents — zero blur filters */}
      <div className="absolute inset-0 bg-[#07080A] bg-engineering-grid" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_12%,rgba(255,159,28,0.06),transparent_42%),radial-gradient(circle_at_86%_18%,rgba(56,189,248,0.05),transparent_44%),radial-gradient(circle_at_50%_94%,rgba(17,19,24,0.85),transparent_60%)]" />

      {/* Smooth pointer-following multi-stop glows */}
      <div
        ref={orangeGlowRef}
        className="absolute left-0 top-0 h-[480px] w-[480px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform bg-[radial-gradient(circle,rgba(255,159,28,0.11)_0%,rgba(255,159,28,0.04)_34%,transparent_70%)]"
      />
      <div
        ref={cyanGlowRef}
        className="absolute left-0 top-0 h-[360px] w-[360px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform bg-[radial-gradient(circle,rgba(56,189,248,0.11)_0%,rgba(56,189,248,0.03)_36%,transparent_70%)]"
      />

      {/* Lightweight capped particle trail canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Sleek small trailing pointer ring */}
      <div
        ref={pointerDotRef}
        className="fixed left-0 top-0 z-50 h-2.5 w-2.5 rounded-full border border-[#38BDF8] bg-[#38BDF8]/20 opacity-0 transition-[opacity,border-color] duration-200 will-change-transform"
      />
    </div>
  );
});

CursorBackground.displayName = 'CursorBackground';
