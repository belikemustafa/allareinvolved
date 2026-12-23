import { useState, type FormEvent } from 'react';
import type { RoomSnapshot, WhoAmIState } from '../../../worker/types';
import { WHO_AM_I_IDENTITIES } from '../../data/decks';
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

  // Host custom assignment drafts (for every player except the starter)
  const [otherDrafts, setOtherDrafts] = useState<Record<string, string>>({});
  // Random friend's draft for the starter's forehead
  const [starterDraft, setStarterDraft] = useState('');

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const isStarter = game.starterId === snapshot.yourPlayerId;
  const isHostAssigner = game.hostAssignerId === snapshot.yourPlayerId;
  const starter = snapshot.players.find((p) => p.id === game.starterId);
  const hostAssigner = snapshot.players.find((p) => p.id === game.hostAssignerId);
  const otherPlayers = snapshot.players.filter((p) => p.id !== game.starterId);
  const iAmSolved = game.solvedIds.includes(snapshot.yourPlayerId);

  const submitOtherIdentities = (e: FormEvent) => {
    e.preventDefault();
    const cleaned: Record<string, string> = {};
    for (const p of otherPlayers) {
      const val = (otherDrafts[p.id] ?? '').trim();
      if (!val) return;
      cleaned[p.id] = val;
    }
    playFoley('ding');
    onAction('submit_other_identities', { identities: cleaned });
  };

  const randomFillOthers = () => {
    playFoley('pop');
    const pool = [...WHO_AM_I_IDENTITIES].sort(() => Math.random() - 0.5);
    const next: Record<string, string> = {};
    otherPlayers.forEach((p, idx) => {
      next[p.id] = pool[idx % pool.length];
    });
    setOtherDrafts(next);
  };

  const submitStarterIdentity = (e: FormEvent) => {
    e.preventDefault();
    if (!starterDraft.trim()) return;
    playFoley('ding');
    onAction('submit_starter_identity', { identity: starterDraft.trim() });
    setStarterDraft('');
  };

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

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Who am I?</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
            {game.phase === 'choose-mode' && 'How Should Names Be Picked?'}
            {game.phase === 'assign' && 'Write Secret Forehead Names'}
            {game.phase === 'play' && 'Figure Out Your Forehead Card'}
            {game.phase === 'reveal' && 'All Identities Revealed!'}
          </h1>
        </div>
        {(isHost || isStarter) && (game.phase === 'play' || game.phase === 'reveal') && (
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() => {
              playFoley('celebrate');
              if (game.phase === 'play') onAction('reveal_all');
              else onNextRound();
            }}
          >
            {game.phase === 'play' ? 'Reveal All' : 'New Round →'}
          </button>
        )}
      </div>

      {/* PHASE 1: CHOOSE COMPUTER OR HOST-TYPED NAMES */}
      {game.phase === 'choose-mode' && (
        <div className="peach-card anim-pop-in" style={{ padding: 22 }}>
          <h2 style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
            Pick how everyone gets the name on their head:
          </h2>
          <p style={{ margin: '0 0 18px', fontWeight: 600, fontSize: '0.94rem' }}>
            Choose automatic famous characters, or let <strong>{starter?.name ?? 'the host'}</strong>{' '}
            type everyone&apos;s name (while one random friend secretly types{' '}
            <strong>{starter?.name ?? 'the host'}&apos;s</strong> name!).
          </p>

          {isStarter || isHost ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <button
                type="button"
                id="whoami-mode-computer"
                className="btn btn-orange"
                style={{ minBlockSize: 58 }}
                onClick={() => {
                  playFoley('ding');
                  onAction('choose_assign_mode', { mode: 'computer' });
                }}
              >
                🤖 Computer Generates Names
              </button>
              <button
                type="button"
                id="whoami-mode-host"
                className="btn btn-dark"
                style={{ minBlockSize: 58 }}
                onClick={() => {
                  playFoley('pop');
                  onAction('choose_assign_mode', { mode: 'host' });
                }}
              >
                ✍️ Host Types Names
              </button>
            </div>
          ) : (
            <div style={{ fontWeight: 800, textAlign: 'center' }}>
              Waiting for {starter?.name ?? 'the host'} to choose Computer or Custom names...
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: HOST TYPES OTHERS + RANDOM FRIEND TYPES HOST */}
      {game.phase === 'assign' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {isStarter ? (
            <div className="peach-card anim-pop-in" style={{ padding: 20 }}>
              {!game.hostSubmittedOthers ? (
                <form onSubmit={submitOtherIdentities} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <strong>Type the secret name for every other player&apos;s head:</strong>
                    <button type="button" className="btn btn-dark btn-sm" onClick={randomFillOthers}>
                      🎲 Random Ideas
                    </button>
                  </div>

                  {otherPlayers.map((p, idx) => (
                    <div
                      key={p.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 120 }}>
                        <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={32} />
                        <strong>{p.name}</strong>
                      </div>
                      <input
                        id={`whoami-assign-${p.id}`}
                        className="field-input field-input-light"
                        style={{ flex: '1 1 200px' }}
                        placeholder={`Who is on ${p.name}'s head?`}
                        value={otherDrafts[p.id] ?? ''}
                        onChange={(e) =>
                          setOtherDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        maxLength={50}
                        required
                      />
                    </div>
                  ))}

                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#4c3a2b' }}>
                    Meanwhile, <strong>{hostAssigner?.name ?? 'a random friend'}</strong> is secretly
                    picking the name on YOUR head!
                  </div>

                  <button type="submit" id="whoami-submit-others-btn" className="btn btn-orange">
                    Lock In Names →
                  </button>
                </form>
              ) : (
                <div style={{ textAlign: 'center', fontWeight: 800 }}>
                  ✓ You locked in everyone&apos;s names! Waiting for{' '}
                  <strong>{hostAssigner?.name ?? 'your random friend'}</strong> to lock in yours...
                </div>
              )}
            </div>
          ) : isHostAssigner ? (
            <div className="peach-card anim-pop-in" style={{ padding: 20 }}>
              {!game.hostIdentitySubmitted ? (
                <form onSubmit={submitStarterIdentity} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <span className="stamp-badge anim-stamp" style={{ alignSelf: 'flex-start' }}>
                    RANDOMLY CHOSEN!
                  </span>
                  <strong>
                    Type the secret character on {starter?.name ?? 'the host'}&apos;s forehead:
                  </strong>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      id="whoami-assign-starter-input"
                      className="field-input field-input-light"
                      style={{ flex: '1 1 200px' }}
                      placeholder="e.g. Spider-Man, Taylor Swift, Shrek..."
                      value={starterDraft}
                      onChange={(e) => setStarterDraft(e.target.value)}
                      maxLength={50}
                      autoFocus
                      required
                    />
                    <button type="submit" className="btn btn-orange" disabled={!starterDraft.trim()}>
                      Lock In →
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ textAlign: 'center', fontWeight: 800 }}>
                  ✓ You locked in {starter?.name}&apos;s secret name! Waiting for {starter?.name} to
                  finish the other names...
                </div>
              )}
            </div>
          ) : (
            <div className="peach-card anim-pop-in" style={{ padding: 20, textAlign: 'center', fontWeight: 800 }}>
              {starter?.name} is typing names for everyone, and {hostAssigner?.name} is secretly
              picking {starter?.name}&apos;s name...
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', fontSize: '0.86rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
            <span>
              {game.hostSubmittedOthers ? '✓' : '⏳'} {starter?.name} typing others
            </span>
            <span>•</span>
            <span>
              {game.hostIdentitySubmitted ? '✓' : '⏳'} {hostAssigner?.name} typing {starter?.name}&apos;s name
            </span>
          </div>
        </div>
      )}

      {/* PHASE 3 & 4: PLAY / REVEAL */}
      {(game.phase === 'play' || game.phase === 'reveal') && (
        <>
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
                </div>
              );
            })}
          </div>

          {game.phase === 'play' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
        </>
      )}
    </div>
  );
}
