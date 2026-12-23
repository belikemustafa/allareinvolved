import { useCallback, useEffect, useRef, useState } from 'react';
import type { AvatarId, GameId, ReactionEvent, RoomSnapshot } from '../worker/types';
import { getGameMeta, type GameMeta } from './data/games';
import { createNewRoomCode, getOrCreatePlayerId, RoomClient } from './net/roomClient';
import { isSoundEnabled, playFoley, setSoundEnabled, useSteppedFrame } from './utils/fps24';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { HowToPlayDialog } from './components/HowToPlayDialog';
import { InviteDialog } from './components/InviteDialog';
import { PasscodeDialog } from './components/PasscodeDialog';
import { HomeView } from './components/HomeView';
import { LobbyView } from './components/LobbyView';
import { RoomChatDrawer } from './components/RoomChatDrawer';
import { MostLikelyGame } from './components/games/MostLikelyGame';
import { ImpostorGame } from './components/games/ImpostorGame';
import { TiltItGame } from './components/games/TiltItGame';
import { WhoAmIGame } from './components/games/WhoAmIGame';

export function App() {
  const [calmMotion, setCalmMotion] = useState(false);
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [busy, setBusy] = useState(false);
  const [connStatus, setConnStatus] = useState<'connecting' | 'connected' | 'reconnecting' | 'closed'>('closed');
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [helpGame, setHelpGame] = useState<GameMeta | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [passcodeOpen, setPasscodeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [reactions, setReactions] = useState<ReactionEvent[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);

  const clientRef = useRef<RoomClient | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastPhaseRef = useRef<string>('');
  const pendingUltraCallbackRef = useRef<(() => void) | null>(null);

  const frame = useSteppedFrame(8, !calmMotion);

  const initialRoomCode = (() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').toUpperCase().slice(0, 12);
  })();

  const defaultName = localStorage.getItem('allareinvolved_name') ?? '';
  const defaultAvatar = (localStorage.getItem('allareinvolved_avatar') as AvatarId | null) ?? 'fox';

  useEffect(() => {
    document.documentElement.dataset.motion = calmMotion ? 'calm' : '24fps';
  }, [calmMotion]);

  useEffect(() => {
    if (!snapshot) {
      document.title = 'All Are Involved — Simple 24fps Party Games';
    } else if (snapshot.status === 'playing' && snapshot.activeGame) {
      const meta = getGameMeta(snapshot.activeGame.kind);
      document.title = `${meta.name} (${snapshot.roomCode}) | All Are Involved`;
    } else {
      document.title = `Lobby ${snapshot.roomCode} | All Are Involved`;
    }
  }, [snapshot]);

  useEffect(() => {
    const phase = snapshot?.activeGame?.phase ?? '';
    if (
      phase &&
      phase !== lastPhaseRef.current &&
      (phase === 'reveal' || phase === 'summary')
    ) {
      setConfettiKey((k) => k + 1);
      playFoley('celebrate');
    }
    lastPhaseRef.current = phase;
  }, [snapshot?.activeGame?.phase]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const connectToRoom = useCallback(
    (opts: {
      roomCode: string;
      name: string;
      avatar: AvatarId;
      targetPlayers?: number;
      selectedGame?: GameId;
    }) => {
      clientRef.current?.disconnect();
      localStorage.setItem('allareinvolved_name', opts.name);
      localStorage.setItem('allareinvolved_avatar', opts.avatar);

      const url = new URL(window.location.href);
      url.searchParams.set('room', opts.roomCode);
      window.history.replaceState({}, '', url.toString());

      const playerId = getOrCreatePlayerId();
      const client = new RoomClient(
        {
          roomCode: opts.roomCode,
          playerId,
          name: opts.name,
          avatar: opts.avatar,
          targetPlayers: opts.targetPlayers,
          selectedGame: opts.selectedGame
        },
        {
          onSnapshot: (snap) => {
            setSnapshot(snap);
            setBusy(false);
          },
          onReaction: (reaction) => {
            setReactions((prev) => [...prev.slice(-14), reaction]);
            window.setTimeout(() => {
              setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
            }, 1600);
          },
          onToast: (text) => showToast(text),
          onError: (message) => showToast(message),
          onConnectionChange: (st) => setConnStatus(st)
        }
      );

      clientRef.current = client;
      client.connect();
    },
    [showToast]
  );

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const handleCreateRoom = async (opts: {
    name: string;
    avatar: AvatarId;
    targetPlayers: number;
    selectedGame: GameId;
  }) => {
    setBusy(true);
    const roomCode = await createNewRoomCode();
    connectToRoom({ ...opts, roomCode });
  };

  const handleJoinRoom = (opts: { roomCode: string; name: string; avatar: AvatarId }) => {
    setBusy(true);
    connectToRoom(opts);
  };

  const handleLeaveRoom = () => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setSnapshot(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  };

  const sendGameAction = useCallback((action: string, payload?: Record<string, unknown>) => {
    clientRef.current?.send({ type: 'game_action', action, payload });
  }, []);

  const handleRequestUltraSpicy = useCallback(
    (afterUnlock: () => void) => {
      if (snapshot?.ultraSpicyUnlocked) {
        afterUnlock();
        return;
      }
      pendingUltraCallbackRef.current = afterUnlock;
      setPasscodeOpen(true);
    },
    [snapshot?.ultraSpicyUnlocked]
  );

  const handlePasscodeUnlocked = (passcode: string) => {
    setPasscodeOpen(false);
    clientRef.current?.send({ type: 'unlock_ultra_spicy', passcode });
    const pending = pendingUltraCallbackRef.current;
    pendingUltraCallbackRef.current = null;
    if (pending) {
      // Allow unlock message to process right ahead of mode switch on the same ordered WebSocket
      window.setTimeout(() => pending(), 40);
    }
  };

  const me = snapshot?.players.find((p) => p.id === snapshot.yourPlayerId);
  const isHost = Boolean(me?.isHost);

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              if (snapshot) handleLeaveRoom();
            }}
            aria-label="All Are Involved home"
          >
            <span className="brand-badge anim-mascot-boil" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 32 32">
                <circle cx="11" cy="12" r="5" fill="#14110f" />
                <circle cx="22" cy="11" r="4.5" fill="#ff7a1a" stroke="#14110f" strokeWidth="2" />
                <path d="M4 26 Q11 17 18 26 Z" fill="#14110f" />
                <path d="M15 26 Q22 17 29 26 Z" fill="#ff7a1a" stroke="#14110f" strokeWidth="2" />
              </svg>
            </span>
            <span>
              <span className="brand-title">All Are Involved</span>
              <span className="brand-sub">Party Games • Invite Link</span>
            </span>
          </button>

          <div className="header-actions">
            {snapshot && (
              <>
                <button
                  type="button"
                  className="btn btn-peach btn-sm"
                  onClick={() => setInviteOpen(true)}
                >
                  Invite ({snapshot.roomCode})
                </button>
                {snapshot.status === 'playing' && snapshot.activeGame && (
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    onClick={() => setHelpGame(getGameMeta(snapshot.activeGame!.kind))}
                  >
                    ? Rules
                  </button>
                )}
                {snapshot.status === 'playing' && isHost && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => clientRef.current?.send({ type: 'return_lobby' })}
                  >
                    Switch Game
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              className="fps-pill"
              data-calm={calmMotion}
              onClick={() => setCalmMotion((c) => !c)}
              aria-label={calmMotion ? 'Play 24fps animations' : 'Pause continuous animations'}
            >
              <span className="fps-dot" aria-hidden="true" />
              {calmMotion ? 'Calm' : '24 FPS'}
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setSoundEnabled(next);
                if (next) playFoley('pop');
              }}
              aria-label={soundOn ? 'Mute game sounds' : 'Enable game sounds'}
            >
              {soundOn ? '🔊' : '🔇'}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="app-main" tabIndex={-1}>
        {snapshot && connStatus === 'reconnecting' && (
          <div
            role="status"
            style={{
              marginBottom: 14,
              padding: '10px 14px',
              borderRadius: 12,
              background: 'var(--warn-bg)',
              color: 'var(--warn-fg)',
              fontWeight: 700
            }}
          >
            Reconnecting to room {snapshot.roomCode}...
          </div>
        )}

        {!snapshot ? (
          <HomeView
            initialRoomCode={initialRoomCode}
            defaultName={defaultName}
            defaultAvatar={defaultAvatar}
            frame={frame}
            busy={busy}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onOpenHelp={(g) => setHelpGame(g)}
          />
        ) : snapshot.status === 'lobby' || !snapshot.activeGame ? (
          <LobbyView
            snapshot={snapshot}
            frame={frame}
            onUpdateRoom={(patch) => clientRef.current?.send({ type: 'update_room', ...patch })}
            onAddBot={() => clientRef.current?.send({ type: 'add_bot' })}
            onRemoveBot={(botId) => clientRef.current?.send({ type: 'remove_bot', botId })}
            onStartGame={(gameId) => clientRef.current?.send({ type: 'start_game', gameId })}
            onOpenInvite={() => setInviteOpen(true)}
            onOpenHelp={(g) => setHelpGame(g)}
            onLeave={handleLeaveRoom}
            onToast={showToast}
          />
        ) : (
          <div className="game-shell">
            <div>
              {snapshot.activeGame.kind === 'most-likely' && (
                <MostLikelyGame
                  snapshot={snapshot}
                  game={snapshot.activeGame}
                  frame={frame}
                  onAction={sendGameAction}
                  onRequestUltraSpicy={handleRequestUltraSpicy}
                />
              )}

              {snapshot.activeGame.kind === 'impostor' && (
                <ImpostorGame
                  snapshot={snapshot}
                  game={snapshot.activeGame}
                  frame={frame}
                  onAction={sendGameAction}
                  onNextRound={(options) =>
                    clientRef.current?.send({ type: 'start_game', gameId: 'impostor', options })
                  }
                  onRequestUltraSpicy={handleRequestUltraSpicy}
                />
              )}

              {snapshot.activeGame.kind === 'tilt-it' && (
                <TiltItGame
                  snapshot={snapshot}
                  game={snapshot.activeGame}
                  frame={frame}
                  onAction={sendGameAction}
                  onRequestUltraSpicy={handleRequestUltraSpicy}
                />
              )}

              {snapshot.activeGame.kind === 'who-am-i' && (
                <WhoAmIGame
                  snapshot={snapshot}
                  game={snapshot.activeGame}
                  frame={frame}
                  onAction={sendGameAction}
                  onNextRound={() =>
                    clientRef.current?.send({ type: 'start_game', gameId: 'who-am-i' })
                  }
                />
              )}
            </div>

            <RoomChatDrawer
              snapshot={snapshot}
              frame={frame}
              onChat={(text) => clientRef.current?.send({ type: 'chat', text })}
              onReact={(emoji) => clientRef.current?.send({ type: 'react', emoji })}
            />
          </div>
        )}
      </main>

      <div className="reactions-stage" aria-hidden="true">
        {reactions.map((r) => (
          <div key={r.id} className="floating-reaction" style={{ left: `${r.xPercent}%` }}>
            <span className="floating-reaction-emoji">{r.emoji}</span>
            <span className="floating-reaction-name">{r.playerName}</span>
          </div>
        ))}
      </div>

      <ConfettiCanvas burstKey={confettiKey} calm={calmMotion} />

      <div aria-live="polite" role="status">
        {toast && <div className="toast-banner anim-pop-in">{toast}</div>}
      </div>

      <HowToPlayDialog game={helpGame} onClose={() => setHelpGame(null)} frame={frame} />
      <PasscodeDialog
        open={passcodeOpen}
        onClose={() => {
          setPasscodeOpen(false);
          pendingUltraCallbackRef.current = null;
        }}
        onUnlocked={handlePasscodeUnlocked}
      />
      {snapshot && (
        <InviteDialog
          open={inviteOpen}
          roomCode={snapshot.roomCode}
          targetPlayers={snapshot.targetPlayers}
          currentPlayers={snapshot.players.length}
          onClose={() => setInviteOpen(false)}
          onCopied={() => showToast('Invite link copied — send it to your friends!')}
        />
      )}
    </>
  );
}
