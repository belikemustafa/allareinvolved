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
  const [guessText, setGuessText] = useState('');
  const [pickedVote, setPickedVote] = useState<string | null>(null);
  const [nextMode, setNextMode] = useState<'one-word' | 'qa'>(game.mode);
  const [nextCategory, setNextCategory] = useState<string>('Random');

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const activeTurnId = game.turnOrder[game.currentTurnIndex];
  const activePlayer = snapshot.players.find((p) => p.id === activeTurnId);
  const isMyTurn = activeTurnId === snapshot.yourPlayerId;
  const allCluesDone = game.currentTurnIndex >= game.turnOrder.length;
  const amIReady = game.readyIds.includes(snapshot.yourPlayerId);

  const submitClue = (e: FormEvent) => {
    e.preventDefault();
    if (!clueText.trim()) return;
    playFoley('pop');
    onAction('submit_clue', { text: clueText.trim(), spoken: false });
    setClueText('');
  };

  const submitSpokenClue = () => {
    playFoley('pop');
    onAction('submit_clue', { text: clueText.trim(), spoken: true });
    setClueText('');
  };

  const submitGuess = (e: FormEvent) => {
    e.preventDefault();
    playFoley('flip');
    onAction('impostor_guess', { guess: guessText.trim() });
    setGuessText('');
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">
            Impostor • {game.mode === 'qa' ? 'Question & Answer' : 'One-Word'} • Round {game.roundNumber}
          </span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
            {game.phase === 'roles' && 'Step 1: Peek at Your Secret Role'}
            {game.phase === 'clues' && 'Step 2: Give Clues'}
            {game.phase === 'vote' && 'Step 3: Unmask the Impostor'}
            {game.phase === 'impostor-guess' && 'Last Chance: Impostor Guesses the Word!'}
            {game.phase === 'reveal' && (game.winner === 'group' ? 'Group Wins!' : 'Impostor Wins!')}
          </h1>
        </div>
        <span className="tag-chip" style={{ fontSize: '0.84rem', padding: '6px 12px' }}>
          Category: {game.isImpostor && !game.showCategoryHint && game.phase !== 'reveal' ? '???' : game.category}
        </span>
      </div>

      {/* PHASE 1: ROLES */}
      {game.phase === 'roles' && (
        <div>
          <div
            className={`secret-role-card anim-flip ${
              !peeking
                ? 'secret-role-hidden'
                : game.isImpostor
                  ? 'secret-role-impostor'
                  : 'secret-role-civilian'
            }`}
          >
            {!peeking ? (
              <>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--peach-200)' }}>
                  KEEP YOUR SCREEN PRIVATE
                </div>
                <div className="secret-word-big">Tap to Peek Role</div>
                <p style={{ margin: '6px 0 18px', color: 'var(--text-secondary)' }}>
                  Make sure nobody is looking over your shoulder!
                </p>
                <button
                  type="button"
                  id="peek-role-btn"
                  className="btn btn-peach"
                  onClick={() => {
                    playFoley('flip');
                    setPeeking(true);
                  }}
                >
                  Reveal My Role
                </button>
              </>
            ) : game.isImpostor ? (
              <>
                <span className="stamp-badge anim-stamp">YOU ARE THE IMPOSTOR</span>
                <div className="secret-word-big">Blend In!</div>
                <p style={{ margin: '6px 0 16px', fontWeight: 700 }}>
                  You do NOT know the secret word. Listen to everyone&apos;s clues and fake it!
                  {game.showCategoryHint ? ` (Category hint: ${game.category})` : ''}
                </p>
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={() => setPeeking(false)}
                >
                  Hide Card
                </button>
              </>
            ) : (
              <>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase' }}>
                  Secret Word ({game.category})
                </div>
                <div className="secret-word-big">{game.secretWord}</div>
                <p style={{ margin: '6px 0 16px', fontWeight: 600 }}>
                  Give subtle clues so fellow players trust you without giving the word away to the Impostor!
                </p>
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={() => setPeeking(false)}
                >
                  Hide Card
                </button>
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
              Ready: {game.readyIds.length} / {snapshot.players.length} players
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                id="impostor-ready-btn"
                className="btn btn-orange"
                disabled={amIReady}
                onClick={() => {
                  playFoley('ding');
                  onAction('ready');
                }}
              >
                {amIReady ? '✓ Ready — Waiting...' : "I've Seen My Role →"}
              </button>
              {isHost && (
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={() => onAction('begin_clues')}
                >
                  Start Clues Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PHASE 2: CLUES */}
      {game.phase === 'clues' && (
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 12,
              padding: '10px 14px',
              borderRadius: 14,
              background: '#110f0d',
              border: '1.5px solid var(--border-subtle)'
            }}
          >
            <div>
              <strong>Your Secret:</strong>{' '}
              {peeking ? (
                <span style={{ color: 'var(--peach-300)', fontWeight: 800 }}>
                  {game.isImpostor ? 'IMPOSTOR (Fake it!)' : game.secretWord}
                </span>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>Hidden</span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={() => setPeeking((p) => !p)}
            >
              {peeking ? 'Hide Role' : 'Peek Role'}
            </button>
          </div>

          {!allCluesDone && activePlayer ? (
            <div className="peach-card" style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <PlayerAvatar avatar={activePlayer.avatar} frame={frame} size={36} />
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase' }}>
                    {isMyTurn ? 'YOUR TURN TO GIVE A CLUE' : `${activePlayer.name}'S TURN`}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                    {game.mode === 'qa'
                      ? 'Ask a question or give an answer about the word (aloud or typed).'
                      : 'Give ONE word related to the secret word (aloud or typed).'}
                  </div>
                </div>
              </div>

              {(isMyTurn || isHost) && (
                <form onSubmit={submitClue} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <label htmlFor="impostor-clue-input" className="visually-hidden">
                    Enter your clue
                  </label>
                  <input
                    id="impostor-clue-input"
                    className="field-input field-input-light"
                    style={{ flex: '1 1 200px' }}
                    placeholder={
                      game.mode === 'qa'
                        ? 'Type clue or question...'
                        : 'Type one clue word...'
                    }
                    value={clueText}
                    onChange={(e) => setClueText(e.target.value)}
                    maxLength={120}
                  />
                  <button type="submit" className="btn btn-orange" disabled={!clueText.trim()}>
                    Submit Clue
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={submitSpokenClue}
                  >
                    Spoke Out Loud → Next
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="peach-card" style={{ padding: 16, marginBottom: 16, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem' }}>
                Everyone gave a clue! Ready to unmask the Impostor?
              </div>
              {isHost && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    id="impostor-go-vote-btn"
                    className="btn btn-orange"
                    onClick={() => {
                      playFoley('ding');
                      onAction('start_vote');
                    }}
                  >
                    Start Secret Vote →
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={() => onAction('another_clue_round')}
                  >
                    Do Another Clue Round
                  </button>
                </div>
              )}
            </div>
          )}

          {game.clues.length > 0 && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', margin: '0 0 8px' }}>
                Clue Board ({game.clues.length})
              </h2>
              <div className="clue-grid">
                {game.clues.map((c, idx) => (
                  <div key={`${c.playerId}-${idx}`} className="clue-card anim-pop-in">
                    <div className="clue-card-author">{c.playerName}</div>
                    <div className="clue-card-text">{c.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isHost && !allCluesDone && (
            <div style={{ marginTop: 14, textAlign: 'right' }}>
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => onAction('start_vote')}
              >
                Skip Straight to Voting →
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 3: VOTE */}
      {game.phase === 'vote' && (
        <div>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
            Discuss out loud or in chat, then tap who you think is faking it! ({game.voteCount}/
            {snapshot.players.length} votes locked)
          </p>

          <div className="vote-grid">
            {snapshot.players.map((p, idx) => {
              const selected = pickedVote === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`vote-btn ${selected ? 'vote-btn-picked' : ''}`}
                  onClick={() => {
                    playFoley('pop');
                    setPickedVote(p.id);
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
                id="tally-votes-btn"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('flip');
                  onAction('tally_votes');
                }}
              >
                Tally Votes Now →
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 4: CAUGHT IMPOSTOR LAST-CHANCE GUESS */}
      {game.phase === 'impostor-guess' && (
        <div className="peach-card anim-pop-in" style={{ padding: 22, textAlign: 'center' }}>
          <span className="stamp-badge anim-stamp">UNMASKED!</span>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', margin: '12px 0 6px' }}>
            {snapshot.players.find((p) => p.id === game.accusedId)?.name ?? 'The Impostor'} was caught!
          </h2>
          <p style={{ margin: '0 0 16px', fontWeight: 600 }}>
            One last lifeline: if the Impostor guesses the exact secret word right now, they steal the win!
          </p>

          {game.accusedId === snapshot.yourPlayerId || isHost ? (
            <form onSubmit={submitGuess} style={{ display: 'flex', gap: 8, maxWidth: 420, margin: '0 auto', flexWrap: 'wrap' }}>
              <label htmlFor="impostor-last-guess" className="visually-hidden">
                Impostor word guess
              </label>
              <input
                id="impostor-last-guess"
                className="field-input field-input-light"
                style={{ flex: 1 }}
                placeholder="Guess the secret word..."
                value={guessText}
                onChange={(e) => setGuessText(e.target.value)}
              />
              <button type="submit" className="btn btn-orange">
                Lock Guess
              </button>
            </form>
          ) : (
            <div style={{ fontWeight: 800 }}>Waiting for the Impostor&apos;s final guess...</div>
          )}
        </div>
      )}

      {/* PHASE 5: REVEAL */}
      {game.phase === 'reveal' && (
        <div className="peach-card anim-flip" style={{ padding: 24, textAlign: 'center' }}>
          <span className="stamp-badge anim-stamp">
            {game.winner === 'group' ? 'GROUP VICTORY' : 'IMPOSTOR VICTORY'}
          </span>
          <div className="secret-word-big" style={{ marginTop: 12 }}>
            {game.secretWord}
          </div>
          <p style={{ fontWeight: 700, margin: '4px 0 14px' }}>{game.winReason}</p>
          <div style={{ fontWeight: 800, marginBottom: 16 }}>
            Impostor(s):{' '}
            {game.impostorIds
              .map((id) => snapshot.players.find((p) => p.id === id)?.name ?? 'Unknown')
              .join(', ')}
            {game.impostorGuess ? ` • Final Guess: "${game.impostorGuess}"` : ''}
          </div>

          {isHost && (
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 12 }}>
              <select
                aria-label="Next round mode"
                className="field-select"
                style={{ width: 'auto' }}
                value={nextMode}
                onChange={(e) => setNextMode(e.target.value as 'one-word' | 'qa')}
              >
                <option value="one-word">One-Word Mode</option>
                <option value="qa">Question-Answer Mode</option>
              </select>
              <select
                aria-label="Next round category"
                className="field-select"
                style={{ width: 'auto' }}
                value={nextCategory}
                onChange={(e) => setNextCategory(e.target.value)}
              >
                <option value="Random">Random Category</option>
                {Object.keys(IMPOSTOR_DECKS).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onNextRound({
                    mode: nextMode,
                    category: nextCategory === 'Random' ? undefined : nextCategory
                  });
                }}
              >
                Play Another Round →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
