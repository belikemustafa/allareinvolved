import { useState } from 'react';
import type { GameId, PlayStyle, RoomSnapshot } from '../../worker/types';
import { GAMES_CATALOG, getGameMeta, type GameMeta } from '../data/games';
import { getInviteLink } from '../net/roomClient';
import { GameMascot, PlayerAvatar } from './DoodleMascots';
import { playFoley } from '../utils/fps24';

interface Props {
  snapshot: RoomSnapshot;
  frame: number;
  onUpdateRoom: (patch: {
    targetPlayers?: number;
    playStyle?: PlayStyle;
    selectedGame?: GameId;
  }) => void;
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
              Send the invite link so friends hop right into this room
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
        {/* Left: Player Roster & Room Settings */}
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
                      {p.isHost ? 'Room Host' : p.isBot ? 'Playful Bot' : p.connected ? 'Ready' : 'Reconnecting...'}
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
                Waiting for friend #{snapshot.players.length + idx + 1} via invite link...
              </li>
            ))}
          </ul>

          {isHost && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                id="add-bot-btn"
                className="btn btn-dark btn-sm"
                disabled={snapshot.players.length >= 12}
                onClick={() => {
                  playFoley('pop');
                  onAddBot();
                }}
              >
                + Add Bot Player (for solo testing or extra seats)
              </button>

              <div>
                <div className="field-label" style={{ marginBottom: 6 }}>
                  Room Play Style
                </div>
                <div className="mode-pills">
                  {(
                    [
                      ['mixed', 'Voice + Text'],
                      ['silent', 'Silent / Text'],
                      ['voice', 'Out Loud']
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className="mode-pill-btn"
                      aria-pressed={snapshot.playStyle === val}
                      onClick={() => onUpdateRoom({ playStyle: val })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right: Game Selector & Start */}
        <section className="surface-panel anim-pop-in" style={{ animationDelay: '60ms' }}>
          <div className="section-head" style={{ marginBottom: 14 }}>
            <div>
              <h2 className="section-title" style={{ fontSize: '1.35rem' }}>
                Choose a Game to Launch
              </h2>
              <p className="section-sub">
                {isHost
                  ? 'Tap any game card, check rules with ?, then launch for the whole room.'
                  : `Host selected ${activeGameMeta.name} — waiting for them to launch!`}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={() => onOpenHelp(activeGameMeta)}
            >
              ? How to Play {activeGameMeta.name}
            </button>
          </div>

          <div className="games-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))' }}>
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
                      <span className="tag-chip">
                        {game.minPlayers}+ players
                      </span>
                    </div>
                    <h3 className="game-tile-name" style={{ fontSize: '1.14rem', marginTop: 8 }}>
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
                      <span className="tag-chip">{selected ? 'Selected' : `${game.minPlayers}–${game.maxPlayers}p`}</span>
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
              Selected: <strong style={{ color: 'var(--peach-200)' }}>{activeGameMeta.name}</strong> (needs{' '}
              {activeGameMeta.minPlayers}+ players)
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
                  : `Launch ${activeGameMeta.name} →`}
              </button>
            ) : (
              <span className="phase-badge">Waiting for Host to Launch...</span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
