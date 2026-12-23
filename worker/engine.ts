import {
  ALL_AVATARS,
  BOT_NAMES,
  IMPOSTOR_DECKS,
  MOST_LIKELY_CHILL,
  MOST_LIKELY_MOVIES,
  MOST_LIKELY_SPICY,
  MOST_LIKELY_ULTRA_SPICY,
  TILT_DECKS,
  ULTRA_SPICY_PASSCODE,
  WHO_AM_I_IDENTITIES
} from '../src/data/decks';
import type {
  ActiveGameState,
  AvatarId,
  ChatMessage,
  GameId,
  ImpostorState,
  MostLikelyPack,
  MostLikelyState,
  Player,
  RoomSnapshot,
  TiltItState,
  WhoAmIState
} from './types';

export interface InternalMostLikely {
  kind: 'most-likely';
  phase: 'vote' | 'reveal';
  roundNumber: number;
  pack: MostLikelyPack;
  prompt: string;
  tag: 'chill' | 'spicy' | 'movies' | 'ultra-spicy';
  addedBy: string | null;
  customQueue: { text: string; addedBy: string }[];
  usedPrompts: string[];
  votes: Record<string, string>;
  tallies: Record<string, number>;
  winnerIds: string[];
}

export interface InternalImpostor {
  kind: 'impostor';
  phase: 'play' | 'vote' | 'reveal';
  category: string;
  secretWord: string;
  impostorIds: string[];
  roundNumber: number;
  clues: { id: string; playerId: string; playerName: string; text: string }[];
  votes: Record<string, string>;
  accusedId: string | null;
  winner: 'group' | 'impostors' | null;
  winReason: string | null;
}

export interface InternalTiltIt {
  kind: 'tilt-it';
  phase: 'ready' | 'playing' | 'summary';
  category: string;
  roundDurationSec: number;
  passThePhone: boolean;
  guesserIndex: number;
  deck: string[];
  customWords: string[];
  currentWord: string | null;
  endsAt: number | null;
  roundResults: { word: string; outcome: 'correct' | 'skip' }[];
  cluesStream: { id: string; playerName: string; text: string }[];
  roundScore: number;
}

export interface InternalWhoAmIEntry {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  kind: 'question' | 'clue';
  replies: Record<string, 'yes' | 'no'>;
}

export interface InternalWhoAmI {
  kind: 'who-am-i';
  phase: 'choose-mode' | 'assign' | 'play' | 'reveal';
  assignMode: 'computer' | 'host';
  starterId: string;
  hostAssignerId: string | null;
  hostSubmittedOthers: boolean;
  hostIdentitySubmitted: boolean;
  identities: Record<string, string>;
  feed: InternalWhoAmIEntry[];
  solvedIds: string[];
}

export type InternalGameState =
  | InternalMostLikely
  | InternalImpostor
  | InternalTiltIt
  | InternalWhoAmI;

export interface InternalRoom {
  roomCode: string;
  targetPlayers: number;
  selectedGame: GameId;
  status: 'lobby' | 'playing';
  ultraSpicyUnlocked: boolean;
  players: Player[];
  chat: ChatMessage[];
  activeGame: InternalGameState | null;
  roundCounter: number;
}

export function createEmptyRoom(roomCode: string): InternalRoom {
  return {
    roomCode,
    targetPlayers: 4,
    selectedGame: 'most-likely',
    status: 'lobby',
    ultraSpicyUnlocked: false,
    players: [],
    chat: [],
    activeGame: null,
    roundCounter: 0
  };
}

