export type GameId =
  | 'impostor'
  | 'tilt-it'
  | 'who-am-i'
  | 'one-in-hundred'
  | 'spectrum'
  | 'bluff-check'
  | 'most-likely';

export type PlayStyle = 'mixed' | 'silent' | 'voice';

export type AvatarId =
  | 'cat'
  | 'fox'
  | 'frog'
  | 'ghost'
  | 'robot'
  | 'toast'
  | 'duck'
  | 'dino'
  | 'mushroom'
  | 'star'
  | 'octopus'
  | 'panda';

export interface Player {
  id: string;
  name: string;
  avatar: AvatarId;
  score: number;
  isHost: boolean;
  isBot: boolean;
  connected: boolean;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  timestamp: number;
}

export interface ReactionEvent {
  id: string;
  playerId: string;
  playerName: string;
  emoji: string;
  xPercent: number;
  timestamp: number;
}

/* ==================== GAME STATES ==================== */

export interface ImpostorState {
  kind: 'impostor';
  phase: 'roles' | 'clues' | 'vote' | 'impostor-guess' | 'reveal';
  mode: 'one-word' | 'qa';
  category: string;
  secretWord: string | null; // hidden from impostors until reveal
  impostorIds: string[];     // hidden from non-impostors until reveal
  isImpostor: boolean;
  showCategoryHint: boolean;
  roundNumber: number;
  turnOrder: string[];
  currentTurnIndex: number;
  clues: { playerId: string; playerName: string; text: string; spoken: boolean }[];
  votes: Record<string, string>; // voterId -> targetId
  voteCount: number;
  accusedId: string | null;
  impostorGuess: string | null;
  winner: 'group' | 'impostors' | null;
  winReason: string | null;
  readyIds: string[];
}

export interface TiltItState {
  kind: 'tilt-it';
  phase: 'setup' | 'ready' | 'playing' | 'round-summary';
  category: string;
  roundDurationSec: number;
  passThePhone: boolean;
  guesserIndex: number;
  guesserId: string;
  currentWord: string | null; // hidden from remote guesser unless passThePhone
  deckRemaining: number;
  endsAt: number | null;
  roundResults: { word: string; outcome: 'correct' | 'skip' }[];
  cluesStream: { id: string; playerName: string; text: string }[];
  roundScore: number;
}

export interface WhoAmIState {
  kind: 'who-am-i';
  phase: 'assign' | 'ask' | 'reveal';
  assignMode: 'auto' | 'custom';
  identities: Record<string, string | null>; // own entry masked as null until reveal
  customSubmittedIds: string[];
  turnOrder: string[];
  currentTurnIndex: number;
  currentQuestion: {
    id: string;
    askerId: string;
    text: string;
    spoken: boolean;
    answers: Record<string, 'yes' | 'no' | 'maybe'>;
  } | null;
  questionLog: {
    askerId: string;
    askerName: string;
    text: string;
    verdict: 'yes' | 'no' | 'maybe';
  }[];
  guesses: Record<string, string>; // playerId -> guessed identity
  solvedIds: string[];
  scoresAwarded: Record<string, number>;
}

export interface OneInHundredRevealEntry {
  playerId: string;
  playerName: string;
  answer: string;
  popularity: number; // 1..100 people who would say it (0 if invalid/blank)
  isDuplicate: boolean;
  points: number;
}

export interface OneInHundredState {
  kind: 'one-in-hundred';
  phase: 'answer' | 'reveal' | 'scoreboard';
  roundNumber: number;
  promptId: string;
  promptText: string;
  promptHint: string;
  submittedIds: string[];
  myAnswer: string | null;
  revealEntries: OneInHundredRevealEntry[];
  revealIndex: number;
}

export interface SpectrumState {
  kind: 'spectrum';
  phase: 'clue' | 'guess' | 'reveal';
  roundNumber: number;
  psychicId: string;
  leftLabel: string;
  rightLabel: string;
  target: number | null; // 0..100 hidden from guessers until reveal
  clue: string | null;
  spokenClue: boolean;
  guesses: Record<string, number>; // playerId -> 0..100 (hidden from others until reveal)
  submittedGuessIds: string[];
  myGuess: number | null;
  pointsAwarded: Record<string, number>;
}

export interface BluffCheckState {
  kind: 'bluff-check';
  phase: 'compose' | 'vote' | 'reveal';
  roundNumber: number;
  hotSeatId: string;
  statements: string[];
  lieIndex: number | null; // hidden until reveal (except hotSeat)
  votes: Record<string, number>; // playerId -> 0|1|2
  votedIds: string[];
  pointsAwarded: Record<string, number>;
}

export interface MostLikelyState {
  kind: 'most-likely';
  phase: 'vote' | 'reveal';
  roundNumber: number;
  prompt: string;
  votes: Record<string, string>; // voterId -> targetPlayerId (hidden until reveal)
  votedIds: string[];
  myVote: string | null;
  tallies: Record<string, number>;
  winnerIds: string[];
  pointsAwarded: Record<string, number>;
}

export type ActiveGameState =
  | ImpostorState
  | TiltItState
  | WhoAmIState
  | OneInHundredState
  | SpectrumState
  | BluffCheckState
  | MostLikelyState;

export interface RoomSnapshot {
  roomCode: string;
  targetPlayers: number;
  playStyle: PlayStyle;
  selectedGame: GameId;
  status: 'lobby' | 'playing';
  players: Player[];
  chat: ChatMessage[];
  activeGame: ActiveGameState | null;
  yourPlayerId: string;
  serverNow: number;
}

/* ==================== CLIENT -> SERVER MESSAGES ==================== */
export type ClientMessage =
  | {
      type: 'join';
      playerId: string;
      name: string;
      avatar: AvatarId;
      targetPlayers?: number;
      playStyle?: PlayStyle;
      selectedGame?: GameId;
    }
  | { type: 'update_room'; targetPlayers?: number; playStyle?: PlayStyle; selectedGame?: GameId }
  | { type: 'add_bot' }
  | { type: 'remove_bot'; botId: string }
  | { type: 'start_game'; gameId?: GameId; options?: Record<string, unknown> }
  | { type: 'return_lobby' }
  | { type: 'chat'; text: string }
  | { type: 'react'; emoji: string }
  | { type: 'game_action'; action: string; payload?: Record<string, unknown> };

/* ==================== SERVER -> CLIENT MESSAGES ==================== */
export type ServerMessage =
  | { type: 'state'; snapshot: RoomSnapshot }
  | { type: 'reaction'; reaction: ReactionEvent }
  | { type: 'toast'; text: string }
  | { type: 'error'; message: string };
