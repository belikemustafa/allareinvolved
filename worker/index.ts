import { GameRoom } from './room';

export { GameRoom };

export interface Env {
  ASSETS: Fetcher;
  GAME_ROOMS: DurableObjectNamespace;
}

const ROOM_WORDS = [
  'KITE', 'MANGO', 'SPARK', 'BINGO', 'FIZZ', 'PEACH', 'COMET', 'DICE',
  'ZEST', 'MOCHI', 'BLINK', 'PLUM', 'WAVE', 'ECHO', 'TACO', 'JAZZ',
  'MINT', 'FOX', 'LUNA', 'POP', 'BOLT', 'STAR', 'COZY', 'FLIP'
];

function generateRoomCode(): string {
  const word = ROOM_WORDS[Math.floor(Math.random() * ROOM_WORDS.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${word}${num}`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check
    if (url.pathname === '/api/health') {
      return Response.json({ ok: true, app: 'allareinvolved' });
    }

    // Create a fresh memorable room code
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      const code = generateRoomCode();
      return Response.json({ roomCode: code });
    }

    // Route WebSocket & room metadata to the room's Durable Object
    const roomMatch = url.pathname.match(/^\/api\/rooms\/([A-Za-z0-9_-]{3,12})(?:\/(ws))?$/);
    if (roomMatch) {
      const code = roomMatch[1].toUpperCase();
      const id = env.GAME_ROOMS.idFromName(code);
      const stub = env.GAME_ROOMS.get(id);
      const forwardUrl = new URL(request.url);
      forwardUrl.searchParams.set('code', code);
      return stub.fetch(new Request(forwardUrl.toString(), request));
    }

    // Serve static frontend assets (with SPA fallback)
    return env.ASSETS.fetch(request);
  }
};
