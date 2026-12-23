import { useState, type FormEvent } from 'react';
import type { MostLikelyPack, MostLikelyState, RoomSnapshot } from '../../../worker/types';
import { PlayerAvatar } from '../DoodleMascots';
import { playFoley } from '../../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  game: MostLikelyState;
  frame: number;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onRequestUltraSpicy: (afterUnlock: () => void) => void;
}

const PACKS: { id: MostLikelyPack; label: string; lockedLabel?: string }[] = [
  { id: 'mix', label: '🎲 Mix' },
  { id: 'chill', label: '😎 Chill' },
  { id: 'spicy', label: '🔥 Spicy' },
  { id: 'movies', label: '🎬 Famous Movies' },
  { id: 'ultra-spicy', label: '🔞 Ultra Spicy', lockedLabel: '🔒 Ultra Spicy (18+)' }
];

export function MostLikelyGame({
  snapshot,
  game,
  frame,
  onAction,
  onRequestUltraSpicy
}: Props) {
  const [customText, setCustomText] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);

  const totalVotes = Math.max(
    1,
    Object.values(game.tallies).reduce((acc, n) => acc + n, 0)
  );

  const selectPack = (packId: MostLikelyPack) => {
    playFoley('pop');
    if (packId === 'ultra-spicy' && !snapshot.ultraSpicyUnlocked) {
      onRequestUltraSpicy(() => onAction('set_pack', { pack: 'ultra-spicy' }));
      return;
    }
    onAction('set_pack', { pack: packId });
  };

  const submitCustom = (playNow: boolean, e?: FormEvent) => {
    e?.preventDefault();
    const clean = customText.trim();
    if (clean.length < 3) return;
    playFoley('ding');
    onAction('add_question', { text: clean, playNow });
    setCustomText('');
    setShowAddForm(false);
  };

  const cardBg =
    game.tag === 'ultra-spicy'
      ? '#ff9885'
      : game.tag === 'spicy'
        ? '#ffb399'
        : game.tag === 'movies'
          ? '#ffd97d'
          : 'var(--card-mostlikely)';

  return (
    <div className="game-stage-card anim-pop-in">
      {/* Top Bar: Pack Switcher + Add Question */}
      <div className="game-stage-header" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {PACKS.map((p) => {
            const isUltra = p.id === 'ultra-spicy';
            const label =
              isUltra && !snapshot.ultraSpicyUnlocked ? p.lockedLabel : p.label;
            return (
              <button
                key={p.id}
                type="button"
                id={`ml-pack-${p.id}`}
                className={`btn btn-sm ${game.pack === p.id ? 'btn-orange' : 'btn-dark'}`}
                onClick={() => selectPack(p.id)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          id="ml-toggle-add-btn"
          className="btn btn-peach btn-sm"
          onClick={() => {
            playFoley('pop');
            setShowAddForm((v) => !v);
          }}
        >
          {showAddForm ? 'Close' : '+ Add Question'}
          {game.customQueueCount > 0 ? ` (${game.customQueueCount})` : ''}
        </button>
      </div>

      {/* Add Your Own Question Drawer */}
      {showAddForm && (
        <form
          onSubmit={(e) => submitCustom(true, e)}
          className="peach-card anim-pop-in"
          style={{ padding: 14, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <label htmlFor="ml-custom-q" style={{ fontWeight: 800, fontSize: '0.9rem' }}>
            Write your own question for the group:
          </label>
          <input
            id="ml-custom-q"
            className="field-input field-input-light"
            placeholder='e.g. "Who is most likely to..."'
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            maxLength={160}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-orange btn-sm" disabled={customText.trim().length < 3}>
              Ask Right Now
            </button>
            <button
              type="button"
              className="btn btn-dark btn-sm"
              disabled={customText.trim().length < 3}
              onClick={() => submitCustom(false)}
            >
              Add to Queue
            </button>
          </div>
        </form>
      )}

      {/* Big Prompt Card */}
      <div
        className="peach-card anim-pop-in"
        style={{
          padding: '22px 20px',
          marginBottom: 18,
          background: cardBg,
          textAlign: 'center'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <span className="tag-chip">Round {game.roundNumber}</span>
          {game.tag === 'ultra-spicy' && (
            <span className="tag-chip tag-chip-new">🔞 18+ ULTRA SPICY</span>
          )}
          {game.tag === 'spicy' && <span className="tag-chip tag-chip-new">🔥 SPICY</span>}
          {game.tag === 'movies' && <span className="tag-chip">🎬 FAMOUS MOVIES</span>}
          {game.addedBy && <span className="tag-chip">✍️ Added by {game.addedBy}</span>}
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.4rem, 3.2vw, 2rem)',
            lineHeight: 1.15,
            color: 'var(--ink-dark)'
          }}
        >
          {game.prompt}
        </h1>
      </div>

      {/* PHASE 1: TAP TO VOTE */}
      {game.phase === 'vote' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 700, fontSize: '0.92rem' }}>
              Tap who fits best ({game.votedIds.length}/{snapshot.players.length} voted)
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                playFoley('pop');
                onAction('next_prompt');
              }}
            >
              Skip Question ↻
            </button>
          </div>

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
                  <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={44} />
                  <span>{p.name}</span>
                  {picked && <span style={{ fontSize: '0.75rem' }}>✓ Voted</span>}
                </button>
              );
            })}
          </div>

          {isHost && (
            <div style={{ textAlign: 'right', marginTop: 14 }}>
              <button
                type="button"
                id="ml-reveal-btn"
                className="btn btn-orange"
                onClick={() => {
                  playFoley('celebrate');
                  onAction('reveal');
                }}
              >
                Reveal Votes →
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: BAR RACE REVEAL */}
      {game.phase === 'reveal' && (
        <div>
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <span className="stamp-badge anim-stamp">
              👑{' '}
              {game.winnerIds
                .map((id) => snapshot.players.find((p) => p.id === id)?.name ?? '')
                .join(' & ') || 'No Votes'}
            </span>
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

          <div style={{ textAlign: 'center', marginTop: 18 }}>
            <button
              type="button"
              id="ml-next-btn"
              className="btn btn-orange"
              onClick={() => {
                playFoley('pop');
                onAction('next_prompt');
              }}
            >
              Next Question →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
