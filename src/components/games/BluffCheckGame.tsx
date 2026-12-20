import { useState, type FormEvent } from 'react';
import type { BluffCheckState, RoomSnapshot } from '../../../worker/types';
import { BLUFF_STARTER_IDEAS } from '../../data/decks';
import { ComicNumber } from '../ComicNumber';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: BluffCheckState;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onNextRound: () => void;
}

export function BluffCheckGame({ snapshot, game, onAction, onNextRound }: Props) {
  const [s0, setS0] = useState('');
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [lieIdx, setLieIdx] = useState<number>(2);

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const hotSeat = snapshot.players.find((p) => p.id === game.hotSeatId);
  const isHotSeat = game.hotSeatId === snapshot.yourPlayerId;
  const myVote = game.votes[snapshot.yourPlayerId];

  const fillIdea = () => {
    playFoley('pop');
    const idea = BLUFF_STARTER_IDEAS[Math.floor(Math.random() * BLUFF_STARTER_IDEAS.length)];
    const spot = Math.floor(Math.random() * 3);
    const arr = [idea.truths[0], idea.truths[1]];
    arr.splice(spot, 0, idea.bluff);
    setS0(arr[0]);
    setS1(arr[1]);
    setS2(arr[2]);
    setLieIdx(spot);
  };

  const submitStatements = (e: FormEvent) => {
    e.preventDefault();
    if (!s0.trim() || !s1.trim() || !s2.trim()) return;
    playFoley('ding');
    onAction('submit_statements', {
      statements: [s0.trim(), s1.trim(), s2.trim()],
      lieIndex: lieIdx
    });
  };

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Bluff Check • Round {game.roundNumber}</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
            {game.phase === 'compose' && `${hotSeat?.name ?? 'Player'} is Writing 2 Truths & 1 Bluff`}
            {game.phase === 'vote' && `Spot ${hotSeat?.name}'s Bluff!`}
            {game.phase === 'reveal' && 'Cards Flipped — Bluff Revealed!'}
          </h1>
        </div>
        <span className="tag-chip" style={{ padding: '6px 12px', fontSize: '0.82rem' }}>
          Hot Seat: {hotSeat?.name}
        </span>
      </div>

      {/* PHASE 1: COMPOSE */}
      {game.phase === 'compose' && (
        <div className="peach-card" style={{ padding: 20 }}>
          {isHotSeat || isHost ? (
            <form onSubmit={submitStatements} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <strong>Enter 2 true facts and 1 sneaky bluff, then mark which card is the BLUFF:</strong>
                <button type="button" className="btn btn-dark btn-sm" onClick={fillIdea}>
                  🎲 Fill Quick Idea
                </button>
              </div>

              {[
                { idx: 0, val: s0, set: setS0 },
                { idx: 1, val: s1, set: setS1 },
                { idx: 2, val: s2, set: setS2 }
              ].map((item) => (
                <div
                  key={item.idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap'
                  }}
                >
                  <ComicNumber value={item.idx + 1} />
                  <input
                    className="field-input field-input-light"
                    style={{ flex: '1 1 220px' }}
                    placeholder={`Statement #${item.idx + 1}...`}
                    value={item.val}
                    onChange={(e) => item.set(e.target.value)}
                    maxLength={140}
                    required
                  />
                  <button
                    type="button"
                    className={`btn btn-sm ${lieIdx === item.idx ? 'btn-orange' : 'btn-dark'}`}
                    onClick={() => {
                      playFoley('pop');
                      setLieIdx(item.idx);
                    }}
                  >
                    {lieIdx === item.idx ? '★ THIS IS THE BLUFF' : 'Mark as Bluff'}
                  </button>
                </div>
              ))}

              <button type="submit" className="btn btn-orange" style={{ marginTop: 6 }}>
                Deal 3 Cards to the Room →
              </button>
            </form>
          ) : (
            <div style={{ textAlign: 'center', fontWeight: 800 }}>
              {hotSeat?.name} is cooking up 2 truths and 1 bluff... get your detective hat ready!
            </div>
          )}
        </div>
      )}

      {/* PHASE 2 & 3: VOTE / REVEAL */}
      {game.phase !== 'compose' && (
        <div>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
            {game.phase === 'vote'
              ? isHotSeat
                ? `Keep a poker face! (${game.votedIds.length}/${snapshot.players.length - 1} voted)`
                : `Interrogate ${hotSeat?.name} out loud or in chat, then stamp the card you think is the BLUFF!`
              : `Card #${(game.lieIndex ?? 0) + 1} was the sneaky bluff!`}
          </p>

          <div className="bluff-stack">
            {game.statements.map((stmt, idx) => {
              const isLie = game.phase === 'reveal' && game.lieIndex === idx;
              const isTruth = game.phase === 'reveal' && game.lieIndex !== idx;
              const picked = myVote === idx;
              const votersForThis =
                game.phase === 'reveal'
                  ? Object.entries(game.votes)
                      .filter(([, v]) => v === idx)
                      .map(([pid]) => snapshot.players.find((p) => p.id === pid)?.name ?? '')
                  : [];

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={game.phase === 'reveal' || isHotSeat}
                  className={`bluff-option-card anim-pop-in ${picked ? 'is-picked' : ''} ${
                    isLie ? 'is-lie anim-flip' : isTruth ? 'is-truth' : ''
                  }`}
                  onClick={() => {
                    playFoley('pop');
                    onAction('cast_vote', { index: idx });
                  }}
                >
                  <ComicNumber value={idx + 1} />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{stmt}</div>
                    {game.phase === 'reveal' && votersForThis.length > 0 && (
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, marginTop: 4 }}>
                        Called bluff by: {votersForThis.join(', ')}
                      </div>
                    )}
                  </div>
                  <div>
                    {game.phase === 'reveal' ? (
                      <span className="stamp-badge anim-stamp">
                        {isLie ? 'THE BLUFF!' : 'TRUTH'}
                      </span>
                    ) : picked ? (
                      <span className="stamp-badge">YOUR CALL</span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {game.phase === 'vote' && isHost && (
            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onAction('reveal');
                }}
              >
                Flip Cards &amp; Reveal Bluff →
              </button>
            </div>
          )}

          {game.phase === 'reveal' && isHost && (
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onNextRound();
                }}
              >
                Next Hot Seat →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
