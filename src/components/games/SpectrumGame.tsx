import { useState, type FormEvent } from 'react';
import type { RoomSnapshot, SpectrumState } from '../../../worker/types';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: SpectrumState;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onNextRound: () => void;
}

function polarToXY(cx: number, cy: number, r: number, value0to100: number) {
  const angle = Math.PI - (value0to100 / 100) * Math.PI;
  return {
    x: cx + r * Math.cos(angle),
    y: cy - r * Math.sin(angle)
  };
}

function wedgePath(cx: number, cy: number, r: number, startVal: number, endVal: number) {
  const a = Math.max(0, Math.min(100, startVal));
  const b = Math.max(0, Math.min(100, endVal));
  const p1 = polarToXY(cx, cy, r, a);
  const p2 = polarToXY(cx, cy, r, b);
  return `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 0 1 ${p2.x} ${p2.y} Z`;
}

export function SpectrumGame({ snapshot, game, onAction, onNextRound }: Props) {
  const [clueText, setClueText] = useState('');
  const [sliderVal, setSliderVal] = useState<number>(game.myGuess ?? 50);

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const psychic = snapshot.players.find((p) => p.id === game.psychicId);
  const isPsychic = game.psychicId === snapshot.yourPlayerId;
  const showTarget = game.target !== null;
  const hasGuessed = game.submittedGuessIds.includes(snapshot.yourPlayerId);

  const cx = 180;
  const cy = 170;
  const radius = 142;

  const submitClue = (e: FormEvent) => {
    e.preventDefault();
    if (!clueText.trim()) return;
    playFoley('ding');
    onAction('submit_clue', { clue: clueText.trim(), spoken: false });
    setClueText('');
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Spectrum Dial • Round {game.roundNumber}</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
            {game.phase === 'clue' && `${psychic?.name ?? 'Psychic'} is Choosing a Clue`}
            {game.phase === 'guess' && `Dial In: "${game.clue}"`}
            {game.phase === 'reveal' && 'Shutter Open — Bullseye Reveal!'}
          </h1>
        </div>
        <span className="tag-chip" style={{ padding: '6px 12px', fontSize: '0.82rem' }}>
          Psychic: {psychic?.name}
        </span>
      </div>

      {/* Spectrum Poles & Hand-Drawn Semicircle Dial */}
      <div className="spectrum-stage">
        <div className="spectrum-poles">
          <div className="spectrum-pole-card">← {game.leftLabel}</div>
          <div className="spectrum-pole-card" style={{ textAlign: 'right' }}>
            {game.rightLabel} →
          </div>
        </div>

        <svg
          viewBox="0 0 360 192"
          style={{ width: '100%', maxWidth: 440, height: 'auto', display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`Spectrum dial between ${game.leftLabel} and ${game.rightLabel}`}
        >
          {/* Base semicircle */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy} Z`}
            fill={showTarget ? '#fff5e4' : '#26221e'}
            stroke="#14110f"
            strokeWidth="4"
          />

          {/* Target scoring wedges when visible (Psychic or Reveal) */}
          {showTarget && game.target !== null && (
            <>
              <path d={wedgePath(cx, cy, radius - 2, game.target - 20, game.target + 20)} fill="#ffd97d" />
              <path d={wedgePath(cx, cy, radius - 2, game.target - 12, game.target + 12)} fill="#ffaa5c" />
              <path d={wedgePath(cx, cy, radius - 2, game.target - 5, game.target + 5)} fill="#ff6b2b" />
            </>
          )}

          {/* Shutter cover ticks when hidden */}
          {!showTarget && (
            <text
              x={cx}
              y={cy - 54}
              textAnchor="middle"
              fontFamily="'Bricolage Grotesque', sans-serif"
              fontWeight="800"
              fontSize="16"
              fill="#cbbeb0"
            >
              SHUTTER CLOSED
            </text>
          )}

          {/* Active slider preview needle (for guesser) */}
          {!isPsychic && game.phase === 'guess' && (() => {
            const pt = polarToXY(cx, cy, radius - 8, sliderVal);
            return (
              <line
                x1={cx}
                y1={cy}
                x2={pt.x}
                y2={pt.y}
                stroke="#ff7a1a"
                strokeWidth="5"
                strokeLinecap="round"
              />
            );
          })()}

          {/* All revealed player needles */}
          {game.phase === 'reveal' &&
            Object.entries(game.guesses).map(([pid, val]) => {
              const pt = polarToXY(cx, cy, radius - 10, val);
              const player = snapshot.players.find((p) => p.id === pid);
              return (
                <g key={pid}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={pt.x}
                    y2={pt.y}
                    stroke="#14110f"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <circle cx={pt.x} cy={pt.y} r="7" fill="#bae0c2" stroke="#14110f" strokeWidth="2.5" />
                  <text
                    x={pt.x}
                    y={pt.y - 11}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#14110f"
                  >
                    {player?.name.slice(0, 8)}
                  </text>
                </g>
              );
            })}

          {/* Center pivot */}
          <circle cx={cx} cy={cy} r="13" fill="#ff7a1a" stroke="#14110f" strokeWidth="3.5" />
        </svg>
      </div>

      {/* PHASE 1: PSYCHIC CLUE */}
      {game.phase === 'clue' && (
        <div className="peach-card" style={{ padding: 20 }}>
          {isPsychic || isHost ? (
            <form onSubmit={submitClue} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 800 }}>
                {isPsychic
                  ? `You see the bullseye at ${game.target}%! Give ONE clue that lands right there:`
                  : `Help ${psychic?.name} submit their clue:`}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  className="field-input field-input-light"
                  style={{ flex: '1 1 200px' }}
                  placeholder="Type your clue phrase..."
                  value={clueText}
                  onChange={(e) => setClueText(e.target.value)}
                  maxLength={100}
                />
                <button type="submit" className="btn btn-orange" disabled={!clueText.trim()}>
                  Send Clue
                </button>
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => {
                    playFoley('ding');
                    onAction('submit_clue', { clue: clueText.trim(), spoken: true });
                    setClueText('');
                  }}
                >
                  Spoke Clue Out Loud
                </button>
              </div>
            </form>
          ) : (
            <div style={{ textAlign: 'center', fontWeight: 800 }}>
              Waiting for {psychic?.name} to study the hidden target and give a clue...
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: GUESSING */}
      {game.phase === 'guess' && (
        <div className="peach-card" style={{ padding: 20 }}>
          {!isPsychic ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                <span>{game.leftLabel}</span>
                <span>Your Dial: {sliderVal}%</span>
                <span>{game.rightLabel}</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sliderVal}
                className="spectrum-slider"
                aria-label="Dial position from 0 to 100"
                onChange={(e) => setSliderVal(Number(e.target.value))}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                  Locked in: {game.submittedGuessIds.length} / {snapshot.players.length - 1} guessers
                </span>
                <button
                  type="button"
                  className="btn btn-orange"
                  onClick={() => {
                    playFoley('pop');
                    onAction('submit_guess', { value: sliderVal });
                  }}
                >
                  {hasGuessed ? 'Update My Dial' : 'Lock In Dial →'}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', fontWeight: 800 }}>
              Friends are turning their dials! ({game.submittedGuessIds.length}/
              {snapshot.players.length - 1} locked)
            </div>
          )}

          {isHost && (
            <div style={{ marginTop: 14, textAlign: 'right' }}>
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => {
                  playFoley('celebrate');
                  onAction('reveal');
                }}
              >
                Open Shutter &amp; Score →
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 3: REVEAL */}
      {game.phase === 'reveal' && (
        <div className="peach-card anim-flip" style={{ padding: 20 }}>
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <span className="stamp-badge anim-stamp">TARGET WAS {game.target}%</span>
          </div>
          <div className="clue-grid">
            {snapshot.players.map((p) => {
              const pts = game.pointsAwarded[p.id] ?? 0;
              const guess = game.guesses[p.id];
              return (
                <div key={p.id} className="clue-card">
                  <div className="clue-card-author">
                    {p.name} {p.id === game.psychicId ? '(Psychic)' : ''}
                  </div>
                  <div className="clue-card-text">
                    {p.id === game.psychicId ? 'Clue Giver' : guess !== undefined ? `Dial: ${guess}%` : 'No guess'}
                  </div>
                  <div style={{ fontWeight: 800, color: '#d95700', marginTop: 4 }}>+{pts} pts</div>
                </div>
              );
            })}
          </div>
          {isHost && (
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onNextRound();
                }}
              >
                Next Psychic Round →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
