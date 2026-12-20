import type { AvatarId, ClientMessage, GameId, PlayStyle, ReactionEvent, RoomSnapshot, ServerMessage } from '../../worker/types';

export interface RoomClientCallbacks {
  onSnapshot: (snapshot: RoomSnapshot) => void;
  onReaction: (reaction: ReactionEvent) => void;
  onToast: (text: string) => void;
  onError: (message: string) => void;
  onConnectionChange: (status: 'connecting' | 'connected' | 'reconnecting' | 'closed') => void;
}

export interface JoinParams {
  roomCode: string;
  playerId: string;
  name: string;
  avatar: AvatarId;
  targetPlayers?: number;
  playStyle?: PlayStyle;
  selectedGame?: GameId;
}

export class RoomClient {
  private ws: WebSocket | null = null;
  private params: JoinParams;
  private callbacks: RoomClientCallbacks;
  private closedByUser = false;
  private retryCount = 0;
  private retryTimer: number | null = null;

  constructor(params: JoinParams, callbacks: RoomClientCallbacks) {
    this.params = params;
    this.callbacks = callbacks;
  }

  connect() {
    this.closedByUser = false;
    this.openSocket();
  }

  private openSocket() {
    if (this.closedByUser) return;
    this.callbacks.onConnectionChange(this.retryCount > 0 ? 'reconnecting' : 'connecting');

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/api/rooms/${encodeURIComponent(this.params.roomCode)}/ws`;

    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.retryCount = 0;
      this.callbacks.onConnectionChange('connected');
      this.send({
        type: 'join',
        playerId: this.params.playerId,
        name: this.params.name,
        avatar: this.params.avatar,
        targetPlayers: this.params.targetPlayers,
        playStyle: this.params.playStyle,
        selectedGame: this.params.selectedGame
      });
    });

    ws.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ServerMessage;
        if (msg.type === 'state') this.callbacks.onSnapshot(msg.snapshot);
        else if (msg.type === 'reaction') this.callbacks.onReaction(msg.reaction);
        else if (msg.type === 'toast') this.callbacks.onToast(msg.text);
        else if (msg.type === 'error') this.callbacks.onError(msg.message);
      } catch {
        // Ignore malformed server payload
      }
    });

    ws.addEventListener('close', () => {
      if (this.closedByUser) {
        this.callbacks.onConnectionChange('closed');
        return;
      }
      this.callbacks.onConnectionChange('reconnecting');
      const delay = Math.min(4000, 600 * Math.pow(1.6, this.retryCount));
      this.retryCount += 1;
      this.retryTimer = window.setTimeout(() => this.openSocket(), delay);
    });

    ws.addEventListener('error', () => {
      // Close event handles reconnect
    });
  }

  send(msg: ClientMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  disconnect() {
    this.closedByUser = true;
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.callbacks.onConnectionChange('closed');
  }
}

export async function createNewRoomCode(): Promise<string> {
  try {
    const res = await fetch('/api/rooms', { method: 'POST' });
    if (res.ok) {
      const data = (await res.json()) as { roomCode?: string };
      if (data.roomCode) return data.roomCode;
    }
  } catch {
    // Fallback code generator if network hiccups
  }
  const words = ['KITE', 'PEACH', 'FIZZ', 'MANGO', 'SPARK', 'MOCHI'];
  const w = words[Math.floor(Math.random() * words.length)];
  return `${w}${Math.floor(10 + Math.random() * 89)}`;
}

export function getInviteLink(roomCode: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.pathname = '/';
  url.searchParams.set('room', roomCode.toUpperCase());
  return url.toString();
}

export function getOrCreatePlayerId(): string {
  const key = 'allareinvolved_pid';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = `p-${crypto.randomUUID().slice(0, 10)}`;
    sessionStorage.setItem(key, id);
  }
  return id;
}
