import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  shape: 'rect' | 'circle' | 'star';
  life: number;
}

const COLORS = ['#ffc48a', '#ff7a1a', '#ffd97d', '#bae0c2', '#f6bfd0', '#fff5e4'];

/**
 * 24fps-locked comic confetti burst overlay (runs strictly on 41.67ms steps).
 */
export function ConfettiCanvas({ burstKey, calm }: { burstKey: number; calm: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!burstKey || calm) return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);

    const particles: Particle[] = Array.from({ length: 58 }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const speed = 10 + Math.random() * 14;
      return {
        x: w * (0.25 + Math.random() * 0.5),
        y: h * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 7 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.45,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: Math.random() < 0.5 ? 'rect' : Math.random() < 0.75 ? 'circle' : 'star',
        life: 36 + Math.floor(Math.random() * 20)
      };
    });

    let rafId = 0;
    let lastTick = performance.now();
    const frameMs = 1000 / 24;

    const tick = (now: number) => {
      if (now - lastTick >= frameMs) {
        lastTick = now;
        ctx.clearRect(0, 0, w, h);
        let alive = 0;

        for (const p of particles) {
          if (p.life <= 0) continue;
          alive++;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.92;
          p.vx *= 0.985;
          p.rot += p.vrot;
          p.life -= 1;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.min(1, p.life / 12);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#14110f';
          ctx.lineWidth = 2;

          if (p.shape === 'rect') {
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
            ctx.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
          } else if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
              const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
              const px = Math.cos(a) * p.size * 0.6;
              const py = Math.sin(a) * p.size * 0.6;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        if (alive === 0) {
          ctx.clearRect(0, 0, w, h);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, w, h);
    };
  }, [burstKey, calm]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 85
      }}
    />
  );
}
