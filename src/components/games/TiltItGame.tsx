import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { RoomSnapshot, TiltItState } from '../../../worker/types';
import { TILT_DECKS } from '../../data/decks';
import { PlayerAvatar } from '../DoodleMascots';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: TiltItState;
  frame: number;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
}

export function TiltItGame({ snapshot, game, frame, onAction }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(game.roundDurationSec);
  const [flash, setFlash] = useState<'correct' | 'skip' | null>(null);
  const [tiltSensorOn, setTiltSensorOn] = useState(false);
  const [clueDraft, setClueDraft] = useState('');
  const tiltCooldownRef = useRef(0);
  const endedRef = useRef(false);

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const guesser = snapshot.players.find((p) => p.id === game.guesserId);
  const isGuesser = game.guesserId === snapshot.yourPlayerId;

  // Countdown timer
  useEffect(() => {
    endedRef.current = false;
    if (game.phase !== 'playing' || !game.endsAt) {
      setSecondsLeft(game.roundDurationSec);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((game.endsAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem <= 0 && !endedRef.current && (isGuesser || isHost)) {
        endedRef.current = true;
        playFoley('celebrate');
        onAction('finish_round');
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [game.phase, game.endsAt, game.roundDurationSec, isGuesser, isHost, onAction]);

  const triggerOutcome = (outcome: 'correct' | 'skip') => {
    playFoley(outcome === 'correct' ? 'ding' : 'skip');
    setFlash(outcome);
    onAction('answer', { outcome });
    window.setTimeout(() => setFlash(null), 260);
  };

  // Keyboard shortcuts (ArrowDown = Got It, ArrowUp = Skip)
  useEffect(() => {
    if (game.phase !== 'playing' || (!isGuesser && !isHost)) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        triggerOutcome('correct');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        triggerOutcome('skip');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Real phone forehead tilt sensor (DeviceOrientationEvent)
  useEffect(() => {
    if (!tiltSensorOn || game.phase !== 'playing' || !isGuesser) return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const gamma = e.gamma; // landscape forehead tilt
      const beta = e.beta;   // portrait forehead tilt
      const now = Date.now();
      if (now < tiltCooldownRef.current) return;

      // Tilt forward/down -> Correct; Tilt backward/up -> Skip
      if ((beta !== null && beta < 28 && beta > -20) || (gamma !== null && gamma > 55)) {
        tiltCooldownRef.current = now + 1100;
        triggerOutcome('correct');
      } else if ((beta !== null && beta > 135) || (gamma !== null && gamma < -55)) {
        tiltCooldownRef.current = now + 1100;
        triggerOutcome('skip');
      }
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  });

  const enableMotionSensor = async () => {
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const perm = await devOri.requestPermission();
        if (perm === 'granted') setTiltSensorOn(true);
      } catch {
        // Ignored
      }
    } else {
      setTiltSensorOn(true);
    }
  };

  const sendLiveClue = (e: FormEvent) => {
    e.preventDefault();
    if (!clueDraft.trim()) return;
    playFoley('pop');
    onAction('send_clue', { text: clueDraft.trim() });
    setClueDraft('');
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Tilt It • {game.category}</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
            {game.phase === 'ready' && `${guesser?.name ?? 'Player'} is Up to Guess!`}
            {game.phase === 'playing' && (isGuesser ? 'Guess the Word!' : `Give Clues to ${guesser?.name}!`)}
            {game.phase === 'round-summary' && `Time's Up! ${game.roundScore} Correct`}
          </h1>
        </div>

        <div className={`timer-pill ${game.phase === 'playing' && secondsLeft <= 10 ? 'timer-pill-urgent' : ''}`}>
          {secondsLeft}s
        </div>
      </div>

      {/* READY / SETTINGS */}
      {game.phase === 'ready' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="peach-card" style={{ padding: 20, textAlign: 'center' }}>
            {guesser && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <PlayerAvatar avatar={guesser.avatar} frame={frame} size={42} />
                <strong style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>
                  {guesser.name}
                </strong>
              </div>
            )}
            <p style={{ margin: '6px 0 0', fontWeight: 600 }}>
              {game.passThePhone
                ? 'Pass-the-Phone mode: hold phone to forehead so friends see the word. Tilt down = Got It, tilt up = Skip!'
                : 'Multi-Device mode: everyone else sees the secret word on their own screen and shouts or types rapid clues!'}
            </p>
          </div>

          {isHost && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              <div className="field-group">
                <label htmlFor="tilt-cat" className="field-label">Category</label>
                <select
                  id="tilt-cat"
                  className="field-select"
                  value={game.category}
                  onChange={(e) => onAction('update_settings', { category: e.target.value })}
                >
                  {Object.keys(TILT_DECKS).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label htmlFor="tilt-dur" className="field-label">Round Length</label>
                <select
                  id="tilt-dur"
                  className="field-select"
                  value={game.roundDurationSec}
                  onChange={(e) =>
                    onAction('update_settings', { roundDurationSec: Number(e.target.value) })
                  }
                >
                  <option value={30}>30 seconds</option>
                  <option value={60}>60 seconds</option>
                  <option value={90}>90 seconds</option>
                </select>
              </div>
              <div className="field-group">
                <span className="field-label">Device Mode</span>
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => onAction('update_settings', { passThePhone: !game.passThePhone })}
                >
                  {game.passThePhone ? 'Forehead / Pass Phone' : 'Live Multi-Device'}
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {isGuesser && (
              <button type="button" className="btn btn-dark" onClick={enableMotionSensor}>
                {tiltSensorOn ? '✓ Phone Tilt Sensor Active' : 'Enable Phone Tilt Sensor'}
              </button>
            )}
            {(isGuesser || isHost) && (
              <button
                type="button"
                id="tilt-start-btn"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('ding');
                  onAction('begin_round');
                }}
              >
                Start {game.roundDurationSec}s Round!
              </button>
            )}
          </div>
        </div>
      )}

      {/* PLAYING */}
      {game.phase === 'playing' && (
        <div>
          <div
            className={`tilt-forehead-card anim-pop-in ${
              flash === 'correct' ? 'flash-correct' : flash === 'skip' ? 'flash-skip' : ''
            }`}
          >
            <div style={{ fontSize: '0.84rem', fontWeight: 800, textTransform: 'uppercase' }}>
              Score: {game.roundScore} • {game.category}
            </div>
            {game.currentWord ? (
              <div className="tilt-word">{game.currentWord}</div>
            ) : (
              <>
                <div className="tilt-word">???</div>
                <div style={{ fontWeight: 700 }}>
                  Listen to your friends (or read live clues below) and guess!
                </div>
              </>
            )}
            {flash && (
              <span className="stamp-badge anim-stamp">
                {flash === 'correct' ? 'GOT IT! +1' : 'SKIPPED'}
              </span>
            )}
          </div>

          {/* Live text clues stream (for silent play!) */}
          {game.cluesStream.length > 0 && (
            <div className="clue-grid" style={{ marginTop: 14 }}>
              {game.cluesStream.map((c) => (
                <div key={c.id} className="clue-card anim-pop-in">
                  <div className="clue-card-author">{c.playerName}</div>
                  <div className="clue-card-text">{c.text}</div>
                </div>
              ))}
            </div>
          )}

          {isGuesser || isHost ? (
            <div className="tilt-controls">
              <button
                type="button"
                id="tilt-correct-btn"
                className="btn btn-peach"
                style={{ minBlockSize: 64, fontSize: '1.1rem', background: '#a9f0be' }}
                onClick={() => triggerOutcome('correct')}
              >
                ↓ Got It! (+1)
              </button>
              <button
                type="button"
                id="tilt-skip-btn"
                className="btn btn-peach"
                style={{ minBlockSize: 64, fontSize: '1.1rem', background: '#ffb1aa' }}
                onClick={() => triggerOutcome('skip')}
              >
                ↑ Skip Word
              </button>
            </div>
          ) : (
            <form onSubmit={sendLiveClue} style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <label htmlFor="tilt-clue-input" className="visually-hidden">
                Send a rapid text clue
              </label>
              <input
                id="tilt-clue-input"
                className="field-input"
                placeholder="Playing silently? Fire a rapid clue here (don't say the word!)..."
                value={clueDraft}
                onChange={(e) => setClueDraft(e.target.value)}
                maxLength={100}
              />
              <button type="submit" className="btn btn-orange">
                Send Clue
              </button>
            </form>
          )}

          {(isGuesser || isHost) && (
            <div style={{ marginTop: 12, textAlign: 'right' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onAction('finish_round')}
              >
                End Round Early
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUMMARY */}
      {game.phase === 'round-summary' && (
        <div className="peach-card anim-pop-in" style={{ padding: 22 }}>
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <span className="stamp-badge anim-stamp">+{game.roundScore} POINTS</span>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: '10px 0 4px' }}>
              {guesser?.name}&apos;s Round Recap
            </h2>
          </div>

          <div className="clue-grid">
            {game.roundResults.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', fontWeight: 700 }}>
                No words played this round — try again!
              </div>
            ) : (
              game.roundResults.map((r, i) => (
                <div
                  key={`${r.word}-${i}`}
                  className="clue-card"
                  style={{
                    background: r.outcome === 'correct' ? '#c8f5d5' : '#ffd2cd'
                  }}
                >
                  <div className="clue-card-author">
                    {r.outcome === 'correct' ? '✓ Got It' : '✕ Skipped'}
                  </div>
                  <div className="clue-card-text">{r.word}</div>
                </div>
              ))
            )}
          </div>

          {isHost && (
            <div style={{ textAlign: 'center', marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('pop');
                  onAction('next_player');
                }}
              >
                Pass to Next Player →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
