import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { OneInHundredState, RoomSnapshot } from '../../../worker/types';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: OneInHundredState;
  calm: boolean;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onNextRound: () => void;
}

/**
 * 24fps-locked 100-Person Animated Crowd Canvas!
 * Renders 100 hand-drawn little figures (10x10) who bounce gently and pop/fade away
 * in stepped 24fps puffs until only `targetCount` people remain.
 */
function Crowd100Canvas({
  targetCount,
  entryKey,
  calm,
  onDone
}: {
  targetCount: number;
  entryKey: string;
  calm: boolean;
  onDone: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const [displayCount, setDisplayCount] = useState(100);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 680;
    const H = 320;
    canvas.width = W;
    canvas.height = H;

    // Deterministic shuffled fade-out order so remaining figures scatter naturally
    const order = Array.from({ length: 100 }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = (i * 37 + entryKey.length * 13) % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const survivors = new Set(order.slice(0, Math.max(0, Math.min(100, targetCount))));
    const fadeList = order.slice(Math.max(0, Math.min(100, targetCount)));

    let fadedSoFar = calm ? fadeList.length : 0;
    let tickNum = 0;
    let doneFired = false;
    setDisplayCount(100 - fadedSoFar);

    const drawPerson = (
      x: number,
      y: number,
      idx: number,
      alive: boolean,
      puffProgress: number,
      step: number
    ) => {
      ctx.save();
      const wobble = alive && !calm ? ((step + idx) % 4 < 2 ? -1.4 : 1.4) : 0;
      ctx.translate(x, y + wobble);

      if (alive) {
        // Warm peach/amber surviving character
        ctx.fillStyle = '#ffc48a';
        ctx.strokeStyle = '#14110f';
        ctx.lineWidth = 2;

        // Head
        ctx.beginPath();
        ctx.arc(0, -8, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Shoulders/body
        ctx.beginPath();
        ctx.arc(0, 8, 9.5, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Tiny eyes
        ctx.fillStyle = '#14110f';
        ctx.fillRect(-2.6, -9.2, 1.8, 1.8);
        ctx.fillRect(1.1, -9.2, 1.8, 1.8);
      } else if (puffProgress > 0 && puffProgress < 1) {
        // 24fps comic smoke puff!
        ctx.globalAlpha = 1 - puffProgress;
        ctx.strokeStyle = '#ff9947';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + puffProgress * 11, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Subtle ghost silhouette left behind
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = '#cbbeb0';
        ctx.beginPath();
        ctx.arc(0, -8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 7, 7.5, Math.PI, 0);
        ctx.fill();
      }
      ctx.restore();
    };

    const fadeTickMap = new Map<number, number>();
    let rafId = 0;
    let lastMs = performance.now();
    const frameMs = 1000 / 24;

    const renderFrame = (now: number) => {
      if (now - lastMs >= frameMs) {
        lastMs = now;
        tickNum += 1;

        if (fadedSoFar < fadeList.length) {
          // Drop ~2–3 people per 24fps frame so 100 -> target feels snappy (~1.5s)
          const batch = Math.max(1, Math.ceil((fadeList.length - fadedSoFar) / 14));
          for (let b = 0; b < batch && fadedSoFar < fadeList.length; b++) {
            fadeTickMap.set(fadeList[fadedSoFar], tickNum);
            fadedSoFar += 1;
          }
          setDisplayCount(100 - fadedSoFar);
        } else if (!doneFired) {
          doneFired = true;
          onDoneRef.current();
        }

        ctx.clearRect(0, 0, W, H);

        // Background subtle warm glow
        const grad = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 340);
        grad.addColorStop(0, '#221c17');
        grad.addColorStop(1, '#100e0c');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        const cols = 10;
        const rows = 10;
        const padX = 46;
        const padY = 26;
        const cellW = (W - padX * 2) / (cols - 1);
        const cellH = (H - padY * 2) / (rows - 1);

        for (let i = 0; i < 100; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const x = padX + c * cellW;
          const y = padY + r * cellH;
          const fadeAt = fadeTickMap.get(i);
          const alive = survivors.has(i) || (!calm && fadeAt === undefined);
          const puff = fadeAt !== undefined ? Math.min(1, (tickNum - fadeAt) / 6) : 0;
          drawPerson(x, y, i, alive, puff, Math.floor(tickNum / 3));
        }
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [targetCount, entryKey, calm]);

  return (
    <div className="crowd-canvas-wrap">
      <div className="crowd-hud">
        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
          People out of 100 who said this:
        </div>
        <div className="crowd-counter">{displayCount} / 100</div>
      </div>
      <canvas
        ref={canvasRef}
        className="crowd-canvas"
        aria-label={`${displayCount} out of 100 people remaining`}
      />
    </div>
  );
}

export function OneInHundredGame({ snapshot, game, calm, onAction, onNextRound }: Props) {
  const [answerText, setAnswerText] = useState(game.myAnswer ?? '');
  const [revealSettled, setRevealSettled] = useState(false);

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const submitted = game.submittedIds.includes(snapshot.yourPlayerId);
  const activeEntry = game.revealEntries[game.revealIndex];

  useEffect(() => {
    setRevealSettled(false);
  }, [game.revealIndex, game.phase]);

  const submitAnswer = (e: FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    playFoley('ding');
    onAction('submit_answer', { answer: answerText.trim() });
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">1 in 100 • Round {game.roundNumber}</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.65rem' }}>
            {game.promptText}
          </h1>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem', fontWeight: 600 }}>
            {game.promptHint}
          </div>
        </div>
      </div>

      {/* PHASE 1: SECRET ANSWER */}
      {game.phase === 'answer' && (
        <div className="peach-card" style={{ padding: 22 }}>
          {!submitted ? (
            <form onSubmit={submitAnswer} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label htmlFor="oih-answer" style={{ fontWeight: 800, fontSize: '1rem' }}>
                Type one valid answer in secret — rarer answers score higher!
              </label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  id="oih-answer"
                  className="field-input field-input-light"
                  style={{ flex: '1 1 220px' }}
                  placeholder="Your rare valid answer..."
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  maxLength={60}
                  required
                />
                <button type="submit" id="oih-submit-btn" className="btn btn-orange">
                  Lock Answer
                </button>
              </div>
            </form>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <span className="stamp-badge anim-stamp">ANSWER LOCKED</span>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.45rem', marginTop: 10 }}>
                &ldquo;{game.myAnswer}&rdquo;
              </div>
              <p style={{ fontWeight: 600, margin: '6px 0 0' }}>
                Locked in: {game.submittedIds.length} / {snapshot.players.length} players
              </p>
            </div>
          )}

          {isHost && (
            <div style={{ marginTop: 16, textAlign: 'right' }}>
              <button
                type="button"
                id="oih-start-reveal-btn"
                className="btn btn-dark btn-sm"
                onClick={() => {
                  playFoley('flip');
                  onAction('start_reveal');
                }}
              >
                Reveal Answers Now →
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: 24FPS 100-CROWD REVEAL */}
      {game.phase === 'reveal' && activeEntry && (
        <div>
          <div className="peach-card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase' }}>
                Player {game.revealIndex + 1} of {game.revealEntries.length} • {activeEntry.playerName}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', fontWeight: 800 }}>
                &ldquo;{activeEntry.answer}&rdquo;
              </div>
            </div>
            {revealSettled && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                {activeEntry.isDuplicate && (
                  <span className="stamp-badge anim-stamp" style={{ background: '#ffb1aa' }}>
                    DUPLICATE! ½ PTS
                  </span>
                )}
                <span className="stamp-badge anim-stamp">
                  +{activeEntry.points} PTS
                </span>
              </div>
            )}
          </div>

          <Crowd100Canvas
            targetCount={activeEntry.popularity}
            entryKey={`${game.roundNumber}-${game.revealIndex}-${activeEntry.answer}`}
            calm={calm}
            onDone={() => {
              setRevealSettled(true);
              playFoley(activeEntry.points >= 75 ? 'celebrate' : 'ding');
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
              Formula: 100 − {activeEntry.popularity} = {100 - activeEntry.popularity}
              {activeEntry.isDuplicate ? ` ÷ 2 (duplicate) = ${activeEntry.points} pts` : ` pts`}
            </div>
            {isHost && (
              <button
                type="button"
                id="oih-next-reveal-btn"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('flip');
                  onAction('next_reveal');
                }}
              >
                {game.revealIndex + 1 < game.revealEntries.length
                  ? 'Reveal Next Player →'
                  : 'Award Points & Scoreboard →'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* PHASE 3: ROUND SCOREBOARD */}
      {game.phase === 'scoreboard' && (
        <div className="peach-card anim-pop-in" style={{ padding: 22 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 12px', fontSize: '1.4rem' }}>
            Round Results — &ldquo;{game.promptText}&rdquo;
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[...game.revealEntries]
              .sort((a, b) => b.points - a.points)
              .map((entry, idx) => (
                <div
                  key={entry.playerId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 14,
                    background: idx === 0 ? '#fff5df' : 'rgba(255,255,255,0.55)',
                    border: '2px solid #14110f'
                  }}
                >
                  <div>
                    <strong>{entry.playerName}</strong> — &ldquo;{entry.answer}&rdquo;
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4c3c2f' }}>
                      {entry.popularity}/100 people {entry.isDuplicate ? '• Duplicate (½ pts)' : ''}
                    </div>
                  </div>
                  <span className="stamp-badge">+{entry.points}</span>
                </div>
              ))}
          </div>

          {isHost && (
            <div style={{ textAlign: 'center', marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onNextRound();
                }}
              >
                Next 1 in 100 Prompt →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
