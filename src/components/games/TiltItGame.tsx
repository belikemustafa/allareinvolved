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
  onRequestUltraSpicy: (afterUnlock: () => void) => void;
}

export function TiltItGame({ snapshot, game, frame, onAction, onRequestUltraSpicy }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(game.roundDurationSec);
  const [flash, setFlash] = useState<'correct' | 'skip' | null>(null);
  const [tiltOn, setTiltOn] = useState(false);
  const [clueDraft, setClueDraft] = useState('');
  const [wordDraft, setWordDraft] = useState('');
  const tiltCooldownRef = useRef(0);
  const endedRef = useRef(false);

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const guesser = snapshot.players.find((p) => p.id === game.guesserId);
  const isGuesser = game.guesserId === snapshot.yourPlayerId;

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
    window.setTimeout(() => setFlash(null), 240);
  };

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

  useEffect(() => {
    if (!tiltOn || game.phase !== 'playing' || !isGuesser) return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const now = Date.now();
      if (now < tiltCooldownRef.current) return;
      if ((e.beta !== null && e.beta < 28 && e.beta > -20) || (e.gamma !== null && e.gamma > 55)) {
        tiltCooldownRef.current = now + 1100;
        triggerOutcome('correct');
      } else if ((e.beta !== null && e.beta > 135) || (e.gamma !== null && e.gamma < -55)) {
        tiltCooldownRef.current = now + 1100;
        triggerOutcome('skip');
      }
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  });

  const enableTilt = async () => {
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const perm = await devOri.requestPermission();
        if (perm === 'granted') setTiltOn(true);
      } catch {
        // Ignored
      }
    } else {
      setTiltOn(true);
    }
  };

  const selectCategory = (cat: string) => {
    playFoley('pop');
    if (cat === 'Ultra Spicy' && !snapshot.ultraSpicyUnlocked) {
      onRequestUltraSpicy(() => onAction('update_settings', { category: 'Ultra Spicy' }));
      return;
    }
    onAction('update_settings', { category: cat });
  };

  const addCustomWord = (e: FormEvent) => {
    e.preventDefault();
    if (wordDraft.trim().length < 2) return;
    playFoley('ding');
    onAction('add_word', { word: wordDraft.trim() });
    setWordDraft('');
  };

  const sendClue = (e: FormEvent) => {
    e.preventDefault();
    if (!clueDraft.trim()) return;
    playFoley('pop');
    onAction('send_clue', { text: clueDraft.trim() });
    setClueDraft('');
  };

  const catLabel = (cat: string) => {
    if (cat === 'Ultra Spicy') {
      return snapshot.ultraSpicyUnlocked ? '🔞 Ultra Spicy' : '🔒 Ultra Spicy';
    }
    if (cat === 'Spicy') return '🔥 Spicy';
    if (cat === 'Movies') return '🎬 Movies';
    return cat;
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">
            Tilt It • {game.category === 'Ultra Spicy' ? '🔞 Ultra Spicy' : game.category}
          </span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
            {game.phase === 'ready' && `${guesser?.name ?? 'Player'}'s Turn`}
            {game.phase === 'playing' && (isGuesser ? 'Guess Fast!' : `Give Clues to ${guesser?.name}`)}
            {game.phase === 'summary' && `Time's Up! +${game.roundScore}`}
          </h1>
        </div>
        <div className={`timer-pill ${game.phase === 'playing' && secondsLeft <= 10 ? 'timer-pill-urgent' : ''}`}>
          {secondsLeft}s
        </div>
      </div>

      {/* READY */}
      {game.phase === 'ready' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="peach-card" style={{ padding: 20, textAlign: 'center' }}>
            {guesser && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <PlayerAvatar avatar={guesser.avatar} frame={frame} size={40} />
                <strong style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>
                  {guesser.name} is guessing
                </strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {(isGuesser || isHost) && (
                <button
                  type="button"
                  id="tilt-start-btn"
                  className="btn btn-orange"
                  style={{ fontSize: '1.08rem', padding: '12px 28px' }}
                  onClick={() => {
                    playFoley('ding');
                    onAction('begin_round');
                  }}
                >
                  GO! ({game.roundDurationSec}s) →
                </button>
              )}
              {isGuesser && (
                <button type="button" className="btn btn-dark btn-sm" onClick={enableTilt}>
                  {tiltOn ? '✓ Tilt Sensor On' : 'Use Phone Tilt'}
                </button>
              )}
            </div>
          </div>

          {isHost && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              {Object.keys(TILT_DECKS).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  id={`tilt-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`btn btn-sm ${game.category === cat ? 'btn-orange' : 'btn-dark'}`}
                  onClick={() => selectCategory(cat)}
                >
                  {catLabel(cat)}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() =>
                  onAction('update_settings', {
                    roundDurationSec: game.roundDurationSec === 60 ? 30 : 60
                  })
                }
              >
                ⏱ {game.roundDurationSec}s
              </button>
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => onAction('update_settings', { passThePhone: !game.passThePhone })}
              >
                {game.passThePhone ? '📱 Forehead Mode' : '🌐 Multi-Device'}
              </button>
            </div>
          )}

          {/* Add Custom Word */}
          <form onSubmit={addCustomWord} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label htmlFor="tilt-custom-word" className="visually-hidden">
              Add a custom word to the deck
            </label>
            <input
              id="tilt-custom-word"
              className="field-input"
              style={{ flex: '1 1 200px' }}
              placeholder={`Add your own word to the deck... (${game.customWordsCount} added)`}
              value={wordDraft}
              onChange={(e) => setWordDraft(e.target.value)}
              maxLength={48}
            />
            <button type="submit" className="btn btn-peach" disabled={wordDraft.trim().length < 2}>
              + Add Word
            </button>
          </form>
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
            <div style={{ fontSize: '0.84rem', fontWeight: 800 }}>SCORE: {game.roundScore}</div>
            <div className="tilt-word">{game.currentWord ?? '???'}</div>
            {flash && (
              <span className="stamp-badge anim-stamp">
                {flash === 'correct' ? 'GOT IT!' : 'SKIP'}
              </span>
            )}
          </div>

          {game.cluesStream.length > 0 && (
            <div className="clue-grid" style={{ marginTop: 12 }}>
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
                ↑ Skip
              </button>
            </div>
          ) : (
            <form onSubmit={sendClue} style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <label htmlFor="tilt-clue-input" className="visually-hidden">
                Add a clue
              </label>
              <input
                id="tilt-clue-input"
                className="field-input"
                placeholder="Drop a quick clue (or shout aloud)..."
                value={clueDraft}
                onChange={(e) => setClueDraft(e.target.value)}
                maxLength={100}
              />
              <button type="submit" className="btn btn-orange" disabled={!clueDraft.trim()}>
                + Clue
              </button>
            </form>
          )}
        </div>
      )}

      {/* SUMMARY */}
      {game.phase === 'summary' && (
        <div className="peach-card anim-pop-in" style={{ padding: 20, textAlign: 'center' }}>
          <span className="stamp-badge anim-stamp">+{game.roundScore} POINTS</span>
          <div className="clue-grid" style={{ marginTop: 14, textAlign: 'left' }}>
            {game.roundResults.map((r, i) => (
              <div
                key={`${r.word}-${i}`}
                className="clue-card"
                style={{ background: r.outcome === 'correct' ? '#c8f5d5' : '#ffd2cd' }}
              >
                <div className="clue-card-author">{r.outcome === 'correct' ? '✓ Got It' : '✕ Skip'}</div>
                <div className="clue-card-text">{r.word}</div>
              </div>
            ))}
          </div>
          {isHost && (
            <button
              type="button"
              className="btn btn-orange"
              style={{ marginTop: 16 }}
              onClick={() => {
                playFoley('pop');
                onAction('next_player');
              }}
            >
              Next Player →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
