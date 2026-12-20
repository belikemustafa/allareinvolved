import {
  ALL_AVATARS,
  BLUFF_STARTER_IDEAS,
  BOT_NAMES,
  IMPOSTOR_DECKS,
  MOST_LIKELY_PROMPTS,
  ONE_IN_HUNDRED_PROMPTS,
  SPECTRUM_PAIRS,
  TILT_DECKS,
  WHO_AM_I_IDENTITIES,
  type SurveyPrompt
} from '../src/data/decks';
import type {
  ActiveGameState,
  AvatarId,
  BluffCheckState,
  ChatMessage,
  GameId,
  ImpostorState,
  MostLikelyState,
  OneInHundredRevealEntry,
  OneInHundredState,
  Player,
  PlayStyle,
  RoomSnapshot,
  SpectrumState,
  TiltItState,
  WhoAmIState
} from './types';

/* Internal full room state (never sent raw to clients; always sanitized per playerId) */
export interface InternalImpostor {
  kind: 'impostor';
  phase: ImpostorState['phase'];
  mode: 'one-word' | 'qa';
  category: string;
  secretWord: string;
  impostorIds: string[];
  showCategoryHint: boolean;
  roundNumber: number;
  turnOrder: string[];
  currentTurnIndex: number;
  clues: { playerId: string; playerName: string; text: string; spoken: boolean }[];
  votes: Record<string, string>;
  accusedId: string | null;
  impostorGuess: string | null;
  winner: 'group' | 'impostors' | null;
  winReason: string | null;
  readyIds: string[];
}

export interface InternalTiltIt {
  kind: 'tilt-it';
  phase: TiltItState['phase'];
  category: string;
  roundDurationSec: number;
  passThePhone: boolean;
  guesserIndex: number;
  deck: string[];
  currentWord: string | null;
  endsAt: number | null;
  roundResults: { word: string; outcome: 'correct' | 'skip' }[];
  cluesStream: { id: string; playerName: string; text: string }[];
  roundScore: number;
}

export interface InternalWhoAmI {
  kind: 'who-am-i';
  phase: WhoAmIState['phase'];
  assignMode: 'auto' | 'custom';
  identities: Record<string, string>;
  customSubmittedIds: string[];
  turnOrder: string[];
  currentTurnIndex: number;
  currentQuestion: WhoAmIState['currentQuestion'];
  questionLog: WhoAmIState['questionLog'];
  guesses: Record<string, string>;
  solvedIds: string[];
  scoresAwarded: Record<string, number>;
}

export interface InternalOneInHundred {
  kind: 'one-in-hundred';
  phase: OneInHundredState['phase'];
  roundNumber: number;
  prompt: SurveyPrompt;
  answers: Record<string, string>;
  revealEntries: OneInHundredRevealEntry[];
  revealIndex: number;
}

export interface InternalSpectrum {
  kind: 'spectrum';
  phase: SpectrumState['phase'];
  roundNumber: number;
  psychicId: string;
  leftLabel: string;
  rightLabel: string;
  target: number;
  clue: string | null;
  spokenClue: boolean;
  guesses: Record<string, number>;
  pointsAwarded: Record<string, number>;
}

export interface InternalBluffCheck {
  kind: 'bluff-check';
  phase: BluffCheckState['phase'];
  roundNumber: number;
  hotSeatId: string;
  statements: string[];
  lieIndex: number;
  votes: Record<string, number>;
  pointsAwarded: Record<string, number>;
}

export interface InternalMostLikely {
  kind: 'most-likely';
  phase: MostLikelyState['phase'];
  roundNumber: number;
  prompt: string;
  votes: Record<string, string>;
  tallies: Record<string, number>;
  winnerIds: string[];
  pointsAwarded: Record<string, number>;
}

export type InternalGameState =
  | InternalImpostor
  | InternalTiltIt
  | InternalWhoAmI
  | InternalOneInHundred
  | InternalSpectrum
  | InternalBluffCheck
  | InternalMostLikely;

export interface InternalRoom {
  roomCode: string;
  targetPlayers: number;
  playStyle: PlayStyle;
  selectedGame: GameId;
  status: 'lobby' | 'playing';
  players: Player[];
  chat: ChatMessage[];
  activeGame: InternalGameState | null;
  usedPromptIds: string[];
  roundCounter: number;
}

