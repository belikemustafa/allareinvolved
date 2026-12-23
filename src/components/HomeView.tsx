import { useState, type FormEvent } from 'react';
import type { AvatarId, GameId } from '../../worker/types';
import { ALL_AVATARS } from '../data/decks';
import { GAMES_CATALOG, type GameMeta } from '../data/games';
import { GameMascot, PlayerAvatar } from './DoodleMascots';
import { playFoley } from '../utils/fps24';

interface Props {
  initialRoomCode: string;
  defaultName: string;
  defaultAvatar: AvatarId;
  frame: number;
  busy: boolean;
  onCreateRoom: (opts: {
    name: string;
    avatar: AvatarId;
    targetPlayers: number;
    selectedGame: GameId;
  }) => void;
  onJoinRoom: (opts: { roomCode: string; name: string; avatar: AvatarId }) => void;
  onOpenHelp: (game: GameMeta) => void;
}

export function HomeView({
  initialRoomCode,
  defaultName,
  defaultAvatar,
  frame,
  busy,
  onCreateRoom,
  onJoinRoom,
  onOpenHelp
}: Props) {
  const [tab, setTab] = useState<'host' | 'join'>(initialRoomCode ? 'join' : 'host');
  const [name, setName] = useState(defaultName);
  const [avatarIdx, setAvatarIdx] = useState(Math.max(0, ALL_AVATARS.indexOf(defaultAvatar)));
  const [targetPlayers, setTargetPlayers] = useState(4);
  const [selectedGame, setSelectedGame] = useState<GameId>('most-likely');
  const [joinCode, setJoinCode] = useState(initialRoomCode);

  const avatar = ALL_AVATARS[avatarIdx % ALL_AVATARS.length];

  const cycleAvatar = () => {
    playFoley('pop');
    setAvatarIdx((i) => (i + 1) % ALL_AVATARS.length);
  };

  const handleHostSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Player 1';
    playFoley('ding');
    onCreateRoom({
      name: cleanName,
      avatar,
      targetPlayers,
      selectedGame
    });
  };

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    const cleanName = name.trim() || 'Friend';
    playFoley('ding');
    onJoinRoom({ roomCode: code, name: cleanName, avatar });
  };

  return (
    <div>
      <section className="home-grid">
        {/* Left: Animated 24fps Studio Hero */}
        <div className="hero-stage anim-pop-in">
          <div className="hero-kicker">
            <span>4 SIMPLE PARTY GAMES</span>
            <span>•</span>
            <span>24 FPS HAND-ANIMATED</span>
          </div>
          <h1 className="hero-heading">
            Everyone in. <em>Zero complicated rules.</em>
          </h1>
          <p className="hero-copy">
            Pick how many friends are playing, send one invite link, and jump straight into{' '}
            <strong>Most Likely</strong> (with Chill &amp; Naughty 🔥 decks),{' '}
            <strong>Impostor</strong>, <strong>Tilt It</strong>, and <strong>Who am I?</strong> —
            plus add your own custom questions &amp; clues anytime.
          </p>

          <div className="hero-cast-strip" aria-label="Animated game mascots">
            {GAMES_CATALOG.map((g, idx) => (
              <button
                key={g.id}
                type="button"
                className="hero-cast-member"
                onClick={() => {
                  playFoley('pop');
                  setSelectedGame(g.id);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 4
                }}
                aria-label={`Select ${g.name}`}
              >
                <div
                  className="anim-mascot-boil"
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 15,
                    background: g.cardColorVar,
                    border: selectedGame === g.id ? '3px solid #fbf6f0' : '2px solid #14110f',
                    display: 'grid',
                    placeItems: 'center',
                    animationDelay: `${idx * 83}ms`
                  }}
                >
                  <GameMascot gameId={g.id} frame={frame + idx} size={40} />
                </div>
                <span className="hero-cast-tag">{g.name}</span>
              </button>
            ))}
          </div>

          <div className="film-strip-bar" aria-hidden="true">
            <div className="film-sprockets-track" />
          </div>
        </div>

        {/* Right: Host / Join Card */}
        <div className="setup-card anim-pop-in" style={{ animationDelay: '60ms' }}>
          <div className="segmented-tabs" role="tablist" aria-label="Start or join a game room">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'host'}
              className="segmented-tab"
              onClick={() => {
                playFoley('pop');
                setTab('host');
              }}
            >
              Host a Room
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'join'}
              className="segmented-tab"
              onClick={() => {
                playFoley('pop');
                setTab('join');
              }}
            >
              Join with Code
            </button>
          </div>

          {tab === 'host' ? (
            <form onSubmit={handleHostSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <div className="avatar-picker-row">
                <button
                  type="button"
                  className="avatar-preview-btn anim-mascot-boil"
                  onClick={cycleAvatar}
                  aria-label="Change avatar"
                >
                  <PlayerAvatar avatar={avatar} frame={frame} size={42} />
                </button>
                <div className="field-group" style={{ flex: 1 }}>
                  <label htmlFor="host-name-input" className="field-label">
                    Your Name (tap avatar to switch)
                  </label>
                  <input
                    id="host-name-input"
                    className="field-input"
                    placeholder="e.g. Mustafa"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={22}
                    required
                  />
                </div>
              </div>

              <div className="field-group">
                <span className="field-label" id="player-count-label">
                  How many people are playing?
                </span>
                <div className="player-count-box" role="group" aria-labelledby="player-count-label">
                  <div className="player-count-row">
                    <button
                      type="button"
                      className="btn btn-dark btn-icon"
                      aria-label="Decrease player count"
                      disabled={targetPlayers <= 2}
                      onClick={() => {
                        playFoley('pop');
                        setTargetPlayers((n) => Math.max(2, n - 1));
                      }}
                    >
                      −
                    </button>
                    <div className="player-count-num">
                      {targetPlayers}
                      <span>Players</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-dark btn-icon"
                      aria-label="Increase player count"
                      disabled={targetPlayers >= 12}
                      onClick={() => {
                        playFoley('pop');
                        setTargetPlayers((n) => Math.min(12, n + 1));
                      }}
                    >
                      +
                    </button>
                  </div>

                  <div className="crowd-dots-preview" aria-hidden="true">
                    {Array.from({ length: targetPlayers }).map((_, idx) => (
                      <div
                        key={idx}
                        className="crowd-mini-pip anim-pop-in"
                        style={{ animationDelay: `${idx * 25}ms` }}
                      >
                        <PlayerAvatar
                          avatar={ALL_AVATARS[(avatarIdx + idx) % ALL_AVATARS.length]}
                          frame={frame + idx}
                          size={20}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                id="create-room-btn"
                className="btn btn-orange"
                disabled={busy}
                style={{ width: '100%', fontSize: '1.02rem' }}
              >
                {busy
                  ? 'Opening Room...'
                  : `Create Room & Invite Friends (${GAMES_CATALOG.find((g) => g.id === selectedGame)?.name})`}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <div className="avatar-picker-row">
                <button
                  type="button"
                  className="avatar-preview-btn anim-mascot-boil"
                  onClick={cycleAvatar}
                  aria-label="Change avatar"
                >
                  <PlayerAvatar avatar={avatar} frame={frame} size={42} />
                </button>
                <div className="field-group" style={{ flex: 1 }}>
                  <label htmlFor="join-name-input" className="field-label">
                    Your Name
                  </label>
                  <input
                    id="join-name-input"
                    className="field-input"
                    placeholder="e.g. Alex"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={22}
                    required
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="join-code-input" className="field-label">
                  Room Code
                </label>
                <input
                  id="join-code-input"
                  className="field-input"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.12em',
                    fontSize: '1.15rem'
                  }}
                  placeholder="e.g. PEACH42"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={12}
                  required
                />
              </div>

              <button
                type="submit"
                id="join-room-btn"
                className="btn btn-peach"
                disabled={busy || !joinCode.trim()}
                style={{ width: '100%', fontSize: '1.02rem' }}
              >
                {busy ? 'Joining...' : 'Join Game Room'}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* 4 Game Cards Showcase */}
      <section aria-labelledby="games-catalog-heading">
        <div className="section-head">
          <div>
            <h2 id="games-catalog-heading" className="section-title">
              Pick a Game
            </h2>
            <p className="section-sub">
              Switch between all 4 games inside your room anytime.
            </p>
          </div>
          <span className="phase-badge">4 Party Games</span>
        </div>

        <div className="games-grid">
          {GAMES_CATALOG.map((game, idx) => {
            const isSelected = selectedGame === game.id;
            return (
              <article
                key={game.id}
                className={`game-tile anim-pop-in ${isSelected ? 'game-tile-selected' : ''}`}
                style={{
                  background: game.cardColorVar,
                  animationDelay: `${idx * 42}ms`
                }}
              >
                <div>
                  <div className="game-tile-top">
                    <div className="game-tile-mascot anim-mascot-boil">
                      <GameMascot gameId={game.id} frame={frame + idx} size={48} />
                    </div>
                    <div className="game-tile-badges">
                      {game.badge && (
                        <span
                          className={`tag-chip ${
                            game.badge.includes('Spicy') ? 'tag-chip-new' : ''
                          }`}
                        >
                          {game.badge}
                        </span>
                      )}
                      <span className="tag-chip">
                        {game.minPlayers}–{game.maxPlayers} players
                      </span>
                    </div>
                  </div>
                  <h3 className="game-tile-name" style={{ marginTop: 12 }}>
                    {game.name}
                  </h3>
                  <p className="game-tile-tagline">{game.tagline}</p>
                </div>

                <div className="game-tile-footer">
                  <button
                    type="button"
                    className="tile-play-btn"
                    onClick={() => {
                      playFoley('pop');
                      setSelectedGame(game.id);
                      setTab('host');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    {isSelected ? '✓ Selected' : `Choose ${game.name}`}
                  </button>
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
      </section>
    </div>
  );
}