export function unlockUltraSpicy(room: InternalRoom, passcode: string): string | null {
  if (passcode.trim() !== ULTRA_SPICY_PASSCODE) {
    return 'Incorrect passcode for Ultra Spicy mode.';
  }
  room.ultraSpicyUnlocked = true;
  return null;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function addBotToRoom(room: InternalRoom): Player | null {
  if (room.players.length >= 12) return null;
  const usedNames = new Set(room.players.map((p) => p.name));
  const usedAvatars = new Set(room.players.map((p) => p.avatar));
  const name = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Bot ${room.players.length + 1}`;
  const avatar: AvatarId =
    (ALL_AVATARS.find((a) => !usedAvatars.has(a)) as AvatarId | undefined) ?? pickRandom(ALL_AVATARS);

  const bot: Player = {
    id: `bot-${crypto.randomUUID().slice(0, 8)}`,
    name,
    avatar,
    score: 0,
    isHost: false,
    isBot: true,
    connected: true
  };
  room.players.push(bot);
  if (room.targetPlayers < room.players.length) {
    room.targetPlayers = room.players.length;
  }
  return bot;
}

function drawMostLikelyPrompt(
  pack: MostLikelyPack,
  usedPrompts: string[],
  customQueue: { text: string; addedBy: string }[],
  ultraUnlocked: boolean
): { prompt: string; tag: InternalMostLikely['tag']; addedBy: string | null } {
  if (customQueue.length > 0) {
    const next = customQueue.shift()!;
    const tag: InternalMostLikely['tag'] =
      pack === 'ultra-spicy' && ultraUnlocked
        ? 'ultra-spicy'
        : pack === 'movies'
          ? 'movies'
          : pack === 'spicy'
            ? 'spicy'
            : 'chill';
    return { prompt: next.text, tag, addedBy: next.addedBy };
  }

  let pool: { text: string; tag: InternalMostLikely['tag'] }[];
  if (pack === 'chill') {
    pool = MOST_LIKELY_CHILL.map((text) => ({ text, tag: 'chill' }));
  } else if (pack === 'spicy') {
    pool = MOST_LIKELY_SPICY.map((text) => ({ text, tag: 'spicy' }));
  } else if (pack === 'movies') {
    pool = MOST_LIKELY_MOVIES.map((text) => ({ text, tag: 'movies' }));
  } else if (pack === 'ultra-spicy' && ultraUnlocked) {
    pool = [
      ...MOST_LIKELY_ULTRA_SPICY.map((text) => ({ text, tag: 'ultra-spicy' as const })),
      ...MOST_LIKELY_SPICY.map((text) => ({ text, tag: 'spicy' as const })),
      ...MOST_LIKELY_MOVIES.map((text) => ({ text, tag: 'movies' as const }))
    ];
  } else {
    pool = [
      ...MOST_LIKELY_CHILL.map((text) => ({ text, tag: 'chill' as const })),
      ...MOST_LIKELY_SPICY.map((text) => ({ text, tag: 'spicy' as const })),
      ...MOST_LIKELY_MOVIES.map((text) => ({ text, tag: 'movies' as const }))
    ];
  }

  const unused = pool.filter((item) => !usedPrompts.includes(item.text));
  const source = unused.length > 0 ? unused : pool;
  if (unused.length === 0) usedPrompts.length = 0;

  const picked = pickRandom(source);
  usedPrompts.push(picked.text);
  return { prompt: picked.text, tag: picked.tag, addedBy: null };
}

function fillMostLikelyBotVotes(room: InternalRoom, game: InternalMostLikely) {
  for (const p of room.players) {
    if (p.isBot && !(p.id in game.votes)) {
      game.votes[p.id] = pickRandom(room.players).id;
    }
  }
}

function scoreMostLikelyRound(room: InternalRoom, game: InternalMostLikely) {
  const tallies: Record<string, number> = {};
  for (const p of room.players) tallies[p.id] = 0;
  for (const targetId of Object.values(game.votes)) {
    tallies[targetId] = (tallies[targetId] ?? 0) + 1;
  }
  const maxVotes = Math.max(0, ...Object.values(tallies));
  const winnerIds =
    maxVotes > 0
      ? Object.entries(tallies)
          .filter(([, count]) => count === maxVotes)
          .map(([id]) => id)
      : [];

  for (const [voterId, targetId] of Object.entries(game.votes)) {
    if (winnerIds.includes(targetId)) {
      const p = room.players.find((pl) => pl.id === voterId);
      if (p) p.score += 1;
    }
  }

  game.tallies = tallies;
  game.winnerIds = winnerIds;
  game.phase = 'reveal';
}

function fillImpostorBotClues(room: InternalRoom, game: InternalImpostor) {
  const civHints = ['Classic', 'Iconic', 'Relatable', 'Memorable', 'Wild', 'Everyday'];
  const impHints = ['Interesting', 'Vibes', 'Fun', 'Nice', 'Mood', 'Depends'];
  for (const p of room.players) {
    if (p.isBot && !game.clues.some((c) => c.playerId === p.id)) {
      const isImp = game.impostorIds.includes(p.id);
      game.clues.push({
        id: crypto.randomUUID().slice(0, 8),
        playerId: p.id,
        playerName: p.name,
        text: pickRandom(isImp ? impHints : civHints)
      });
    }
  }
}

function fillImpostorBotVotes(room: InternalRoom, game: InternalImpostor) {
  for (const p of room.players) {
    if (p.isBot && !(p.id in game.votes)) {
      const candidates = room.players.filter((o) => o.id !== p.id);
      if (candidates.length > 0) {
        game.votes[p.id] = pickRandom(candidates).id;
      }
    }
  }
}

function tallyImpostorVotes(room: InternalRoom, game: InternalImpostor) {
  const counts: Record<string, number> = {};
  for (const targetId of Object.values(game.votes)) {
    counts[targetId] = (counts[targetId] ?? 0) + 1;
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const topTarget = sorted[0]?.[0] ?? null;
  const isTie = sorted.length > 1 && sorted[0][1] === sorted[1][1];
  game.accusedId = isTie ? null : topTarget;

  if (game.accusedId && game.impostorIds.includes(game.accusedId)) {
    game.winner = 'group';
    game.winReason = `Caught the Impostor! The word was "${game.secretWord}".`;
    for (const p of room.players) {
      if (!game.impostorIds.includes(p.id)) p.score += 2;
    }
  } else {
    game.winner = 'impostors';
    game.winReason = isTie
      ? `Tie vote — the Impostor slipped away! Word: "${game.secretWord}".`
      : `Wrong pick — the Impostor fooled everyone! Word: "${game.secretWord}".`;
    for (const impId of game.impostorIds) {
      const p = room.players.find((pl) => pl.id === impId);
      if (p) p.score += 3;
    }
  }
  game.phase = 'reveal';
}

export function startGameInRoom(
  room: InternalRoom,
  gameId: GameId,
  options: Record<string, unknown> = {},
  starterPlayerId?: string
): string | null {
  room.selectedGame = gameId;
  room.roundCounter += 1;

  if (room.players.length < 2) {
    return 'Invite at least 1 friend or tap "+ Add Bot" to start!';
  }

  switch (gameId) {
    case 'most-likely': {
      const prev = room.activeGame?.kind === 'most-likely' ? room.activeGame : null;
      let pack: MostLikelyPack =
        options.pack === 'chill' ||
        options.pack === 'spicy' ||
        options.pack === 'movies' ||
        options.pack === 'ultra-spicy' ||
        options.pack === 'mix'
          ? options.pack
          : prev?.pack ?? 'mix';

      if (pack === 'ultra-spicy' && !room.ultraSpicyUnlocked) {
        return 'Unlock Ultra Spicy with the passcode first!';
      }

      const usedPrompts = prev ? [...prev.usedPrompts] : [];
      const customQueue = prev ? [...prev.customQueue] : [];

      const customPrompt =
        typeof options.prompt === 'string' && options.prompt.trim().length > 2
          ? options.prompt.trim().slice(0, 160)
          : null;

      const drawn = customPrompt
        ? {
            prompt: customPrompt,
            tag: (pack === 'ultra-spicy' ? 'ultra-spicy' : pack === 'movies' ? 'movies' : pack === 'spicy' ? 'spicy' : 'chill') as InternalMostLikely['tag'],
            addedBy: 'Custom'
          }
        : drawMostLikelyPrompt(pack, usedPrompts, customQueue, room.ultraSpicyUnlocked);

      const game: InternalMostLikely = {
        kind: 'most-likely',
        phase: 'vote',
        roundNumber: room.roundCounter,
        pack,
        prompt: drawn.prompt,
        tag: drawn.tag,
        addedBy: drawn.addedBy,
        customQueue,
        usedPrompts,
        votes: {},
        tallies: {},
        winnerIds: []
      };
      fillMostLikelyBotVotes(room, game);
      room.activeGame = game;
      break;
    }

    case 'impostor': {
      if (room.players.length < 3) {
        return 'Impostor needs at least 3 players — invite a friend or tap "+ Add Bot"!';
      }
      const requestedCat =
        typeof options.category === 'string' && IMPOSTOR_DECKS[options.category]
          ? options.category
          : 'Mix';
      if (requestedCat === 'Ultra Spicy' && !room.ultraSpicyUnlocked) {
        return 'Unlock Ultra Spicy with the passcode first!';
      }
      const customWord =
        typeof options.customWord === 'string' && options.customWord.trim().length >= 2
          ? options.customWord.trim().slice(0, 48)
          : null;
      const secretWord = customWord ?? pickRandom(IMPOSTOR_DECKS[requestedCat]);
      const impostorId = pickRandom(room.players).id;

      const game: InternalImpostor = {
        kind: 'impostor',
        phase: 'play',
        category: customWord ? 'Custom' : requestedCat,
        secretWord,
        impostorIds: [impostorId],
        roundNumber: room.roundCounter,
        clues: [],
        votes: {},
        accusedId: null,
        winner: null,
        winReason: null
      };
      fillImpostorBotClues(room, game);
      room.activeGame = game;
      break;
    }

    case 'tilt-it': {
      const prev = room.activeGame?.kind === 'tilt-it' ? room.activeGame : null;
      const cat =
        typeof options.category === 'string' && TILT_DECKS[options.category]
          ? options.category
          : prev?.category ?? 'Mix';
      if (cat === 'Ultra Spicy' && !room.ultraSpicyUnlocked) {
        return 'Unlock Ultra Spicy with the passcode first!';
      }
      const duration =
        typeof options.roundDurationSec === 'number' && [30, 60].includes(options.roundDurationSec)
          ? options.roundDurationSec
          : prev?.roundDurationSec ?? 60;
      const passThePhone =
        typeof options.passThePhone === 'boolean'
          ? options.passThePhone
          : prev?.passThePhone ?? false;
      const customWords = prev ? [...prev.customWords] : [];
      const deck = shuffle([...TILT_DECKS[cat], ...customWords]);
      const nextGuesser = prev ? (prev.guesserIndex + 1) % room.players.length : 0;

      room.activeGame = {
        kind: 'tilt-it',
        phase: 'ready',
        category: cat,
        roundDurationSec: duration,
        passThePhone,
        guesserIndex: nextGuesser,
        deck,
        customWords,
        currentWord: null,
        endsAt: null,
        roundResults: [],
        cluesStream: [],
        roundScore: 0
      };
      break;
    }

    case 'who-am-i': {
      const starter =
        room.players.find((p) => p.id === starterPlayerId) ??
        room.players.find((p) => p.isHost) ??
        room.players[0];

      room.activeGame = {
        kind: 'who-am-i',
        phase: 'choose-mode',
        assignMode: 'computer',
        starterId: starter.id,
        hostAssignerId: null,
        hostSubmittedOthers: false,
        hostIdentitySubmitted: false,
        identities: {},
        feed: [],
        solvedIds: []
      };
      break;
    }
  }

  room.status = 'playing';
  return null;
}

export function handleGameAction(
  room: InternalRoom,
  playerId: string,
  action: string,
  payload: Record<string, unknown> = {},
  now: number = Date.now()
): string | null {
  const game = room.activeGame;
  const actor = room.players.find((p) => p.id === playerId);
  if (!game || !actor) return 'No active game';

  /* ==================== 1. MOST LIKELY ==================== */
  if (game.kind === 'most-likely') {
    if (action === 'set_pack') {
      const pack = payload.pack;
      if (
        pack !== 'chill' &&
        pack !== 'spicy' &&
        pack !== 'movies' &&
        pack !== 'ultra-spicy' &&
        pack !== 'mix'
      ) {
        return null;
      }
      if (pack === 'ultra-spicy' && !room.ultraSpicyUnlocked) {
        return 'Unlock Ultra Spicy with the passcode first!';
      }
      game.pack = pack;
      const drawn = drawMostLikelyPrompt(
        game.pack,
        game.usedPrompts,
        game.customQueue,
        room.ultraSpicyUnlocked
      );
      game.prompt = drawn.prompt;
      game.tag = drawn.tag;
      game.addedBy = drawn.addedBy;
      game.votes = {};
      game.tallies = {};
      game.winnerIds = [];
      game.phase = 'vote';
      fillMostLikelyBotVotes(room, game);
      return null;
    }
    if (action === 'add_question') {
      const raw = typeof payload.text === 'string' ? payload.text.trim() : '';
      if (raw.length < 3) return 'Type a question first!';
      const text = raw.slice(0, 160);
      const playNow = Boolean(payload.playNow);
      if (playNow) {
        game.roundNumber += 1;
        game.prompt = text;
        game.tag =
          game.pack === 'ultra-spicy'
            ? 'ultra-spicy'
            : game.pack === 'movies'
              ? 'movies'
              : game.pack === 'spicy'
                ? 'spicy'
                : 'chill';
        game.addedBy = actor.name;
        game.votes = {};
        game.tallies = {};
        game.winnerIds = [];
        game.phase = 'vote';
        fillMostLikelyBotVotes(room, game);
      } else {
        game.customQueue.push({ text, addedBy: actor.name });
      }
      return null;
    }
    if (action === 'cast_vote' && game.phase === 'vote') {
      const targetId = typeof payload.targetId === 'string' ? payload.targetId : '';
      if (!room.players.some((p) => p.id === targetId)) return 'Pick a player!';
      game.votes[playerId] = targetId;
      fillMostLikelyBotVotes(room, game);
      if (Object.keys(game.votes).length >= room.players.length) {
        scoreMostLikelyRound(room, game);
      }
      return null;
    }
    if (action === 'reveal' && game.phase === 'vote') {
      fillMostLikelyBotVotes(room, game);
      scoreMostLikelyRound(room, game);
      return null;
    }
    if (action === 'next_prompt') {
      game.roundNumber += 1;
      const drawn = drawMostLikelyPrompt(
        game.pack,
        game.usedPrompts,
        game.customQueue,
        room.ultraSpicyUnlocked
      );
      game.prompt = drawn.prompt;
      game.tag = drawn.tag;
      game.addedBy = drawn.addedBy;
      game.votes = {};
      game.tallies = {};
      game.winnerIds = [];
      game.phase = 'vote';
      fillMostLikelyBotVotes(room, game);
      return null;
    }
    return null;
  }

  /* ==================== 2. IMPOSTOR ==================== */
  if (game.kind === 'impostor') {
    if (action === 'switch_category') {
      const cat = typeof payload.category === 'string' && IMPOSTOR_DECKS[payload.category] ? payload.category : null;
      if (!cat) return null;
      if (cat === 'Ultra Spicy' && !room.ultraSpicyUnlocked) {
        return 'Unlock Ultra Spicy with the passcode first!';
      }
      game.category = cat;
      game.secretWord = pickRandom(IMPOSTOR_DECKS[cat]);
      game.impostorIds = [pickRandom(room.players).id];
      game.clues = [];
      game.votes = {};
      game.accusedId = null;
      game.winner = null;
      game.winReason = null;
      game.phase = 'play';
      game.roundNumber += 1;
      fillImpostorBotClues(room, game);
      return null;
    }
    if (action === 'add_clue' && (game.phase === 'play' || game.phase === 'vote')) {
      const text = typeof payload.text === 'string' ? payload.text.trim() : '';
      if (!text) return 'Type a clue first!';
      game.clues.push({
        id: crypto.randomUUID().slice(0, 8),
        playerId: actor.id,
        playerName: actor.name,
        text: text.slice(0, 100)
      });
      if (game.clues.length > 24) game.clues.shift();
      return null;
    }
    if (action === 'go_vote' && game.phase === 'play') {
      game.phase = 'vote';
      fillImpostorBotVotes(room, game);
      return null;
    }
    if (action === 'cast_vote' && game.phase === 'vote') {
      const targetId = typeof payload.targetId === 'string' ? payload.targetId : '';
      if (!room.players.some((p) => p.id === targetId)) return 'Pick a player!';
      game.votes[playerId] = targetId;
      fillImpostorBotVotes(room, game);
      if (Object.keys(game.votes).length >= room.players.length) {
        tallyImpostorVotes(room, game);
      }
      return null;
    }
    if (action === 'tally_votes' && game.phase === 'vote') {
      fillImpostorBotVotes(room, game);
      tallyImpostorVotes(room, game);
      return null;
    }
    return null;
  }

  /* ==================== 3. TILT IT ==================== */
  if (game.kind === 'tilt-it') {
    const guesser = room.players[game.guesserIndex % room.players.length];
    if (action === 'update_settings' && game.phase === 'ready') {
      if (typeof payload.category === 'string' && TILT_DECKS[payload.category]) {
        if (payload.category === 'Ultra Spicy' && !room.ultraSpicyUnlocked) {
          return 'Unlock Ultra Spicy with the passcode first!';
        }
        game.category = payload.category;
        game.deck = shuffle([...TILT_DECKS[payload.category], ...game.customWords]);
      }
      if (typeof payload.roundDurationSec === 'number' && [30, 60].includes(payload.roundDurationSec)) {
        game.roundDurationSec = payload.roundDurationSec;
      }
      if (typeof payload.passThePhone === 'boolean') {
        game.passThePhone = payload.passThePhone;
      }
      return null;
    }
    if (action === 'add_word') {
      const word = typeof payload.word === 'string' ? payload.word.trim().slice(0, 48) : '';
      if (word.length < 2) return 'Enter a word to add!';
      game.customWords.push(word);
      game.deck.push(word);
      return null;
    }
    if (action === 'begin_round' && game.phase === 'ready') {
      if (game.deck.length < 4) {
        game.deck = shuffle([...(TILT_DECKS[game.category] ?? TILT_DECKS.Mix), ...game.customWords]);
      }
      game.currentWord = game.deck.pop() ?? 'Moonwalk';
      game.roundResults = [];
      game.cluesStream = [];
      game.roundScore = 0;
      game.endsAt = now + game.roundDurationSec * 1000;
      game.phase = 'playing';
      return null;
    }
    if (action === 'answer' && game.phase === 'playing') {
      if (playerId !== guesser.id && !actor.isHost) return 'Only the guesser or host scores!';
      const outcome: 'correct' | 'skip' = payload.outcome === 'correct' ? 'correct' : 'skip';
      if (game.currentWord) {
        game.roundResults.push({ word: game.currentWord, outcome });
        if (outcome === 'correct') game.roundScore += 1;
      }
      if (game.deck.length === 0) {
        game.deck = shuffle([...(TILT_DECKS[game.category] ?? TILT_DECKS.Mix), ...game.customWords]);
      }
      game.currentWord = game.deck.pop() ?? 'Encore';
      game.cluesStream = [];
      return null;
    }
    if (action === 'send_clue' && game.phase === 'playing') {
      if (playerId === guesser.id) return 'You are guessing!';
      const text = typeof payload.text === 'string' ? payload.text.trim() : '';
      if (!text) return null;
      game.cluesStream.push({
        id: crypto.randomUUID().slice(0, 8),
        playerName: actor.name,
        text: text.slice(0, 100)
      });
      if (game.cluesStream.length > 10) game.cluesStream.shift();
      return null;
    }
    if (action === 'finish_round' && game.phase === 'playing') {
      game.phase = 'summary';
      game.endsAt = null;
      guesser.score += game.roundScore;
      return null;
    }
    if (action === 'next_player' && game.phase === 'summary') {
      game.guesserIndex = (game.guesserIndex + 1) % room.players.length;
      game.currentWord = null;
      game.roundResults = [];
      game.cluesStream = [];
      game.roundScore = 0;
      game.phase = 'ready';
      return null;
    }
    return null;
  }

  /* ==================== 4. WHO AM I? ==================== */
  if (game.kind === 'who-am-i') {
    if (action === 'choose_assign_mode' && game.phase === 'choose-mode') {
      if (playerId !== game.starterId && !actor.isHost) {
        return 'Only the player who started the game picks the mode.';
      }
      const mode = payload.mode === 'host' ? 'host' : 'computer';
      game.assignMode = mode;

      if (mode === 'computer') {
        const shuffled = shuffle(WHO_AM_I_IDENTITIES);
        room.players.forEach((p, idx) => {
          game.identities[p.id] = shuffled[idx % shuffled.length];
        });
        game.phase = 'play';
        return null;
      }

      // Host types everyone else's head, and ONE random other player types the host's head!
      const otherHumans = room.players.filter((p) => p.id !== game.starterId && !p.isBot);
      const otherAll = room.players.filter((p) => p.id !== game.starterId);
      const chosen = otherHumans.length > 0 ? pickRandom(otherHumans) : pickRandom(otherAll);
      game.hostAssignerId = chosen?.id ?? null;
      game.hostSubmittedOthers = false;
      game.hostIdentitySubmitted = false;
      game.identities = {};

      // If the randomly picked assigner is a bot, auto-fill the starter's secret identity cleanly
      if (chosen?.isBot) {
        game.identities[game.starterId] = pickRandom(WHO_AM_I_IDENTITIES);
        game.hostIdentitySubmitted = true;
      }

      game.phase = 'assign';
      return null;
    }

    if (action === 'submit_other_identities' && game.phase === 'assign') {
      if (playerId !== game.starterId && !actor.isHost) {
        return 'Only the game starter assigns the other players!';
      }
      const map = payload.identities as Record<string, unknown> | undefined;
      if (!map || typeof map !== 'object') return 'Enter names for each player!';
      const others = room.players.filter((p) => p.id !== game.starterId);
      for (const p of others) {
        const val = typeof map[p.id] === 'string' ? (map[p.id] as string).trim().slice(0, 50) : '';
        if (!val) return `Enter a name for ${p.name}!`;
        game.identities[p.id] = val;
      }
      game.hostSubmittedOthers = true;
      if (game.hostSubmittedOthers && game.hostIdentitySubmitted) {
        game.phase = 'play';
      }
      return null;
    }

    if (action === 'submit_starter_identity' && game.phase === 'assign') {
      if (playerId !== game.hostAssignerId) {
        return 'Only the randomly chosen friend can assign the host!';
      }
      const identity = typeof payload.identity === 'string' ? payload.identity.trim().slice(0, 50) : '';
      if (!identity) return 'Type a secret name for the host!';
      game.identities[game.starterId] = identity;
      game.hostIdentitySubmitted = true;
      if (game.hostSubmittedOthers && game.hostIdentitySubmitted) {
        game.phase = 'play';
      }
      return null;
    }

    if (action === 'add_entry' && game.phase === 'play') {
      const text = typeof payload.text === 'string' ? payload.text.trim() : '';
      if (!text) return 'Type a question or clue!';
      const kind: 'question' | 'clue' = payload.kind === 'clue' ? 'clue' : 'question';
      const replies: Record<string, 'yes' | 'no'> = {};
      if (kind === 'question') {
        for (const p of room.players) {
          if (p.isBot && p.id !== actor.id) {
            replies[p.id] = Math.random() < 0.5 ? 'yes' : 'no';
          }
        }
      }
      game.feed.unshift({
        id: crypto.randomUUID().slice(0, 8),
        authorId: actor.id,
        authorName: actor.name,
        text: text.slice(0, 140),
        kind,
        replies
      });
      if (game.feed.length > 20) game.feed.pop();
      return null;
    }
    if (action === 'reply_entry' && game.phase === 'play') {
      const entryId = typeof payload.entryId === 'string' ? payload.entryId : '';
      const reply = payload.reply;
      if (reply !== 'yes' && reply !== 'no') return null;
      const entry = game.feed.find((e) => e.id === entryId);
      if (!entry || entry.authorId === playerId) return null;
      entry.replies[playerId] = reply;
      return null;
    }
    if (action === 'guess_identity' && game.phase === 'play') {
      const guess = typeof payload.guess === 'string' ? payload.guess.trim() : '';
      if (!guess) return 'Type your guess!';
      const actual = game.identities[playerId] ?? '';
      const normGuess = normalizeText(guess);
      const normActual = normalizeText(actual);
      const isRight =
        normGuess.length >= 3 &&
        (normGuess === normActual ||
          normActual.includes(normGuess) ||
          normGuess.includes(normActual));
      if (isRight && !game.solvedIds.includes(playerId)) {
        game.solvedIds.push(playerId);
        actor.score += 3;
        const humansLeft = room.players.filter((p) => !p.isBot && !game.solvedIds.includes(p.id));
        if (humansLeft.length === 0) game.phase = 'reveal';
      } else {
        return `Not "${guess}" — keep asking!`;
      }
      return null;
    }
    if (action === 'reveal_all' && game.phase === 'play') {
      game.phase = 'reveal';
      return null;
    }
    return null;
  }

  return null;
}

/* ==================== PER-PLAYER STATE SANITIZATION ==================== */

export function buildSnapshotForPlayer(
  room: InternalRoom,
  viewerId: string,
  now: number = Date.now()
): RoomSnapshot {
  let sanitizedGame: ActiveGameState | null = null;
  const g = room.activeGame;

  if (g) {
    switch (g.kind) {
      case 'most-likely': {
        const revealed = g.phase === 'reveal';
        sanitizedGame = {
          kind: 'most-likely',
          phase: g.phase,
          roundNumber: g.roundNumber,
          pack: g.pack,
          prompt: g.prompt,
          tag: g.tag,
          addedBy: g.addedBy,
          customQueueCount: g.customQueue.length,
          votes: revealed ? g.votes : {},
          votedIds: Object.keys(g.votes),
          myVote: g.votes[viewerId] ?? null,
          tallies: revealed ? g.tallies : {},
          winnerIds: revealed ? g.winnerIds : []
        } satisfies MostLikelyState;
        break;
      }

      case 'impostor': {
        const isImpostor = g.impostorIds.includes(viewerId);
        const revealed = g.phase === 'reveal';
        sanitizedGame = {
          kind: 'impostor',
          phase: g.phase,
          category: g.category,
          secretWord: !isImpostor || revealed ? g.secretWord : null,
          impostorIds: revealed ? g.impostorIds : isImpostor ? g.impostorIds : [],
          isImpostor,
          roundNumber: g.roundNumber,
          clues: g.clues,
          votes: revealed ? g.votes : {},
          voteCount: Object.keys(g.votes).length,
          myVote: g.votes[viewerId] ?? null,
          accusedId: g.accusedId,
          winner: g.winner,
          winReason: g.winReason
        } satisfies ImpostorState;
        break;
      }

      case 'tilt-it': {
        const guesser = room.players[g.guesserIndex % Math.max(1, room.players.length)];
        const isGuesser = guesser?.id === viewerId;
        const hideWord = g.phase === 'playing' && isGuesser && !g.passThePhone;
        sanitizedGame = {
          kind: 'tilt-it',
          phase: g.phase,
          category: g.category,
          roundDurationSec: g.roundDurationSec,
          passThePhone: g.passThePhone,
          guesserIndex: g.guesserIndex,
          guesserId: guesser?.id ?? '',
          currentWord: hideWord ? null : g.currentWord,
          customWordsCount: g.customWords.length,
          endsAt: g.endsAt,
          roundResults: g.roundResults,
          cluesStream: g.cluesStream,
          roundScore: g.roundScore
        } satisfies TiltItState;
        break;
      }

      case 'who-am-i': {
        const masked: Record<string, string | null> = {};
        for (const p of room.players) {
          const val = g.identities[p.id] ?? null;
          masked[p.id] =
            p.id === viewerId && g.phase !== 'reveal' && !g.solvedIds.includes(viewerId)
              ? null
              : val;
        }
        sanitizedGame = {
          kind: 'who-am-i',
          phase: g.phase,
          assignMode: g.assignMode,
          starterId: g.starterId,
          hostAssignerId: g.hostAssignerId,
          hostSubmittedOthers: g.hostSubmittedOthers,
          hostIdentitySubmitted: g.hostIdentitySubmitted,
          identities: masked,
          feed: g.feed.map((e) => {
            const vals = Object.values(e.replies);
            return {
              id: e.id,
              authorId: e.authorId,
              authorName: e.authorName,
              text: e.text,
              kind: e.kind,
              yesCount: vals.filter((v) => v === 'yes').length,
              noCount: vals.filter((v) => v === 'no').length,
              myReply: e.replies[viewerId] ?? null
            };
          }),
          solvedIds: g.solvedIds
        } satisfies WhoAmIState;
        break;
      }
    }
  }

  return {
    roomCode: room.roomCode,
    targetPlayers: room.targetPlayers,
    selectedGame: room.selectedGame,
    status: room.status,
    ultraSpicyUnlocked: room.ultraSpicyUnlocked,
    players: room.players,
    chat: room.chat.slice(-40),
    activeGame: sanitizedGame,
    yourPlayerId: viewerId,
    serverNow: now
  };
}
