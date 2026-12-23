import {
  addBotToRoom,
  buildSnapshotForPlayer,
  createEmptyRoom,
  handleGameAction,
  startGameInRoom,
  unlockUltraSpicy,
  type InternalRoom
} from './engine';
import type { ClientMessage, ReactionEvent, ServerMessage } from './types';

interface SocketAttachment {
  playerId: string;
}

export class GameRoom implements DurableObject {
  private room: InternalRoom | null = null;
  private readonly state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  private async ensureRoom(roomCode: string): Promise<InternalRoom> {
    if (!this.room) {
      const stored = await this.state.storage.get<InternalRoom>('room');
      this.room = stored ?? createEmptyRoom(roomCode);
      if (!this.room.roomCode) this.room.roomCode = roomCode;
      if (typeof this.room.ultraSpicyUnlocked !== 'boolean') {
        this.room.ultraSpicyUnlocked = false;
      }
      // Guard older stored rooms referencing removed games
      const validGames = ['most-likely', 'impostor', 'tilt-it', 'who-am-i'];
      if (!validGames.includes(this.room.selectedGame)) {
        this.room.selectedGame = 'most-likely';
      }
      if (this.room.activeGame && !validGames.includes(this.room.activeGame.kind)) {
        this.room.activeGame = null;
        this.room.status = 'lobby';
      }
    }
    return this.room;
  }

  private async persist() {
    if (this.room) {
      await this.state.storage.put('room', this.room);
    }
  }

  private broadcastState() {
    if (!this.room) return;
    const now = Date.now();
    for (const ws of this.state.getWebSockets()) {
      const att = ws.deserializeAttachment() as SocketAttachment | null;
      if (!att?.playerId) continue;
      const msg: ServerMessage = {
        type: 'state',
        snapshot: buildSnapshotForPlayer(this.room, att.playerId, now)
      };
      try {
        ws.send(JSON.stringify(msg));
      } catch {
        // Ignore closed socket
      }
    }
  }

  private broadcastMessage(msg: ServerMessage) {
    const raw = JSON.stringify(msg);
    for (const ws of this.state.getWebSockets()) {
      try {
        ws.send(raw);
      } catch {
        // Ignore
      }
    }
  }

