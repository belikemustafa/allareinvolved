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
    tagline: 'Chill, Spicy, Famous Movies & locked 18+ Ultra Spicy prompts — vote and crown a friend.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-mostlikely)',
    badge: 'Ultra Spicy 🔞',
    steps: [
      {
        title: 'Pick Your Vibe',
        description:
          'Switch between Chill, Spicy, Famous Movies, or unlock 18+ Ultra Spicy with the passcode — or add your own questions.'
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
    tagline: 'Everyone gets the secret word — except one faker. Includes Movies, Spicy & Ultra Spicy.',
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
    tagline: 'Fast 60-second guessing with Mix, Movies, Spicy & Ultra Spicy decks — tilt or tap.',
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
    tagline: 'Let the computer generate forehead names or let the host type them while a random friend names the host.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-whoami)',
    badge: 'Custom Names',
    steps: [
      {
        title: 'Pick Computer or Host Names',
        description:
          'Generate famous characters automatically, or let the starter type everyone’s name while a random friend types the starter’s.'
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
