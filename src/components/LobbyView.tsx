import { useState } from 'react';
import type { GameId, RoomSnapshot } from '../../worker/types';
import { GAMES_CATALOG, getGameMeta, type GameMeta } from '../data/games';
import { getInviteLink } from '../net/roomClient';
import { GameMascot, PlayerAvatar } from './DoodleMascots';
import { playFoley } from '../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  frame: number;
  onUpdateRoom: (patch: { targetPlayers?: number; selectedGame?: GameId }) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartGame: (gameId: GameId) => void;
  onOpenInvite: () => void;
  onOpenHelp: (game: GameMeta) => void;
  onLeave: () => void;
  onToast: (msg: string) => void;
}

export function LobbyView({
  snapshot,
  frame,
  onUpdateRoom,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onOpenInvite,
  onOpenHelp,
  onLeave,
  onToast
}: Props) {
  const [copiedInline, setCopiedInline] = useState(false);
  const me = snapshot.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);
  const activeGameMeta = getGameMeta(snapshot.selectedGame);
  const openSlots = Math.max(0, snapshot.targetPlayers - snapshot.players.length);

  const quickCopyInvite = async () => {
    const link = getInviteLink(snapshot.roomCode);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Fallback
    }
    playFoley('ding');
    setCopiedInline(true);
    onToast('Invite link copied — send it to your friends!');
    window.setTimeout(() => setCopiedInline(false), 1800);
  };

  return (
    <div>
      {/* Top Room Invite Banner */}
      <div className="room-banner anim-pop-in">
        <div className="room-code-block">
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Room Code
            </div>
            <div className="room-code-pill">{snapshot.roomCode}</div>
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
              {snapshot.players.length} / {snapshot.targetPlayers} Players Joined
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Share the link so friends hop straight into your room
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            id="copy-invite-btn"
            className="btn btn-peach btn-sm"
            onClick={quickCopyInvite}
          >
            {copiedInline ? '✓ Link Copied!' : 'Copy Invite Link'}
          </button>
          <button
            type="button"
            id="open-qr-btn"
            className="btn btn-dark btn-sm"
            onClick={() => {
              playFoley('flip');
              onOpenInvite();
            }}
          >
            QR Code &amp; Share
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>

      <div className="lobby-layout">
        {/* Left: Player Roster */}
        <section className="surface-panel anim-pop-in">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              marginBottom: 14
            }}
          >
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
              Players
            </h1>
            {isHost && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  aria-label="Decrease target players"
                  disabled={snapshot.targetPlayers <= Math.max(2, snapshot.players.length)}
                  onClick={() =>
                    onUpdateRoom({ targetPlayers: Math.max(2, snapshot.targetPlayers - 1) })
                  }
                >
                  −
                </button>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 700 }}>
                  {snapshot.targetPlayers} seats
                </span>
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  aria-label="Increase target players"
                  disabled={snapshot.targetPlayers >= 12}
                  onClick={() =>
                    onUpdateRoom({ targetPlayers: Math.min(12, snapshot.targetPlayers + 1) })
                  }
                >
                  +
                </button>
              </div>
            )}
          </div>

          <ul className="players-roster">
            {snapshot.players.map((p, idx) => (
              <li
                key={p.id}
                className={`player-row ${p.id === snapshot.yourPlayerId ? 'player-row-me' : ''}`}
              >
                <div className="player-row-left">
                  <div className="player-avatar-chip anim-mascot-boil" style={{ animationDelay: `${idx * 90}ms` }}>
                    <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={30} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="player-name">
                      {p.name} {p.id === snapshot.yourPlayerId ? '(You)' : ''}
                    </div>
                    <div className="player-meta">
                      {p.isHost ? 'Host' : p.isBot ? 'Bot' : p.connected ? 'Ready' : 'Reconnecting...'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="player-score-pill">{p.score} pts</span>
                  {isHost && p.isBot && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove bot ${p.name}`}
                      onClick={() => onRemoveBot(p.id)}
                    >
                      ×
                    </button>
                  )}
                </div>
              </li>
            ))}

            {Array.from({ length: openSlots }).map((_, idx) => (
              <li key={`open-${idx}`} className="player-row slot-empty">
                Waiting for friend #{snapshot.players.length + idx + 1}...
              </li>
            ))}
          </ul>

          {isHost && (
            <div style={{ marginTop: 14 }}>
              <button
                type="button"
                id="add-bot-btn"
                className="btn btn-dark btn-sm"
                style={{ width: '100%' }}
                disabled={snapshot.players.length >= 12}
                onClick={() => {
                  playFoley('pop');
                  onAddBot();
                }}
              >
                + Add Bot Player
              </button>
            </div>
          )}
        </section>

        {/* Right: 4-Game Launcher */}
        <section className="surface-panel anim-pop-in" style={{ animationDelay: '60ms' }}>
          <div className="section-head" style={{ marginBottom: 14 }}>
            <div>
              <h2 className="section-title" style={{ fontSize: '1.35rem' }}>
                Pick a Game &amp; Play
              </h2>
              <p className="section-sub">
                {isHost
                  ? 'Tap any game and launch — switch anytime.'
                  : `Host picked ${activeGameMeta.name} — starting soon!`}
              </p>
            </div>
          </div>

          <div className="games-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
            {GAMES_CATALOG.map((game, idx) => {
              const selected = snapshot.selectedGame === game.id;
              return (
                <article
                  key={game.id}
                  className={`game-tile ${selected ? 'game-tile-selected' : ''}`}
                  style={{ background: game.cardColorVar, padding: 14 }}
                >
                  <div>
                    <div className="game-tile-top">
                      <div className="game-tile-mascot" style={{ width: 50, height: 50 }}>
                        <GameMascot gameId={game.id} frame={frame + idx} size={38} />
                      </div>
                      <span className={`tag-chip ${game.badge?.includes('Spicy') ? 'tag-chip-new' : ''}`}>
                        {game.badge ?? `${game.minPlayers}+ players`}
                      </span>
                    </div>
                    <h3 className="game-tile-name" style={{ fontSize: '1.16rem', marginTop: 8 }}>
                      {game.name}
                    </h3>
                    <p className="game-tile-tagline" style={{ fontSize: '0.82rem' }}>
                      {game.tagline}
                    </p>
                  </div>

                  <div className="game-tile-footer">
                    {isHost ? (
                      <button
                        type="button"
                        className="tile-play-btn"
                        onClick={() => {
                          playFoley('pop');
                          onUpdateRoom({ selectedGame: game.id });
                        }}
                      >
                        {selected ? '✓ Selected' : 'Select'}
                      </button>
                    ) : (
                      <span className="tag-chip">{selected ? 'Selected' : `${game.minPlayers}+ players`}</span>
                    )}
                    <button
                      type="button"
                      className="tile-help-btn"
                      aria-label={`How to play ${game.name}`}
                      onClick={() => {
                        playFoley('flip');
                        onOpenHelp(game);
                      }}
                    >
                      ?
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Ready: <strong style={{ color: 'var(--peach-200)' }}>{activeGameMeta.name}</strong>
            </div>
            {isHost ? (
              <button
                type="button"
                id="launch-game-btn"
                className="btn btn-orange"
                disabled={snapshot.players.length < activeGameMeta.minPlayers}
                onClick={() => {
                  playFoley('celebrate');
                  onStartGame(snapshot.selectedGame);
                }}
              >
                {snapshot.players.length < activeGameMeta.minPlayers
                  ? `Need ${activeGameMeta.minPlayers - snapshot.players.length} more player(s)`
                  : `Play ${activeGameMeta.name} →`}
              </button>
            ) : (
              <span className="phase-badge">Waiting for Host...</span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