  private sendTo(ws: WebSocket, msg: ServerMessage) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Ignore
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const roomCode = (url.searchParams.get('code') ?? 'PLAY').toUpperCase().slice(0, 8);
    const room = await this.ensureRoom(roomCode);

    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.state.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === 'GET') {
      return Response.json({
        roomCode: room.roomCode,
        playerCount: room.players.length,
        targetPlayers: room.targetPlayers,
        selectedGame: room.selectedGame,
        status: room.status
      });
    }

    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    let parsed: ClientMessage;
    try {
      parsed = JSON.parse(message) as ClientMessage;
    } catch {
      return;
    }

    const room = await this.ensureRoom(this.room?.roomCode ?? 'PLAY');

    if (parsed.type === 'join') {
      const playerId = parsed.playerId.trim().slice(0, 48);
      const name = (parsed.name || 'Player').trim().slice(0, 22) || 'Player';
      ws.serializeAttachment({ playerId } satisfies SocketAttachment);

      const existing = room.players.find((p) => p.id === playerId);
      if (existing) {
        existing.name = name;
        existing.avatar = parsed.avatar;
        existing.connected = true;
      } else {
        const isFirst = room.players.length === 0;
        room.players.push({
          id: playerId,
          name,
          avatar: parsed.avatar,
          score: 0,
          isHost: isFirst,
          isBot: false,
          connected: true
        });
        if (isFirst) {
          if (
            typeof parsed.targetPlayers === 'number' &&
            parsed.targetPlayers >= 2 &&
            parsed.targetPlayers <= 12
          ) {
            room.targetPlayers = parsed.targetPlayers;
          }
          if (parsed.selectedGame) room.selectedGame = parsed.selectedGame;
        }
      }

      if (!room.players.some((p) => p.isHost && p.connected)) {
        const firstHuman = room.players.find((p) => !p.isBot && p.connected) ?? room.players[0];
        if (firstHuman) {
          room.players.forEach((p) => {
            p.isHost = p.id === firstHuman.id;
          });
        }
      }

      await this.persist();
      this.broadcastState();
      return;
    }

    const att = ws.deserializeAttachment() as SocketAttachment | null;
    if (!att?.playerId) return;
    const playerId = att.playerId;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    switch (parsed.type) {
      case 'update_room': {
        if (!player.isHost) break;
        if (
          typeof parsed.targetPlayers === 'number' &&
          parsed.targetPlayers >= 2 &&
          parsed.targetPlayers <= 12
        ) {
          room.targetPlayers = parsed.targetPlayers;
        }
        if (parsed.selectedGame) room.selectedGame = parsed.selectedGame;
        await this.persist();
        this.broadcastState();
        break;
      }

      case 'add_bot': {
        if (!player.isHost) break;
        const bot = addBotToRoom(room);
        if (bot) {
          await this.persist();
          this.broadcastState();
          this.broadcastMessage({ type: 'toast', text: `${bot.name} (Bot) joined!` });
        }
        break;
      }

      case 'remove_bot': {
        if (!player.isHost) break;
        room.players = room.players.filter((p) => !(p.id === parsed.botId && p.isBot));
        await this.persist();
        this.broadcastState();
        break;
      }

      case 'unlock_ultra_spicy': {
        const err = unlockUltraSpicy(room, parsed.passcode ?? '');
        if (err) {
          this.sendTo(ws, { type: 'error', message: err });
          break;
        }
        await this.persist();
        this.broadcastState();
        this.broadcastMessage({ type: 'toast', text: '🔞 Ultra Spicy mode unlocked for this room!' });
        break;
      }

      case 'start_game': {
        if (!player.isHost) {
          this.sendTo(ws, { type: 'error', message: 'Only the host can start.' });
          break;
        }
        const err = startGameInRoom(
          room,
          parsed.gameId ?? room.selectedGame,
          parsed.options ?? {},
          playerId
        );
        if (err) {
          this.sendTo(ws, { type: 'error', message: err });
          break;
        }
        await this.persist();
        this.broadcastState();
        break;
      }

      case 'return_lobby': {
        if (!player.isHost) break;
        room.status = 'lobby';
        room.activeGame = null;
        await this.persist();
        this.broadcastState();
        break;
      }

      case 'chat': {
        const text = parsed.text.trim().slice(0, 180);
        if (!text) break;
        room.chat.push({
          id: crypto.randomUUID().slice(0, 8),
          playerId: player.id,
          playerName: player.name,
          text,
          timestamp: Date.now()
        });
        if (room.chat.length > 50) room.chat.shift();
        await this.persist();
        this.broadcastState();
        break;
      }

      case 'react': {
        const emoji = parsed.emoji.slice(0, 8);
        const reaction: ReactionEvent = {
          id: crypto.randomUUID().slice(0, 8),
          playerId: player.id,
          playerName: player.name,
          emoji,
          xPercent: 14 + Math.floor(Math.random() * 72),
          timestamp: Date.now()
        };
        this.broadcastMessage({ type: 'reaction', reaction });
        break;
      }

      case 'game_action': {
        const err = handleGameAction(room, playerId, parsed.action, parsed.payload ?? {});
        if (err) {
          this.sendTo(ws, { type: 'error', message: err });
          break;
        }
        await this.persist();
        this.broadcastState();
        break;
      }
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const att = ws.deserializeAttachment() as SocketAttachment | null;
    if (!att?.playerId || !this.room) return;
    const stillConnected = this.state.getWebSockets().some((other) => {
      if (other === ws) return false;
      const oAtt = other.deserializeAttachment() as SocketAttachment | null;
      return oAtt?.playerId === att.playerId;
    });
    if (!stillConnected) {
      const p = this.room.players.find((pl) => pl.id === att.playerId);
      if (p) p.connected = false;
      await this.persist();
      this.broadcastState();
    }
  }
}
