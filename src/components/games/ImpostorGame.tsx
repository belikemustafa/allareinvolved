import { useState, type FormEvent } from 'react';
import type { ImpostorState, RoomSnapshot } from '../../../worker/types';
import { IMPOSTOR_DECKS } from '../../data/decks';
import { PlayerAvatar } from '../DoodleMascots';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: ImpostorState;
  frame: number;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onNextRound: (options?: Record<string, unknown>) => void;
}

export function ImpostorGame({ snapshot, game, frame, onAction, onNextRound }: Props) {
  const [peeking, setPeeking] = useState(false);
  const [clueText, setClueText] = useState('');
  const [customWord, setCustomWord] = useState('');
  const [nextCat, setNextCat] = useState<string>(game.category === 'Custom' ? 'Mix' : game.category);

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);

  const addClue = (e: FormEvent) => {
    e.preventDefault();
    if (!clueText.trim()) return;
    playFoley('pop');
    onAction('add_clue', { text: clueText.trim() });
    setClueText('');
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Impostor • {game.category}</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
            {game.phase === 'play' && 'Peek Card & Drop Clues'}
            {game.phase === 'vote' && 'Vote Out the Impostor'}
            {game.phase === 'reveal' && (game.winner === 'group' ? 'Impostor Caught!' : 'Impostor Escaped!')}
          </h1>
        </div>
        {game.phase === 'play' && (
          <button
            type="button"
            id="impostor-vote-now-btn"
            className="btn btn-orange btn-sm"
            onClick={() => {
              playFoley('ding');
              onAction('go_vote');
            }}
          >
            Vote Now →
          </button>
        )}
      </div>

      {/* PHASE 1: PLAY (NO READY GATE, NO TURN LOCK) */}
      {game.phase === 'play' && (
        <div>
          <button
            type="button"
            id="peek-role-btn"
            onClick={() => {
              playFoley('flip');
              setPeeking((p) => !p);
            }}
            className={`secret-role-card anim-flip ${
              !peeking
                ? 'secret-role-hidden'
                : game.isImpostor
                  ? 'secret-role-impostor'
                  : 'secret-role-civilian'
            }`}
            style={{ width: '100%', cursor: 'pointer', display: 'block' }}
          >
            {!peeking ? (
              <>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--peach-200)' }}>
                  TAP CARD TO PEEK (PRIVATE)
                </div>
                <div className="secret-word-big">Show My Role</div>
              </>
            ) : game.isImpostor ? (
              <>
                <span className="stamp-badge anim-stamp">YOU ARE THE IMPOSTOR</span>
                <div className="secret-word-big">Fake It!</div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  Blend in without knowing the word. Tap to hide.
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>SECRET WORD</div>
                <div className="secret-word-big">{game.secretWord}</div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  Give a clue out loud or below. Tap to hide.
                </div>
              </>
            )}
          </button>

          {/* Open Add-a-Clue Box (anyone can post anytime!) */}
          <form onSubmit={addClue} style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
            <label htmlFor="impostor-clue-input" className="visually-hidden">
              Add a clue
            </label>
            <input
              id="impostor-clue-input"
              className="field-input"
              style={{ flex: '1 1 200px' }}
              placeholder="Optional: add a clue to the board (or just say it aloud)..."
              value={clueText}
              onChange={(e) => setClueText(e.target.value)}
              maxLength={100}
            />
            <button type="submit" className="btn btn-peach" disabled={!clueText.trim()}>
              + Add Clue
            </button>
          </form>

          {game.clues.length > 0 && (
            <div className="clue-grid">
              {game.clues.map((c) => (
                <div key={c.id} className="clue-card anim-pop-in">
                  <div className="clue-card-author">{c.playerName}</div>
                  <div className="clue-card-text">{c.text}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: VOTE */}
      {game.phase === 'vote' && (
        <div>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontWeight: 700 }}>
            Tap who you think is the Impostor ({game.voteCount}/{snapshot.players.length} voted)
          </p>

          <div className="vote-grid">
            {snapshot.players.map((p, idx) => {
              const selected = game.myVote === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`vote-btn ${selected ? 'vote-btn-picked' : ''}`}
                  onClick={() => {
                    playFoley('pop');
                    onAction('cast_vote', { targetId: p.id });
                  }}
                >
                  <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={42} />
                  <span>{p.name}</span>
                  {selected && <span style={{ fontSize: '0.75rem' }}>✓ Voted</span>}
                </button>
              );
            })}
          </div>

          {isHost && (
            <div style={{ textAlign: 'right', marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onAction('tally_votes');
                }}
              >
                Reveal Impostor →
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 3: REVEAL */}
      {game.phase === 'reveal' && (
        <div className="peach-card anim-flip" style={{ padding: 22, textAlign: 'center' }}>
          <span className="stamp-badge anim-stamp">
            {game.winner === 'group' ? 'GROUP WINS' : 'IMPOSTOR WINS'}
          </span>
          <div className="secret-word-big" style={{ marginTop: 10 }}>
            {game.secretWord}
          </div>
          <p style={{ fontWeight: 700, margin: '4px 0 10px' }}>{game.winReason}</p>
          <div style={{ fontWeight: 800, marginBottom: 16 }}>
            Impostor:{' '}
            {game.impostorIds
              .map((id) => snapshot.players.find((p) => p.id === id)?.name ?? 'Unknown')
              .join(', ')}
          </div>

          {isHost && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 440, margin: '0 auto' }}>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                {Object.keys(IMPOSTOR_DECKS).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`btn btn-sm ${nextCat === cat ? 'btn-orange' : 'btn-dark'}`}
                    onClick={() => setNextCat(cat)}
                  >
                    {cat === 'Spicy' ? '🔥 Spicy' : cat}
                  </button>
                ))}
              </div>
              <input
                className="field-input field-input-light"
                placeholder="Optional: type your own custom secret word..."
                value={customWord}
                onChange={(e) => setCustomWord(e.target.value)}
                maxLength={48}
              />
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  setPeeking(false);
                  onNextRound({
                    category: nextCat,
                    customWord: customWord.trim() || undefined
                  });
                  setCustomWord('');
                }}
              >
                Next Round →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