export function createEmptyRoom(roomCode: string): InternalRoom {
  return {
    roomCode,
    targetPlayers: 4,
    playStyle: 'mixed',
    selectedGame: 'impostor',
    status: 'lobby',
    players: [],
    chat: [],
    activeGame: null,
    usedPromptIds: [],
    roundCounter: 0
  };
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

export function scoreOneInHundredEntries(
  prompt: SurveyPrompt,
  players: Player[],
  answers: Record<string, string>
): OneInHundredRevealEntry[] {
  const canonicalByPlayer: Record<string, string> = {};
  const counts: Record<string, number> = {};

  for (const p of players) {
    const raw = (answers[p.id] ?? '').trim();
    const norm = normalizeText(raw);
    const canonical = norm ? (prompt.aliases?.[norm] ?? norm) : '';
    canonicalByPlayer[p.id] = canonical;
    if (canonical) {
      counts[canonical] = (counts[canonical] ?? 0) + 1;
    }
  }

  return players.map((p) => {
    const raw = (answers[p.id] ?? '').trim();
    const canonical = canonicalByPlayer[p.id];
    if (!canonical || canonical.length < 2) {
      return {
        playerId: p.id,
        playerName: p.name,
        answer: raw || '(no answer)',
        popularity: 100,
        isDuplicate: false,
        points: 0
      };
    }

    let popularity: number;
    if (canonical in prompt.answers) {
      popularity = prompt.answers[canonical];
    } else {
      // Partial substring match against known survey answers (e.g. "green apple" -> apple)
      const matchedKey = Object.keys(prompt.answers).find(
        (k) => canonical.includes(k) || (canonical.length >= 4 && k.includes(canonical))
      );
      if (matchedKey) {
        popularity = Math.max(1, prompt.answers[matchedKey] - 6);
      } else {
        // Creative unlisted valid answer: deterministic rare score 2..9
        let hash = 0;
        for (let i = 0; i < canonical.length; i++) {
          hash = (hash * 31 + canonical.charCodeAt(i)) % 997;
        }
        popularity = 2 + (hash % 8);
      }
    }

    const isDuplicate = (counts[canonical] ?? 0) > 1;
    const basePoints = Math.max(0, 100 - popularity);
    const points = isDuplicate ? Math.floor(basePoints / 2) : basePoints;

    return {
      playerId: p.id,
      playerName: p.name,
      answer: raw,
      popularity,
      isDuplicate,
      points
    };
  });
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

export function startGameInRoom(
  room: InternalRoom,
  gameId: GameId,
  options: Record<string, unknown> = {}
): string | null {
  room.selectedGame = gameId;
  room.roundCounter += 1;

  if (room.players.length < 2) {
    return 'Invite at least 1 friend or add a bot to start playing!';
  }

  switch (gameId) {
    case 'impostor': {
      if (room.players.length < 3) {
        return 'Impostor needs at least 3 players — invite a friend or tap "+ Add Bot"!';
      }
      const categories = Object.keys(IMPOSTOR_DECKS);
      const requestedCat = typeof options.category === 'string' && IMPOSTOR_DECKS[options.category]
        ? options.category
        : pickRandom(categories);
      const secretWord = pickRandom(IMPOSTOR_DECKS[requestedCat]);
      const mode: 'one-word' | 'qa' = options.mode === 'qa' ? 'qa' : 'one-word';
      const numImpostors =
        options.impostorCount === 2 && room.players.length >= 6 ? 2 : 1;
      const shuffledIds = shuffle(room.players.map((p) => p.id));
      const impostorIds = shuffledIds.slice(0, numImpostors);
      const turnOrder = shuffle(room.players.map((p) => p.id));

      room.activeGame = {
        kind: 'impostor',
        phase: 'roles',
        mode,
        category: requestedCat,
        secretWord,
        impostorIds,
        showCategoryHint: options.showCategoryHint !== false,
        roundNumber: room.roundCounter,
        turnOrder,
        currentTurnIndex: 0,
        clues: [],
        votes: {},
        accusedId: null,
        impostorGuess: null,
        winner: null,
        winReason: null,
        readyIds: room.players.filter((p) => p.isBot).map((p) => p.id)
      };
      break;
    }

    case 'tilt-it': {
      const cat =
        typeof options.category === 'string' && TILT_DECKS[options.category]
          ? options.category
          : 'Mix';
      const duration =
        typeof options.roundDurationSec === 'number' &&
        [30, 60, 90].includes(options.roundDurationSec)
          ? options.roundDurationSec
          : 60;
      const passThePhone = Boolean(options.passThePhone);
      const deck = shuffle(TILT_DECKS[cat]);
      const prevGuesserIdx =
        room.activeGame?.kind === 'tilt-it'
          ? (room.activeGame.guesserIndex + 1) % room.players.length
          : 0;

      room.activeGame = {
        kind: 'tilt-it',
        phase: 'ready',
        category: cat,
        roundDurationSec: duration,
        passThePhone,
        guesserIndex: prevGuesserIdx,
        deck,
        currentWord: null,
        endsAt: null,
        roundResults: [],
        cluesStream: [],
        roundScore: 0
      };
      break;
    }

    case 'who-am-i': {
      const assignMode: 'auto' | 'custom' = options.assignMode === 'custom' ? 'custom' : 'auto';
      const shuffledIds = shuffle(WHO_AM_I_IDENTITIES);
      const identities: Record<string, string> = {};
      const customSubmittedIds: string[] = [];

      if (assignMode === 'auto') {
        room.players.forEach((p, idx) => {
          identities[p.id] = shuffledIds[idx % shuffledIds.length];
        });
      } else {
        // Bots auto-assign the player after them
        room.players.forEach((p, idx) => {
          if (p.isBot) {
            const target = room.players[(idx + 1) % room.players.length];
            identities[target.id] = shuffledIds[idx % shuffledIds.length];
            customSubmittedIds.push(p.id);
          }
        });
      }

      room.activeGame = {
        kind: 'who-am-i',
        phase: assignMode === 'auto' ? 'ask' : 'assign',
        assignMode,
        identities,
        customSubmittedIds,
        turnOrder: room.players.map((p) => p.id),
        currentTurnIndex: 0,
        currentQuestion: null,
        questionLog: [],
        guesses: {},
        solvedIds: [],
        scoresAwarded: {}
      };
      break;
    }

    case 'one-in-hundred': {
      const freshPrompts = ONE_IN_HUNDRED_PROMPTS.filter(
        (p) => !room.usedPromptIds.includes(p.id)
      );
      const pool = freshPrompts.length > 0 ? freshPrompts : ONE_IN_HUNDRED_PROMPTS;
      if (freshPrompts.length === 0) room.usedPromptIds = [];
      const prompt = pickRandom(pool);
      room.usedPromptIds.push(prompt.id);

      const answers: Record<string, string> = {};
      const keys = Object.keys(prompt.answers);
      for (const p of room.players) {
        if (p.isBot) {
          const picked = pickRandom(keys);
          answers[p.id] = picked.replace(/\b\w/g, (c) => c.toUpperCase());
        }
      }

      room.activeGame = {
        kind: 'one-in-hundred',
        phase: 'answer',
        roundNumber: room.roundCounter,
        prompt,
        answers,
        revealEntries: [],
        revealIndex: 0
      };
      break;
    }

    case 'spectrum': {
      const [leftLabel, rightLabel] = pickRandom(SPECTRUM_PAIRS);
      const prevIdx =
        room.activeGame?.kind === 'spectrum'
          ? room.players.findIndex((p) => p.id === room.activeGame!.kind && false)
          : -1;
      const psychic = room.players[(room.roundCounter - 1) % room.players.length];
      void prevIdx;
      const target = 10 + Math.floor(Math.random() * 81); // 10..90
      const game: InternalSpectrum = {
        kind: 'spectrum',
        phase: 'clue',
        roundNumber: room.roundCounter,
        psychicId: psychic.id,
        leftLabel,
        rightLabel,
        target,
        clue: null,
        spokenClue: false,
        guesses: {},
        pointsAwarded: {}
      };
      room.activeGame = game;
      if (psychic.isBot) {
        const autoCue =
          target < 30
            ? `Definitely closer to ${leftLabel}`
            : target > 70
              ? `Leaning hard toward ${rightLabel}`
              : `Right around the middle vibe`;
        game.clue = autoCue;
        game.phase = 'guess';
        fillSpectrumBotGuesses(room, game);
      }
      break;
    }

    case 'bluff-check': {
      const hotSeat = room.players[(room.roundCounter - 1) % room.players.length];
      const game: InternalBluffCheck = {
        kind: 'bluff-check',
        phase: 'compose',
        roundNumber: room.roundCounter,
        hotSeatId: hotSeat.id,
        statements: [],
        lieIndex: 0,
        votes: {},
        pointsAwarded: {}
      };
      room.activeGame = game;
      if (hotSeat.isBot) {
        const idea = pickRandom(BLUFF_STARTER_IDEAS);
        const combined = shuffle([
          { text: idea.truths[0], isLie: false },
          { text: idea.truths[1], isLie: false },
          { text: idea.bluff, isLie: true }
        ]);
        game.statements = combined.map((c) => c.text);
        game.lieIndex = combined.findIndex((c) => c.isLie);
        game.phase = 'vote';
        fillBluffBotVotes(room, game);
      }
      break;
    }

    case 'most-likely': {
      const customPrompt =
        typeof options.prompt === 'string' && options.prompt.trim().length > 4
          ? options.prompt.trim()
          : null;
      const prompt = customPrompt ?? pickRandom(MOST_LIKELY_PROMPTS);
      const votes: Record<string, string> = {};
      for (const p of room.players) {
        if (p.isBot) {
          votes[p.id] = pickRandom(room.players).id;
        }
      }
      room.activeGame = {
        kind: 'most-likely',
        phase: 'vote',
        roundNumber: room.roundCounter,
        prompt,
        votes,
        tallies: {},
        winnerIds: [],
        pointsAwarded: {}
      };
      break;
    }
  }

  room.status = 'playing';
  return null;
}

function fillSpectrumBotGuesses(room: InternalRoom, game: InternalSpectrum) {
  for (const p of room.players) {
    if (p.isBot && p.id !== game.psychicId && !(p.id in game.guesses)) {
      const jitter = Math.floor((Math.random() - 0.5) * 34);
      game.guesses[p.id] = Math.max(0, Math.min(100, game.target + jitter));
    }
  }
}

function fillBluffBotVotes(room: InternalRoom, game: InternalBluffCheck) {
  for (const p of room.players) {
    if (p.isBot && p.id !== game.hotSeatId && !(p.id in game.votes)) {
      game.votes[p.id] = Math.floor(Math.random() * 3);
    }
  }
}

function advanceImpostorBotTurns(room: InternalRoom, game: InternalImpostor) {
  const genericCivilianClues = [
    'Classic', 'Familiar', 'Iconic', 'Everyday', 'Memorable', 'Distinct', 'Popular', 'Clever'
  ];
  const genericImpostorClues = [
    'Interesting', 'Vibes', 'Useful', 'Nice', 'Fun', 'Cool', 'Wild', 'Mood'
  ];

  while (game.phase === 'clues' && game.currentTurnIndex < game.turnOrder.length) {
    const activeId = game.turnOrder[game.currentTurnIndex];
    const player = room.players.find((p) => p.id === activeId);
    if (!player || !player.isBot) break;

    const isImp = game.impostorIds.includes(player.id);
    const clueText = isImp
      ? pickRandom(genericImpostorClues)
      : game.mode === 'qa'
        ? `Could you spot this near ${game.category.toLowerCase()}?`
        : pickRandom(genericCivilianClues);

    game.clues.push({
      playerId: player.id,
      playerName: player.name,
      text: clueText,
      spoken: false
    });
    game.currentTurnIndex += 1;
  }
}

function fillImpostorBotVotes(room: InternalRoom, game: InternalImpostor) {
  for (const p of room.players) {
    if (p.isBot && !(p.id in game.votes)) {
      const candidates = room.players.filter((other) => other.id !== p.id);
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
    const accused = room.players.find((p) => p.id === game.accusedId);
    if (accused?.isBot) {
      // Bot takes a random stab from the same category
      const guess = pickRandom(IMPOSTOR_DECKS[game.category] ?? ['Mystery']);
      resolveImpostorGuess(room, game, guess);
    } else {
      game.phase = 'impostor-guess';
    }
  } else {
    game.winner = 'impostors';
    game.winReason = isTie
      ? 'Vote ended in a tie — the Impostor slipped away!'
      : 'The group voted out an innocent player — Impostors win!';
    for (const impId of game.impostorIds) {
      const p = room.players.find((pl) => pl.id === impId);
      if (p) p.score += 3;
    }
    game.phase = 'reveal';
  }
}

function resolveImpostorGuess(room: InternalRoom, game: InternalImpostor, guess: string) {
  game.impostorGuess = guess.trim();
  const matched =
    normalizeText(game.impostorGuess) === normalizeText(game.secretWord) &&
    game.impostorGuess.length > 0;
  if (matched) {
    game.winner = 'impostors';
    game.winReason = `Unmasked, but guessed "${game.secretWord}" right at the buzzer!`;
    for (const impId of game.impostorIds) {
      const p = room.players.find((pl) => pl.id === impId);
      if (p) p.score += 4;
    }
  } else {
    game.winner = 'group';
    game.winReason = `Impostor caught and missed the secret word ("${game.secretWord}")!`;
    for (const p of room.players) {
      if (!game.impostorIds.includes(p.id)) p.score += 2;
    }
  }
  game.phase = 'reveal';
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

  /* ==================== 1. IMPOSTOR ==================== */
  if (game.kind === 'impostor') {
    if (action === 'ready' && game.phase === 'roles') {
      if (!game.readyIds.includes(playerId)) game.readyIds.push(playerId);
      if (game.readyIds.length >= room.players.length) {
        game.phase = 'clues';
        advanceImpostorBotTurns(room, game);
      }
      return null;
    }
    if (action === 'begin_clues' && game.phase === 'roles') {
      game.phase = 'clues';
      advanceImpostorBotTurns(room, game);
      return null;
    }
    if (action === 'submit_clue' && game.phase === 'clues') {
      const activeId = game.turnOrder[game.currentTurnIndex];
      if (activeId !== playerId && !actor.isHost) return 'Wait for your turn!';
      const spoken = Boolean(payload.spoken);
      const rawText = typeof payload.text === 'string' ? payload.text.trim() : '';
      const text = spoken && !rawText ? '(Spoke clue out loud)' : rawText;
      if (!text) return 'Enter a clue or tap "Spoke Out Loud".';
      const speaker = room.players.find((p) => p.id === activeId) ?? actor;
      game.clues.push({
        playerId: speaker.id,
        playerName: speaker.name,
        text: text.slice(0, 120),
        spoken
      });
      game.currentTurnIndex += 1;
      advanceImpostorBotTurns(room, game);
      return null;
    }
    if (action === 'another_clue_round' && game.phase === 'clues') {
      game.currentTurnIndex = 0;
      advanceImpostorBotTurns(room, game);
      return null;
    }
    if (action === 'start_vote' && (game.phase === 'clues' || game.phase === 'roles')) {
      game.phase = 'vote';
      fillImpostorBotVotes(room, game);
      return null;
    }
    if (action === 'cast_vote' && game.phase === 'vote') {
      const targetId = typeof payload.targetId === 'string' ? payload.targetId : '';
      if (!room.players.some((p) => p.id === targetId)) return 'Invalid vote target';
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
    if (action === 'impostor_guess' && game.phase === 'impostor-guess') {
      const guess = typeof payload.guess === 'string' ? payload.guess : '';
      resolveImpostorGuess(room, game, guess);
      return null;
    }
    return null;
  }

  /* ==================== 2. TILT IT ==================== */
  if (game.kind === 'tilt-it') {
    const guesser = room.players[game.guesserIndex % room.players.length];
    if (action === 'update_settings' && game.phase === 'ready') {
      if (typeof payload.category === 'string' && TILT_DECKS[payload.category]) {
        game.category = payload.category;
        game.deck = shuffle(TILT_DECKS[payload.category]);
      }
      if (
        typeof payload.roundDurationSec === 'number' &&
        [30, 60, 90].includes(payload.roundDurationSec)
      ) {
        game.roundDurationSec = payload.roundDurationSec;
      }
      if (typeof payload.passThePhone === 'boolean') {
        game.passThePhone = payload.passThePhone;
      }
      return null;
    }
    if (action === 'begin_round' && game.phase === 'ready') {
      if (game.deck.length < 5) {
        game.deck = shuffle(TILT_DECKS[game.category] ?? TILT_DECKS.Mix);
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
      if (playerId !== guesser.id && !actor.isHost) {
        return 'Only the active guesser or host can tilt/score!';
      }
      const outcome: 'correct' | 'skip' = payload.outcome === 'correct' ? 'correct' : 'skip';
      if (game.currentWord) {
        game.roundResults.push({ word: game.currentWord, outcome });
        if (outcome === 'correct') game.roundScore += 1;
      }
      if (game.deck.length === 0) {
        game.deck = shuffle(TILT_DECKS[game.category] ?? TILT_DECKS.Mix);
      }
      game.currentWord = game.deck.pop() ?? 'Encore';
      game.cluesStream = [];
      return null;
    }
    if (action === 'send_clue' && game.phase === 'playing') {
      if (playerId === guesser.id) return 'You are the guesser!';
      const text = typeof payload.text === 'string' ? payload.text.trim() : '';
      if (!text) return null;
      game.cluesStream.push({
        id: crypto.randomUUID().slice(0, 8),
        playerName: actor.name,
        text: text.slice(0, 100)
      });
      if (game.cluesStream.length > 12) game.cluesStream.shift();
      return null;
    }
    if (action === 'finish_round' && game.phase === 'playing') {
      game.phase = 'round-summary';
      game.endsAt = null;
      guesser.score += game.roundScore;
      return null;
    }
    if (action === 'next_player' && game.phase === 'round-summary') {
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

  /* ==================== 3. WHO AM I? ==================== */
  if (game.kind === 'who-am-i') {
    if (action === 'submit_custom_identity' && game.phase === 'assign') {
      const targetId = typeof payload.targetId === 'string' ? payload.targetId : '';
      const identity = typeof payload.identity === 'string' ? payload.identity.trim() : '';
      if (!targetId || targetId === playerId || !identity) {
        return 'Enter a character or person for your friend!';
      }
      game.identities[targetId] = identity.slice(0, 60);
      if (!game.customSubmittedIds.includes(playerId)) {
        game.customSubmittedIds.push(playerId);
      }
      if (game.customSubmittedIds.length >= room.players.length) {
        game.phase = 'ask';
      }
      return null;
    }
    if (action === 'force_start_ask' && game.phase === 'assign') {
      const fallback = shuffle(WHO_AM_I_IDENTITIES);
      room.players.forEach((p, idx) => {
        if (!game.identities[p.id]) {
          game.identities[p.id] = fallback[idx % fallback.length];
        }
      });
      game.phase = 'ask';
      return null;
    }
    if (action === 'ask_question' && game.phase === 'ask') {
      const activeId = game.turnOrder[game.currentTurnIndex % game.turnOrder.length];
      if (activeId !== playerId && !actor.isHost) return 'Wait for your turn to ask!';
      const spoken = Boolean(payload.spoken);
      const rawText = typeof payload.text === 'string' ? payload.text.trim() : '';
      const text = spoken && !rawText ? '(Asked yes/no question out loud)' : rawText;
      if (!text) return 'Type a yes/no question or tap "Asked Out Loud"!';

      const answers: Record<string, 'yes' | 'no' | 'maybe'> = {};
      for (const p of room.players) {
        if (p.isBot && p.id !== activeId) {
          answers[p.id] = Math.random() < 0.52 ? 'yes' : 'no';
        }
      }
      game.currentQuestion = {
        id: crypto.randomUUID().slice(0, 8),
        askerId: activeId,
        text: text.slice(0, 140),
        spoken,
        answers
      };
      return null;
    }
    if (action === 'answer_question' && game.phase === 'ask' && game.currentQuestion) {
      if (playerId === game.currentQuestion.askerId) return 'Others answer your question!';
      const v = payload.answer;
      if (v !== 'yes' && v !== 'no' && v !== 'maybe') return null;
      game.currentQuestion.answers[playerId] = v;
      return null;
    }
    if (action === 'resolve_question' && game.phase === 'ask') {
      let verdict: 'yes' | 'no' | 'maybe';
      if (payload.verdict === 'yes' || payload.verdict === 'no' || payload.verdict === 'maybe') {
        verdict = payload.verdict;
      } else if (game.currentQuestion) {
        const vals = Object.values(game.currentQuestion.answers);
        const yesCount = vals.filter((v) => v === 'yes').length;
        const noCount = vals.filter((v) => v === 'no').length;
        verdict = yesCount > noCount ? 'yes' : noCount > yesCount ? 'no' : 'maybe';
      } else {
        verdict = 'no';
      }

      const activeId = game.turnOrder[game.currentTurnIndex % game.turnOrder.length];
      const asker = room.players.find((p) => p.id === activeId);
      game.questionLog.unshift({
        askerId: activeId,
        askerName: asker?.name ?? 'Player',
        text: game.currentQuestion?.text ?? '(Spoken question)',
        verdict
      });
      if (game.questionLog.length > 20) game.questionLog.pop();
      game.currentQuestion = null;

      // Rule 3: "If you get a 'yes' answer, you can ask another question. If 'no', it's the next player's turn"
      if (verdict !== 'yes') {
        advanceWhoAmITurn(room, game);
      }
      return null;
    }
    if (action === 'guess_identity' && game.phase === 'ask') {
      const guess = typeof payload.guess === 'string' ? payload.guess.trim() : '';
      if (!guess) return 'Type who you think you are!';
      game.guesses[playerId] = guess;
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
        game.scoresAwarded[playerId] = 3;
        actor.score += 3;
        if (game.turnOrder[game.currentTurnIndex % game.turnOrder.length] === playerId) {
          advanceWhoAmITurn(room, game);
        }
        const humansLeft = room.players.filter((p) => !p.isBot && !game.solvedIds.includes(p.id));
        if (humansLeft.length === 0) {
          game.phase = 'reveal';
        }
      } else {
        // Missed guess passes turn if it was their turn
        if (game.turnOrder[game.currentTurnIndex % game.turnOrder.length] === playerId) {
          advanceWhoAmITurn(room, game);
        }
      }
      return null;
    }
    if (action === 'reveal_all' && game.phase === 'ask') {
      game.phase = 'reveal';
      return null;
    }
    return null;
  }

  /* ==================== 4. 1 IN 100 ==================== */
  if (game.kind === 'one-in-hundred') {
    if (action === 'submit_answer' && game.phase === 'answer') {
      const answer = typeof payload.answer === 'string' ? payload.answer.trim() : '';
      if (!answer) return 'Type an answer first!';
      game.answers[playerId] = answer.slice(0, 60);
      if (Object.keys(game.answers).length >= room.players.length) {
        game.revealEntries = scoreOneInHundredEntries(game.prompt, room.players, game.answers);
        game.revealIndex = 0;
        game.phase = 'reveal';
      }
      return null;
    }
    if (action === 'start_reveal' && game.phase === 'answer') {
      game.revealEntries = scoreOneInHundredEntries(game.prompt, room.players, game.answers);
      game.revealIndex = 0;
      game.phase = 'reveal';
      return null;
    }
    if (action === 'next_reveal' && game.phase === 'reveal') {
      if (game.revealIndex + 1 < game.revealEntries.length) {
        game.revealIndex += 1;
      } else {
        for (const entry of game.revealEntries) {
          const p = room.players.find((pl) => pl.id === entry.playerId);
          if (p) p.score += entry.points;
        }
        game.phase = 'scoreboard';
      }
      return null;
    }
    return null;
  }

  /* ==================== 5. SPECTRUM DIAL ==================== */
  if (game.kind === 'spectrum') {
    if (action === 'submit_clue' && game.phase === 'clue') {
      if (playerId !== game.psychicId && !actor.isHost) {
        return 'Only the Psychic gives the clue!';
      }
      const spoken = Boolean(payload.spoken);
      const raw = typeof payload.clue === 'string' ? payload.clue.trim() : '';
      const clue = spoken && !raw ? '(Spoke clue out loud)' : raw;
      if (!clue) return 'Enter a clue or tap "Spoke Clue Out Loud"!';
      game.clue = clue.slice(0, 100);
      game.spokenClue = spoken;
      game.phase = 'guess';
      fillSpectrumBotGuesses(room, game);
      return null;
    }
    if (action === 'submit_guess' && game.phase === 'guess') {
      if (playerId === game.psychicId) return 'The Psychic does not guess!';
      const val = Number(payload.value);
      if (Number.isNaN(val)) return null;
      game.guesses[playerId] = Math.max(0, Math.min(100, Math.round(val)));
      const expectedGuessers = room.players.filter((p) => p.id !== game.psychicId).length;
      if (Object.keys(game.guesses).length >= expectedGuessers) {
        scoreSpectrumRound(room, game);
      }
      return null;
    }
    if (action === 'reveal' && game.phase === 'guess') {
      fillSpectrumBotGuesses(room, game);
      scoreSpectrumRound(room, game);
      return null;
    }
    return null;
  }

  /* ==================== 6. BLUFF CHECK ==================== */
  if (game.kind === 'bluff-check') {
    if (action === 'submit_statements' && game.phase === 'compose') {
      if (playerId !== game.hotSeatId && !actor.isHost) return 'Wait for the Hot Seat player!';
      const statements = Array.isArray(payload.statements)
        ? payload.statements.map((s) => String(s ?? '').trim().slice(0, 140))
        : [];
      const lieIndex = Number(payload.lieIndex);
      if (statements.length !== 3 || statements.some((s) => !s)) {
        return 'Fill in all 3 statements first!';
      }
      if (![0, 1, 2].includes(lieIndex)) return 'Pick which statement is the bluff!';
      game.statements = statements;
      game.lieIndex = lieIndex;
      game.phase = 'vote';
      fillBluffBotVotes(room, game);
      return null;
    }
    if (action === 'cast_vote' && game.phase === 'vote') {
      if (playerId === game.hotSeatId) return 'You are in the Hot Seat!';
      const idx = Number(payload.index);
      if (![0, 1, 2].includes(idx)) return null;
      game.votes[playerId] = idx;
      const expected = room.players.filter((p) => p.id !== game.hotSeatId).length;
      if (Object.keys(game.votes).length >= expected) {
        scoreBluffRound(room, game);
      }
      return null;
    }
    if (action === 'reveal' && game.phase === 'vote') {
      fillBluffBotVotes(room, game);
      scoreBluffRound(room, game);
      return null;
    }
    return null;
  }

  /* ==================== 7. MOST LIKELY ==================== */
  if (game.kind === 'most-likely') {
    if (action === 'cast_vote' && game.phase === 'vote') {
      const targetId = typeof payload.targetId === 'string' ? payload.targetId : '';
      if (!room.players.some((p) => p.id === targetId)) return 'Pick a player in the room!';
      game.votes[playerId] = targetId;
      if (Object.keys(game.votes).length >= room.players.length) {
        scoreMostLikelyRound(room, game);
      }
      return null;
    }
    if (action === 'reveal' && game.phase === 'vote') {
      scoreMostLikelyRound(room, game);
      return null;
    }
    return null;
  }

  return null;
}

function advanceWhoAmITurn(room: InternalRoom, game: InternalWhoAmI) {
  const n = game.turnOrder.length;
  for (let step = 1; step <= n; step++) {
    const nextIdx = (game.currentTurnIndex + step) % n;
    const candidateId = game.turnOrder[nextIdx];
    const candidate = room.players.find((p) => p.id === candidateId);
    if (candidate && !candidate.isBot && !game.solvedIds.includes(candidateId)) {
      game.currentTurnIndex = nextIdx;
      return;
    }
  }
  game.currentTurnIndex = (game.currentTurnIndex + 1) % n;
}

function scoreSpectrumRound(room: InternalRoom, game: InternalSpectrum) {
  const awarded: Record<string, number> = {};
  let bestGuesserPoints = 0;

  for (const [pid, guessVal] of Object.entries(game.guesses)) {
    const dist = Math.abs(guessVal - game.target);
    const pts = dist <= 5 ? 4 : dist <= 12 ? 3 : dist <= 20 ? 2 : 0;
    awarded[pid] = pts;
    if (pts > bestGuesserPoints) bestGuesserPoints = pts;
    const p = room.players.find((pl) => pl.id === pid);
    if (p) p.score += pts;
  }

  const psychicPts = bestGuesserPoints >= 4 ? 3 : bestGuesserPoints >= 2 ? 2 : 0;
  awarded[game.psychicId] = psychicPts;
  const psychic = room.players.find((p) => p.id === game.psychicId);
  if (psychic) psychic.score += psychicPts;

  game.pointsAwarded = awarded;
  game.phase = 'reveal';
}

function scoreBluffRound(room: InternalRoom, game: InternalBluffCheck) {
  const awarded: Record<string, number> = {};
  let fooledCount = 0;

  for (const [pid, voteIdx] of Object.entries(game.votes)) {
    if (voteIdx === game.lieIndex) {
      awarded[pid] = 2;
      const p = room.players.find((pl) => pl.id === pid);
      if (p) p.score += 2;
    } else {
      awarded[pid] = 0;
      fooledCount += 1;
    }
  }

  awarded[game.hotSeatId] = fooledCount;
  const hotSeat = room.players.find((p) => p.id === game.hotSeatId);
  if (hotSeat) hotSeat.score += fooledCount;

  game.pointsAwarded = awarded;
  game.phase = 'reveal';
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

  const awarded: Record<string, number> = {};
  for (const [voterId, targetId] of Object.entries(game.votes)) {
    const matched = winnerIds.includes(targetId);
    awarded[voterId] = matched ? 2 : 0;
    if (matched) {
      const p = room.players.find((pl) => pl.id === voterId);
      if (p) p.score += 2;
    }
  }

  game.tallies = tallies;
  game.winnerIds = winnerIds;
  game.pointsAwarded = awarded;
  game.phase = 'reveal';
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
      case 'impostor': {
        const isImpostor = g.impostorIds.includes(viewerId);
        const revealed = g.phase === 'reveal';
        sanitizedGame = {
          kind: 'impostor',
          phase: g.phase,
          mode: g.mode,
          category: g.category,
          secretWord: !isImpostor || revealed ? g.secretWord : null,
          impostorIds: revealed ? g.impostorIds : isImpostor ? g.impostorIds : [],
          isImpostor,
          showCategoryHint: g.showCategoryHint,
          roundNumber: g.roundNumber,
          turnOrder: g.turnOrder,
          currentTurnIndex: g.currentTurnIndex,
          clues: g.clues,
          votes: revealed || g.phase === 'impostor-guess' ? g.votes : {},
          voteCount: Object.keys(g.votes).length,
          accusedId: g.accusedId,
          impostorGuess: g.impostorGuess,
          winner: g.winner,
          winReason: g.winReason,
          readyIds: g.readyIds
        };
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
          deckRemaining: g.deck.length,
          endsAt: g.endsAt,
          roundResults: g.roundResults,
          cluesStream: g.cluesStream,
          roundScore: g.roundScore
        };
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
          identities: masked,
          customSubmittedIds: g.customSubmittedIds,
          turnOrder: g.turnOrder,
          currentTurnIndex: g.currentTurnIndex,
          currentQuestion: g.currentQuestion,
          questionLog: g.questionLog,
          guesses: g.guesses,
          solvedIds: g.solvedIds,
          scoresAwarded: g.scoresAwarded
        };
        break;
      }

      case 'one-in-hundred': {
        sanitizedGame = {
          kind: 'one-in-hundred',
          phase: g.phase,
          roundNumber: g.roundNumber,
          promptId: g.prompt.id,
          promptText: g.prompt.prompt,
          promptHint: g.prompt.hint,
          submittedIds: Object.keys(g.answers),
          myAnswer: g.answers[viewerId] ?? null,
          revealEntries: g.phase === 'answer' ? [] : g.revealEntries,
          revealIndex: g.revealIndex
        };
        break;
      }

      case 'spectrum': {
        const isPsychic = g.psychicId === viewerId;
        const revealed = g.phase === 'reveal';
        sanitizedGame = {
          kind: 'spectrum',
          phase: g.phase,
          roundNumber: g.roundNumber,
          psychicId: g.psychicId,
          leftLabel: g.leftLabel,
          rightLabel: g.rightLabel,
          target: isPsychic || revealed ? g.target : null,
          clue: g.clue,
          spokenClue: g.spokenClue,
          guesses: revealed ? g.guesses : {},
          submittedGuessIds: Object.keys(g.guesses),
          myGuess: viewerId in g.guesses ? g.guesses[viewerId] : null,
          pointsAwarded: g.pointsAwarded
        };
        break;
      }

      case 'bluff-check': {
        const isHotSeat = g.hotSeatId === viewerId;
        const revealed = g.phase === 'reveal';
        sanitizedGame = {
          kind: 'bluff-check',
          phase: g.phase,
          roundNumber: g.roundNumber,
          hotSeatId: g.hotSeatId,
          statements: g.statements,
          lieIndex: isHotSeat || revealed ? g.lieIndex : null,
          votes: revealed ? g.votes : viewerId in g.votes ? { [viewerId]: g.votes[viewerId] } : {},
          votedIds: Object.keys(g.votes),
          pointsAwarded: g.pointsAwarded
        };
        break;
      }

      case 'most-likely': {
        const revealed = g.phase === 'reveal';
        sanitizedGame = {
          kind: 'most-likely',
          phase: g.phase,
          roundNumber: g.roundNumber,
          prompt: g.prompt,
          votes: revealed ? g.votes : {},
          votedIds: Object.keys(g.votes),
          myVote: g.votes[viewerId] ?? null,
          tallies: revealed ? g.tallies : {},
          winnerIds: revealed ? g.winnerIds : [],
          pointsAwarded: g.pointsAwarded
        };
        break;
      }
    }
  }

  return {
    roomCode: room.roomCode,
    targetPlayers: room.targetPlayers,
    playStyle: room.playStyle,
    selectedGame: room.selectedGame,
    status: room.status,
    players: room.players,
    chat: room.chat.slice(-40),
    activeGame: sanitizedGame,
    yourPlayerId: viewerId,
    serverNow: now
  };
}
