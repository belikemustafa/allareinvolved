import { useState, type FormEvent } from 'react';
import type { RoomSnapshot, WhoAmIState } from '../../../worker/types';
import { PlayerAvatar } from '../DoodleMascots';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: WhoAmIState;
  frame: number;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onNextRound: (options?: Record<string, unknown>) => void;
}

export function WhoAmIGame({ snapshot, game, frame, onAction, onNextRound }: Props) {
  const [questionText, setQuestionText] = useState('');
  const [guessText, setGuessText] = useState('');
  const [customIdentity, setCustomIdentity] = useState('');

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const myIndex = snapshot.players.findIndex((p) => p.id === snapshot.yourPlayerId);
  const assignTarget = snapshot.players[(myIndex + 1) % snapshot.players.length];
  const alreadyAssigned = game.customSubmittedIds.includes(snapshot.yourPlayerId);

  const activeTurnId = game.turnOrder[game.currentTurnIndex % game.turnOrder.length];
  const activePlayer = snapshot.players.find((p) => p.id === activeTurnId);
  const isMyTurn = activeTurnId === snapshot.yourPlayerId;
  const iAmSolved = game.solvedIds.includes(snapshot.yourPlayerId);

  const submitCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!customIdentity.trim() || !assignTarget) return;
    playFoley('ding');
    onAction('submit_custom_identity', {
      targetId: assignTarget.id,
      identity: customIdentity.trim()
    });
    setCustomIdentity('');
  };

  const submitQuestion = (e: FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    playFoley('pop');
    onAction('ask_question', { text: questionText.trim(), spoken: false });
    setQuestionText('');
  };

  const submitGuess = (e: FormEvent) => {
    e.preventDefault();
    if (!guessText.trim()) return;
    playFoley('flip');
    onAction('guess_identity', { guess: guessText.trim() });
    setGuessText('');
  };

  const qAnswers = game.currentQuestion ? Object.values(game.currentQuestion.answers) : [];
  const yesCount = qAnswers.filter((a) => a === 'yes').length;
  const noCount = qAnswers.filter((a) => a === 'no').length;
  const maybeCount = qAnswers.filter((a) => a === 'maybe').length;

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Who am I? • {game.assignMode === 'custom' ? 'Custom' : 'Auto'} Deck</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
            {game.phase === 'assign' && 'Secretly Assign an Identity'}
            {game.phase === 'ask' && `${activePlayer?.name ?? 'Player'}'s Turn to Ask`}
            {game.phase === 'reveal' && 'Identity Reveal!'}
          </h1>
        </div>
        {isHost && game.phase === 'ask' && (
          <button type="button" className="btn btn-dark btn-sm" onClick={() => onAction('reveal_all')}>
            Reveal Everyone &amp; End
          </button>
        )}
      </div>

      {/* PHASE: CUSTOM ASSIGN */}
      {game.phase === 'assign' && (
        <div className="peach-card" style={{ padding: 20 }}>
          {!alreadyAssigned && assignTarget ? (
            <form onSubmit={submitCustom} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.2rem' }}>
                Pick a famous person or character for {assignTarget.name}:
              </div>
              <input
                className="field-input field-input-light"
                placeholder="e.g. Batman, Taylor Swift, Shrek, Einstein..."
                value={customIdentity}
                onChange={(e) => setCustomIdentity(e.target.value)}
                maxLength={60}
                required
              />
              <button type="submit" className="btn btn-orange">
                Pin Secret Sticky Note →
              </button>
            </form>
          ) : (
            <div style={{ textAlign: 'center', fontWeight: 800 }}>
              ✓ Identity pinned! Waiting for others ({game.customSubmittedIds.length}/
              {snapshot.players.length})...
            </div>
          )}
          {isHost && (
            <div style={{ marginTop: 12, textAlign: 'right' }}>
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => onAction('force_start_ask')}
              >
                Auto-Fill Remaining &amp; Start
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE: ASK & GUESS */}
      {game.phase !== 'assign' && (
        <>
          <div className="identity-board">
            {snapshot.players.map((p, idx) => {
              const isMe = p.id === snapshot.yourPlayerId;
              const identity = game.identities[p.id];
              const solved = game.solvedIds.includes(p.id);
              const isTurn = game.phase === 'ask' && p.id === activeTurnId;

              return (
                <div
                  key={p.id}
                  className={`identity-card ${isMe && !identity ? 'identity-card-self' : ''}`}
                  style={isTurn ? { outline: '3px solid var(--orange-comic)', outlineOffset: 2 } : undefined}
                >
                  <div className="identity-sticky">
                    {identity ? identity : '??? (Your Mystery)'}
                  </div>
                  <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={36} />
                  <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>
                    {p.name} {isMe ? '(You)' : ''}
                  </div>
                  {solved && <span className="tag-chip tag-chip-new">SOLVED +3</span>}
                  {isTurn && !solved && <span className="tag-chip">ASKING NOW</span>}
                </div>
              );
            })}
          </div>

          {game.phase === 'ask' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Active Question Area */}
              {game.currentQuestion ? (
                <div className="peach-card anim-pop-in" style={{ padding: 18 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase' }}>
                    {activePlayer?.name} asks:
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.35rem', margin: '4px 0 12px' }}>
                    &ldquo;{game.currentQuestion.text}&rdquo;
                  </div>

                  {!isMyTurn && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                      {(['yes', 'no', 'maybe'] as const).map((ans) => (
                        <button
                          key={ans}
                          type="button"
                          className={`btn btn-sm ${
                            game.currentQuestion?.answers[snapshot.yourPlayerId] === ans
                              ? 'btn-orange'
                              : 'btn-dark'
                          }`}
                          onClick={() => {
                            playFoley('pop');
                            onAction('answer_question', { answer: ans });
                          }}
                        >
                          {ans.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                      Votes: Yes ({yesCount}) • No ({noCount}) • Maybe ({maybeCount})
                    </div>
                    {(isMyTurn || isHost) && (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-peach btn-sm"
                          style={{ background: '#a9f0be' }}
                          onClick={() => {
                            playFoley('ding');
                            onAction('resolve_question', { verdict: 'yes' });
                          }}
                        >
                          Verdict: YES (Keep Turn!)
                        </button>
                        <button
                          type="button"
                          className="btn btn-peach btn-sm"
                          style={{ background: '#ffb1aa' }}
                          onClick={() => {
                            playFoley('skip');
                            onAction('resolve_question', { verdict: 'no' });
                          }}
                        >
                          Verdict: NO (Next Player)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : isMyTurn || isHost ? (
                <div className="peach-card" style={{ padding: 18 }}>
                  <div style={{ fontWeight: 800, marginBottom: 8 }}>
                    {isMyTurn ? 'Ask a Yes/No question to narrow down who you are!' : `Control ${activePlayer?.name}'s turn:`}
                  </div>
                  <form onSubmit={submitQuestion} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <label htmlFor="whoami-q-input" className="visually-hidden">
                      Ask a yes or no question
                    </label>
                    <input
                      id="whoami-q-input"
                      className="field-input field-input-light"
                      style={{ flex: '1 1 220px' }}
                      placeholder='e.g. "Am I fictional?" or "Am I alive?"'
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      maxLength={140}
                    />
                    <button type="submit" className="btn btn-orange" disabled={!questionText.trim()}>
                      Ask Question
                    </button>
                    <button
                      type="button"
                      className="btn btn-dark"
                      onClick={() => {
                        playFoley('pop');
                        onAction('ask_question', { text: questionText.trim(), spoken: true });
                        setQuestionText('');
                      }}
                    >
                      Asked Out Loud
                    </button>
                  </form>
                </div>
              ) : (
                <div style={{ padding: 14, borderRadius: 14, background: '#110f0d', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Waiting for {activePlayer?.name} to ask a Yes/No question...
                </div>
              )}

              {/* Final Guess Box */}
              {!iAmSolved && (
                <form
                  onSubmit={submitGuess}
                  style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    padding: 14,
                    borderRadius: 16,
                    background: '#110f0d',
                    border: '1.5px solid var(--border-strong)'
                  }}
                >
                  <label htmlFor="whoami-guess-input" className="visually-hidden">
                    Guess your secret identity
                  </label>
                  <input
                    id="whoami-guess-input"
                    className="field-input"
                    style={{ flex: '1 1 220px' }}
                    placeholder="Ready to guess who you are? Type the name..."
                    value={guessText}
                    onChange={(e) => setGuessText(e.target.value)}
                    maxLength={60}
                  />
                  <button type="submit" className="btn btn-peach" disabled={!guessText.trim()}>
                    Guess My Identity (+3 pts)
                  </button>
                </form>
              )}

              {/* Question Log */}
              {game.questionLog.length > 0 && (
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', margin: '4px 0 8px' }}>
                    Recent Q&amp;A
                  </h2>
                  <div className="clue-grid">
                    {game.questionLog.slice(0, 6).map((q, idx) => (
                      <div key={idx} className="clue-card">
                        <div className="clue-card-author">
                          {q.askerName} • {q.verdict.toUpperCase()}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{q.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {game.phase === 'reveal' && isHost && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onNextRound({ assignMode: 'auto' });
                }}
              >
                New Round (Auto Identities) →
              </button>
              <button
                type="button"
                className="btn btn-dark"
                onClick={() => onNextRound({ assignMode: 'custom' })}
              >
                New Round (Write Custom Identities)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
