import { useState } from 'react';
import type { MostLikelyState, RoomSnapshot } from '../../../worker/types';
import { PlayerAvatar } from '../DoodleMascots';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: MostLikelyState;
  frame: number;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onNextRound: (options?: Record<string, unknown>) => void;
}

export function MostLikelyGame({ snapshot, game, frame, onAction, onNextRound }: Props) {
  const [customPrompt, setCustomPrompt] = useState('');
  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);

  const totalVotes = Math.max(
    1,
    Object.values(game.tallies).reduce((acc, n) => acc + n, 0)
  );

  return (
    <div className="game-stage-card anim-pop-in">
      <div className="game-stage-header">
        <div>
          <span className="phase-badge">Most Likely • Round {game.roundNumber}</span>
          <h1 style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
            {game.prompt}
          </h1>
        </div>
      </div>

      {/* PHASE 1: SECRET VOTE */}
      {game.phase === 'vote' && (
        <div>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
            Tap who fits best! Votes stay hidden until everyone locks in ({game.votedIds.length}/
            {snapshot.players.length} voted).
          </p>

          <div className="vote-grid">
            {snapshot.players.map((p, idx) => {
              const picked = game.myVote === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`vote-btn ${picked ? 'vote-btn-picked' : ''}`}
                  onClick={() => {
                    playFoley('pop');
                    onAction('cast_vote', { targetId: p.id });
                  }}
                >
                  <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={42} />
                  <span>{p.name}</span>
                  {picked && <span style={{ fontSize: '0.75rem' }}>✓ Picked</span>}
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
                  onAction('reveal');
                }}
              >
                Reveal Crowd Verdict →
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: BAR RACE REVEAL */}
      {game.phase === 'reveal' && (
        <div>
          <div className="peach-card anim-pop-in" style={{ padding: 18, textAlign: 'center', marginBottom: 16 }}>
            <span className="stamp-badge anim-stamp">CROWNED BY THE ROOM</span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', margin: '10px 0 4px' }}>
              {game.winnerIds
                .map((id) => snapshot.players.find((p) => p.id === id)?.name ?? '')
                .join(' & ') || 'No votes cast'}
            </h2>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              Everyone who matched the majority pick earned +2 pts!
            </div>
          </div>

          <div className="race-list">
            {[...snapshot.players]
              .sort((a, b) => (game.tallies[b.id] ?? 0) - (game.tallies[a.id] ?? 0))
              .map((p, idx) => {
                const count = game.tallies[p.id] ?? 0;
                const pct = Math.round((count / totalVotes) * 100);
                const isChamp = game.winnerIds.includes(p.id);
                return (
                  <div key={p.id} className="race-row">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={30} />
                        <strong>
                          {isChamp ? '👑 ' : ''}
                          {p.name}
                        </strong>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--peach-200)' }}>
                        {count} vote{count === 1 ? '' : 's'} ({pct}%)
                      </span>
                    </div>
                    <div className="race-bar-track">
                      <div className="race-bar-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>

          {isHost && (
            <div style={{ display: 'flex', gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
              <label htmlFor="custom-ml-prompt" className="visually-hidden">
                Optional custom Most Likely prompt
              </label>
              <input
                id="custom-ml-prompt"
                className="field-input"
                style={{ flex: '1 1 220px' }}
                placeholder="Optional: write your own custom prompt for next round..."
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                maxLength={140}
              />
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onNextRound(customPrompt.trim() ? { prompt: customPrompt.trim() } : undefined);
                  setCustomPrompt('');
                }}
              >
                Next Prompt →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
