import { useEffect, useState } from 'react';

/**
 * Steps through integer frames at a true 24fps cadence (or on-twos 12fps / on-threes 8fps)
 * using requestAnimationFrame with a 1000/fps accumulator so animations feel unmistakably
 * hand-animated rather than sterile 60fps interpolation.
 */
export function useSteppedFrame(fps: number = 8, enabled: boolean = true): number {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) return;

    let rafId = 0;
    let lastTick = performance.now();
    const interval = 1000 / fps;

    const loop = (now: number) => {
      if (now - lastTick >= interval) {
        lastTick = now - ((now - lastTick) % interval);
        setFrame((f) => (f + 1) % 240);
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [fps, enabled]);

  return frame;
}

/* Lightweight Web Audio comic foley synth (zero external audio files needed) */
let audioCtx: AudioContext | null = null;
let soundEnabled = true;

export function setSoundEnabled(next: boolean) {
  soundEnabled = next;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

function getAudio(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playFoley(kind: 'pop' | 'flip' | 'ding' | 'skip' | 'celebrate') {
  const ctx = getAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (kind === 'pop') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.065);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.start(now);
    osc.stop(now + 0.08);
  } else if (kind === 'flip') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.13);
  } else if (kind === 'ding') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.07);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (kind === 'skip') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.start(now);
    osc.stop(now + 0.16);
  } else if (kind === 'celebrate') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now + i * 0.075);
      g.gain.setValueAtTime(0.09, now + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.2);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now + i * 0.075);
      o.stop(now + i * 0.075 + 0.21);
    });
  }
}
