import { useState, type FormEvent } from 'react';
import type { RoomSnapshot } from '../../worker/types';
import { PlayerAvatar } from './DoodleMascots';
import { playFoley } from '../utils/fps24';

const QUICK_REACTIONS = ['😂', '🔥', '🤔', '👏', '👀'];

interface Props {
  snapshot: RoomSnapshot;
  frame: number;
  onChat: (text: string) => void;
  onReact: (emoji: string) => void;
}

export function RoomChatDrawer({ snapshot, frame, onChat, onReact }: Props) {
  const [text, setText] = useState('');

  const sortedPlayers = [...snapshot.players].sort((a, b) => b.score - a.score);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    onChat(clean);
    setText('');
  };

  return (
    <aside className="side-rail" aria-label="Scoreboard, reactions, and room chat">
      <section className="rail-panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10
          }}
        >
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
            Quick Reactions
          </h2>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
            24 FPS POP
          </span>
        </div>
        <div className="reaction-bar">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="reaction-btn"
              aria-label={`Send ${emoji} reaction`}
              onClick={() => {
                playFoley('pop');
                onReact(emoji);
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      </section>

      <section className="rail-panel">
        <h2
          style={{
            margin: '0 0 10px',
            fontFamily: 'var(--font-display)',
            fontSize: '1.05rem'
          }}
        >
          Scores ({snapshot.players.length}/{snapshot.targetPlayers})
        </h2>
        <ul className="players-roster">
          {sortedPlayers.map((p, idx) => (
            <li
              key={p.id}
              className={`player-row ${p.id === snapshot.yourPlayerId ? 'player-row-me' : ''}`}
              style={{ padding: '7px 10px' }}
            >
              <div className="player-row-left">
                <div className="player-avatar-chip" style={{ width: 34, height: 34 }}>
                  <PlayerAvatar avatar={p.avatar} frame={frame + idx} size={26} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="player-name" style={{ fontSize: '0.88rem' }}>
                    {p.name} {p.id === snapshot.yourPlayerId ? '(You)' : ''}
                  </div>
                  <div className="player-meta">
                    {p.isHost ? 'Host' : p.isBot ? 'Bot' : p.connected ? 'Live' : 'Reconnecting'}
                  </div>
                </div>
              </div>
              <span className="player-score-pill">{p.score} pts</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rail-panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 4
          }}
        >
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
            Room Chat
          </h2>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
            {snapshot.playStyle === 'silent' ? 'Silent Mode' : 'Voice + Text'}
          </span>
        </div>

        <div className="chat-feed" aria-live="polite">
          {snapshot.chat.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '6px 2px' }}>
              Drop clues, questions, or banter here whenever you are playing silently!
            </div>
          ) : (
            snapshot.chat.map((m) => (
              <div key={m.id} className="chat-msg">
                <span className="chat-msg-author">{m.playerName}:</span>
                <span>{m.text}</span>
              </div>
            ))
          )}
        </div>

        <form className="chat-form" onSubmit={handleSubmit}>
          <label htmlFor="room-chat-input" className="visually-hidden">
            Send a chat message
          </label>
          <input
            id="room-chat-input"
            className="field-input"
            style={{ minBlockSize: 40, padding: '8px 11px', fontSize: '0.88rem' }}
            placeholder="Say something..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={180}
          />
          <button type="submit" className="btn btn-peach btn-sm">
            Send
          </button>
        </form>
      </section>
    </aside>
  );
}
