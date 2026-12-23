import type { GameId } from '../../worker/types';

export interface HowToStep {
  title: string;
  description: string;
}

export interface GameMeta {
  id: GameId;
  name: string;
  tagline: string;
  minPlayers: number;
  maxPlayers: number;
  cardColorVar: string;
  badge?: string;
  steps: HowToStep[];
}

export const GAMES_CATALOG: GameMeta[] = [
  {
    id: 'most-likely',
    name: 'Most Likely',
    tagline: 'Chill or Naughty party prompts — vote in secret and crown a friend.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-mostlikely)',
    badge: 'Spicy 🔥',
    steps: [
      {
        title: 'Pick Your Vibe',
        description: 'Switch anytime between Chill, Naughty 🔥, or Mix — or add your own custom questions.'
      },
      {
        title: 'Vote in Secret',
        description: 'Tap the friend in the room who fits the prompt best.'
      },
      {
        title: 'Watch the Bar Race',
        description: 'Votes reveal together at 24fps and crown the room favorite!'
      }
    ]
  },
  {
    id: 'impostor',
    name: 'Impostor',
    tagline: 'Everyone gets the secret word — except one faker trying to blend in.',
    minPlayers: 3,
    maxPlayers: 12,
    cardColorVar: 'var(--card-impostor)',
    badge: 'Classic',
    steps: [
      {
        title: 'Peek Your Card',
        description: 'Tap to see the secret word — unless you drew the Impostor card!'
      },
      {
        title: 'Drop Clues',
        description: 'Say clues out loud or type them into the shared clue board anytime.'
      },
      {
        title: 'Vote the Faker',
        description: 'Tap who seems suspicious to unmask the Impostor and score points.'
      }
    ]
  },
  {
    id: 'tilt-it',
    name: 'Tilt It',
    tagline: 'Fast 60-second guessing — tilt your phone or tap Got It & Skip.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-tilt)',
    badge: 'Fast',
    steps: [
      {
        title: 'Hit GO!',
        description: 'Friends see the word while the guesser tries to figure it out before time runs out.'
      },
      {
        title: 'Give Clues',
        description: 'Shout hints aloud or drop quick typed clues right on screen.'
      },
      {
        title: 'Got It or Skip',
        description: 'Tilt phone down (or tap Got It) to score, tilt up (or tap Skip) for the next word.'
      }
    ]
  },
  {
    id: 'who-am-i',
    name: 'Who am I?',
    tagline: 'See every friend’s secret character on their forehead — just not your own.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-whoami)',
    badge: 'Fun',
    steps: [
      {
        title: 'Check the Board',
        description: 'Everyone gets a famous character pinned to their card — yours is hidden as ???.'
      },
      {
        title: 'Ask or Drop Clues',
        description: 'Ask yes/no questions out loud or post questions & clues right in the live feed.'
      },
      {
        title: 'Guess & Reveal',
        description: 'Type your guess whenever you think you know who you are!'
      }
    ]
  }
];

export function getGameMeta(id: GameId): GameMeta {
  return GAMES_CATALOG.find((g) => g.id === id) ?? GAMES_CATALOG[0];
}
