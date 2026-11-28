import React, { useEffect, useRef } from 'react';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  phase: number;
}

const MOTE_COUNT = 42;

export const CrimeSceneAtmosphere: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = canvas.clientWidth || 960;
    let height = canvas.clientHeight || 540;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      if (!canvas) return;
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const observer = new ResizeObserver(syncSize);
    observer.observe(canvas);

    // Pre-allocated pooled dust motes (zero GC inside rAF)
    const motes: DustMote[] = Array.from({ length: MOTE_COUNT }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      const r3 = ((seed * 13 + 31) % 233280) / 233280;
      return {
        x: r1 * width,
        y: r2 * height,
        vx: (r3 - 0.45) * 14,
        vy: -5 - r1 * 10,
        radius: 0.9 + r2 * 1.9,
        baseAlpha: 0.18 + r3 * 0.42,
        phase: r1 * Math.PI * 2,
      };
    });

    const drawStaticOrFrame = (elapsed: number) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle flickering volumetric spotlight cone from upper center-right
      const flicker =
        0.095 +
        Math.sin(elapsed * 1.4) * 0.018 +
        Math.sin(elapsed * 7.3) * 0.007 +
        (Math.sin(elapsed * 19.7) > 0.94 ? -0.025 : 0);

      const beamX = width * 0.56 + Math.sin(elapsed * 0.35) * (width * 0.025);
      const beamGrad = ctx.createRadialGradient(
        beamX,
        height * 0.04,
        width * 0.02,
        beamX * 0.95,
        height * 0.52,
        width * 0.58,
      );
      beamGrad.addColorStop(0, `rgba(243, 214, 150, ${Math.max(0.03, flicker).toFixed(3)})`);
      beamGrad.addColorStop(0.55, `rgba(217, 155, 38, ${(flicker * 0.42).toFixed(3)})`);
      beamGrad.addColorStop(1, 'rgba(14, 17, 22, 0)');

      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 0, width, height);

      // Floating dust motes illuminated more brightly inside the beam
      for (let i = 0; i < MOTE_COUNT; i++) {
        const m = motes[i];
        const pulse = 0.65 + 0.35 * Math.sin(elapsed * 1.8 + m.phase);
        const dx = (m.x - beamX) / (width * 0.45);
        const beamBoost = Math.max(0.35, 1 - dx * dx);
        const alpha = m.baseAlpha * pulse * beamBoost;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 228, 184, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    if (prefersReducedMotion) {
      drawStaticOrFrame(0);
      return () => {
        observer.disconnect();
      };
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      if (!document.hidden) {
        for (let i = 0; i < MOTE_COUNT; i++) {
          const m = motes[i];
          m.x += (m.vx + Math.sin(elapsed * 0.9 + m.phase) * 5) * dt;
          m.y += m.vy * dt;

          if (m.y < -6) {
            m.y = height + 6;
            m.x = ((m.x + width * 0.37) % width + width) % width;
          }
          if (m.x < -6) m.x = width + 6;
          if (m.x > width + 6) m.x = -6;
        }
        drawStaticOrFrame(elapsed);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="crime-scene-atmosphere"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
    />
  );
};
