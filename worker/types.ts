export type GameId = 'most-likely' | 'impostor' | 'tilt-it' | 'who-am-i';

export type MostLikelyPack = 'mix' | 'chill' | 'spicy' | 'movies' | 'ultra-spicy';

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

/* ==================== 4 SIMPLIFIED GAME STATES ==================== */

export interface MostLikelyState {
  kind: 'most-likely';
  phase: 'vote' | 'reveal';
  roundNumber: number;
  pack: MostLikelyPack;
  prompt: string;
  tag: 'chill' | 'spicy' | 'movies' | 'ultra-spicy';
  addedBy: string | null;
  customQueueCount: number;
  votes: Record<string, string>; // hidden until reveal
  votedIds: string[];
  myVote: string | null;
  tallies: Record<string, number>;
  winnerIds: string[];
}

export interface ImpostorState {
  kind: 'impostor';
  phase: 'play' | 'vote' | 'reveal';
  category: string;
  secretWord: string | null; // hidden from impostor until reveal
  impostorIds: string[];     // hidden from civilians until reveal
  isImpostor: boolean;
  roundNumber: number;
  clues: { id: string; playerId: string; playerName: string; text: string }[];
  votes: Record<string, string>;
  voteCount: number;
  myVote: string | null;
  accusedId: string | null;
  winner: 'group' | 'impostors' | null;
  winReason: string | null;
}

export interface TiltItState {
  kind: 'tilt-it';
  phase: 'ready' | 'playing' | 'summary';
  category: string;
  roundDurationSec: number;
  passThePhone: boolean;
  guesserIndex: number;
  guesserId: string;
  currentWord: string | null; // hidden from remote guesser unless passThePhone
  customWordsCount: number;
  endsAt: number | null;
  roundResults: { word: string; outcome: 'correct' | 'skip' }[];
  cluesStream: { id: string; playerName: string; text: string }[];
  roundScore: number;
}

export interface WhoAmIEntry {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  kind: 'question' | 'clue';
  yesCount: number;
  noCount: number;
  myReply: 'yes' | 'no' | null;
}

export interface WhoAmIState {
  kind: 'who-am-i';
  phase: 'choose-mode' | 'assign' | 'play' | 'reveal';
  assignMode: 'computer' | 'host';
  starterId: string;
  hostAssignerId: string | null; // random other player who types the starter's identity
  hostSubmittedOthers: boolean;
  hostIdentitySubmitted: boolean;
  identities: Record<string, string | null>; // own identity masked as null until solved/reveal
  feed: WhoAmIEntry[];
  solvedIds: string[];
}

export type ActiveGameState =
  | MostLikelyState
  | ImpostorState
  | TiltItState
  | WhoAmIState;

export interface RoomSnapshot {
  roomCode: string;
  targetPlayers: number;
  selectedGame: GameId;
  status: 'lobby' | 'playing';
  ultraSpicyUnlocked: boolean;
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
      selectedGame?: GameId;
    }
  | { type: 'update_room'; targetPlayers?: number; selectedGame?: GameId }
  | { type: 'unlock_ultra_spicy'; passcode: string }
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
