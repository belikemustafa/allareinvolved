import { useState, type FormEvent } from 'react';
import type { RoomSnapshot, WhoAmIState } from '../../../worker/types';
import { PlayerAvatar } from '../DoodleMascots';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: WhoAmIState;
  frame: number;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onNextRound: () => void;
}

export function WhoAmIGame({ snapshot, game, frame, onAction, onNextRound }: Props) {
  const [entryText, setEntryText] = useState('');
  const [entryKind, setEntryKind] = useState<'question' | 'clue'>('question');
  const [guessText, setGuessText] = useState('');
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [customChar, setCustomChar] = useState('');

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const iAmSolved = game.solvedIds.includes(snapshot.yourPlayerId);

  const submitEntry = (e: FormEvent) => {
    e.preventDefault();
    if (!entryText.trim()) return;
    playFoley('pop');
    onAction('add_entry', { text: entryText.trim(), kind: entryKind });
    setEntryText('');
  };

  const submitGuess = (e: FormEvent) => {
    e.preventDefault();
    if (!guessText.trim()) return;
    playFoley('flip');
    onAction('guess_identity', { guess: guessText.trim() });
    setGuessText('');
  };

  const saveCustomIdentity = (e: FormEvent) => {
    e.preventDefault();
    if (!editingPlayerId || !customChar.trim()) return;
    playFoley('ding');
    onAction('set_custom_identity', { targetId: editingPlayerId, identity: customChar.trim() });
    setEditingPlayerId(null);
    setCustomChar('');
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Who am I?</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
            {game.phase === 'play' ? 'Figure Out Your Forehead Card' : 'All Identities Revealed!'}
          </h1>
        </div>
        {isHost && (
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() => {
              playFoley('celebrate');
              if (game.phase === 'play') onAction('reveal_all');
              else onNextRound();
            }}
          >
            {game.phase === 'play' ? 'Reveal All' : 'New Characters →'}
          </button>
        )}
      </div>

      {/* Forehead Identity Board */}
      <div className="identity-board">
        {snapshot.players.map((p, idx) => {
          const isMe = p.id === snapshot.yourPlayerId;
          const identity = game.identities[p.id];
          const solved = game.solvedIds.includes(p.id);

          return (
            <div
              key={p.id}
              className={`identity-card ${isMe && !identity ? 'identity-card-self' : ''}`}
            >
              <div className="identity-sticky">{identity ?? '??? (You)'}</div>
              <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={36} />
              <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                {p.name} {isMe ? '(You)' : ''}
              </div>
              {solved && <span className="tag-chip tag-chip-new">SOLVED +3</span>}
              {!isMe && game.phase === 'play' && (
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  style={{ minBlockSize: 28, padding: '2px 10px', fontSize: '0.72rem' }}
                  onClick={() => {
                    setEditingPlayerId(p.id);
                    setCustomChar(identity ?? '');
                  }}
                >
                  Change Name
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Optional Change Friend's Character Inline Box */}
      {editingPlayerId && (
        <form
          onSubmit={saveCustomIdentity}
          className="peach-card anim-pop-in"
          style={{ padding: 14, marginBottom: 14, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
        >
          <strong style={{ fontSize: '0.88rem' }}>
            New character for {snapshot.players.find((p) => p.id === editingPlayerId)?.name}:
          </strong>
          <input
            className="field-input field-input-light"
            style={{ flex: '1 1 180px' }}
            value={customChar}
            onChange={(e) => setCustomChar(e.target.value)}
            maxLength={50}
            autoFocus
          />
          <button type="submit" className="btn btn-orange btn-sm">Save</button>
          <button type="button" className="btn btn-dark btn-sm" onClick={() => setEditingPlayerId(null)}>
            Cancel
          </button>
        </form>
      )}

      {game.phase === 'play' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Add Question or Clue Bar */}
          <form onSubmit={submitEntry} className="peach-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${entryKind === 'question' ? 'btn-orange' : 'btn-dark'}`}
                onClick={() => setEntryKind('question')}
              >
                Ask Question
              </button>
              <button
                type="button"
                className={`btn btn-sm ${entryKind === 'clue' ? 'btn-orange' : 'btn-dark'}`}
                onClick={() => setEntryKind('clue')}
              >
                Give Clue
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <label htmlFor="whoami-entry-input" className="visually-hidden">
                Add a question or clue
              </label>
              <input
                id="whoami-entry-input"
                className="field-input field-input-light"
                style={{ flex: '1 1 200px' }}
                placeholder={
                  entryKind === 'question'
                    ? 'Ask a Yes/No question (e.g. "Am I fictional?")...'
                    : 'Drop a helpful clue for a friend...'
                }
                value={entryText}
                onChange={(e) => setEntryText(e.target.value)}
                maxLength={140}
              />
              <button type="submit" className="btn btn-orange" disabled={!entryText.trim()}>
                Post
              </button>
            </div>
          </form>

          {/* Guess Box */}
          {!iAmSolved && (
            <form onSubmit={submitGuess} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <label htmlFor="whoami-guess-input" className="visually-hidden">
                Guess who you are
              </label>
              <input
                id="whoami-guess-input"
                className="field-input"
                style={{ flex: '1 1 200px' }}
                placeholder="Know who you are? Type your guess..."
                value={guessText}
                onChange={(e) => setGuessText(e.target.value)}
                maxLength={50}
              />
              <button type="submit" className="btn btn-peach" disabled={!guessText.trim()}>
                Guess (+3 pts)
              </button>
            </form>
          )}

          {/* Live Feed with 1-Tap Yes / No */}
          {game.feed.length > 0 && (
            <div className="clue-grid">
              {game.feed.map((item) => (
                <div key={item.id} className="clue-card anim-pop-in">
                  <div className="clue-card-author">
                    {item.authorName} • {item.kind === 'clue' ? '💡 CLUE' : '❓ QUESTION'}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 8 }}>{item.text}</div>
                  {item.kind === 'question' && (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {item.authorId !== snapshot.yourPlayerId ? (
                        <>
                          <button
                            type="button"
                            className={`btn btn-sm ${item.myReply === 'yes' ? 'btn-orange' : 'btn-dark'}`}
                            style={{ minBlockSize: 30, padding: '2px 10px', fontSize: '0.78rem' }}
                            onClick={() => onAction('reply_entry', { entryId: item.id, reply: 'yes' })}
                          >
                            👍 Yes ({item.yesCount})
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${item.myReply === 'no' ? 'btn-orange' : 'btn-dark'}`}
                            style={{ minBlockSize: 30, padding: '2px 10px', fontSize: '0.78rem' }}
                            onClick={() => onAction('reply_entry', { entryId: item.id, reply: 'no' })}
                          >
                            👎 No ({item.noCount})
                          </button>
                        </>
                      ) : (
                        <span style={{ fontSize: '0.8rem', fontWeight: 800 }}>
                          👍 {item.yesCount} Yes • 👎 {item.noCount} No
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
