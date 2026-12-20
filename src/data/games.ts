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
  voiceFriendly: boolean;
  silentFriendly: boolean;
  steps: HowToStep[];
}

export const GAMES_CATALOG: GameMeta[] = [
  {
    id: 'impostor',
    name: 'Impostor',
    tagline: 'Everyone knows the secret word — except the fakers among you.',
    minPlayers: 3,
    maxPlayers: 12,
    cardColorVar: 'var(--card-impostor)',
    badge: 'Classic',
    voiceFriendly: true,
    silentFriendly: true,
    steps: [
      {
        title: 'Draw Roles',
        description:
          'Everyone draws a secret role. Most players see the secret word, while impostors see nothing.'
      },
      {
        title: 'Give Clues',
        description:
          'Take turns typing or saying hints about the secret word — impostors must fake it without knowing.'
      },
      {
        title: 'Unmask Impostors',
        description:
          'Discuss aloud or in chat and figure out who does not actually know the secret word.'
      },
      {
        title: 'Vote & Win',
        description:
          'If the group catches the impostor they still get one last guess! Stay hidden or guess the word to win.'
      },
      {
        title: 'Game Modes',
        description:
          'Play One-Word (each player gives a single related word) or Question-Answer (ask each other clues).'
      }
    ]
  },
  {
    id: 'tilt-it',
    name: 'Tilt It',
    tagline: 'Rapid-fire forehead guessing with live tilt controls or remote clues.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-tilt)',
    badge: 'Fast',
    voiceFriendly: true,
    silentFriendly: true,
    steps: [
      {
        title: 'Adjust Settings',
        description: 'Pick round length, word category, and Live Multi-Device or Pass-the-Phone mode.'
      },
      {
        title: 'Start Round',
        description:
          'The guesser hides their word (or holds phone to forehead) while everyone else sees the word.'
      },
      {
        title: 'Give Clues',
        description:
          'Other players shout clues aloud or fire rapid text hints without saying the word directly.'
      },
      {
        title: 'Tilt to Answer',
        description:
          'Tilt phone forward (down) or tap Got It for a correct guess; tilt backward (up) or tap Skip.'
      },
      {
        title: 'Score & Pass',
        description: 'When the timer hits zero, review your hits and pass the spotlight to the next player!'
      }
    ]
  },
  {
    id: 'who-am-i',
    name: 'Who am I?',
    tagline: 'Everyone sees your secret identity pinned to your forehead — except you.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-whoami)',
    badge: 'Classic',
    voiceFriendly: true,
    silentFriendly: true,
    steps: [
      {
        title: 'Assign Identities',
        description: 'Auto-deal famous characters or secretly write custom identities for each other.'
      },
      {
        title: 'Ask Questions',
        description:
          'Take turns asking yes/no questions aloud or in-app ("Am I alive?" "Am I fictional?").'
      },
      {
        title: 'Keep Going',
        description:
          'Get a "Yes" vote and you keep your turn for another question. Get a "No" and it passes on.'
      },
      {
        title: 'Guess & Reveal',
        description:
          'Lock in your guess whenever you are confident. Every right guess earns points — most points wins!'
      }
    ]
  },
  {
    id: 'one-in-hundred',
    name: '1 in 100',
    tagline: 'Find the rarest valid answer as 100 animated people fade away.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-hundred)',
    badge: 'New',
    voiceFriendly: true,
    silentFriendly: true,
    steps: [
      {
        title: 'Prompt',
        description: 'Everyone gets the same prompt, like "Name a fruit" or "Name a European country".'
      },
      {
        title: 'Answer',
        description: 'Each player secretly types one valid answer on their own device.'
      },
      {
        title: 'Reveal',
        description:
          'For each answer, 100 animated people fade away until only those who would say it remain.'
      },
      {
        title: 'Score',
        description:
          'Score 100 minus that number. Pick the exact same answer as another player? Half points!'
      }
    ]
  },
  {
    id: 'spectrum',
    name: 'Spectrum Dial',
    tagline: 'Give one clever clue to steer your friends onto a hidden target slice.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-spectrum)',
    badge: 'Added',
    voiceFriendly: true,
    silentFriendly: true,
    steps: [
      {
        title: 'See the Secret Target',
        description:
          'One Psychic sees a hidden bullseye on a spectrum between two funny extremes (like Cold to Hot).'
      },
      {
        title: 'Give One Clue',
        description:
          'The Psychic gives a single phrase or concept that lands right on that spot on the scale.'
      },
      {
        title: 'Turn the Dial',
        description:
          'Everyone else slides their pointer along the animated dial to lock in their best guess.'
      },
      {
        title: 'Shutter Reveal',
        description:
          'The cover snaps open! Bullseye scores 4 pts, close earns 3 or 2 pts, and the Psychic scores too.'
      }
    ]
  },
  {
    id: 'bluff-check',
    name: 'Bluff Check',
    tagline: 'Two truths and one sneaky fib — spot the bluff before the cards flip.',
    minPlayers: 2,
    maxPlayers: 12,
    cardColorVar: 'var(--card-bluff)',
    badge: 'Added',
    voiceFriendly: true,
    silentFriendly: true,
    steps: [
      {
        title: 'Hot Seat',
        description:
          'One player enters two true statements and one convincing bluff (or remixes our quick ideas).'
      },
      {
        title: 'Interrogate',
        description:
          'Inspect the three cards and quiz the Hot Seat out loud or in room chat to catch a tell.'
      },
      {
        title: 'Call the Bluff',
        description: 'Everyone stamps the card they think is the lie before the timer or host flips them.'
      },
      {
        title: 'Flip & Score',
        description:
          'Spotters score for catching the lie; the Hot Seat earns bonus points for every friend fooled!'
      }
    ]
  },
  {
    id: 'most-likely',
    name: 'Most Likely',
    tagline: 'Point fingers in secret and watch the 24fps vote bars race to the crown.',
    minPlayers: 3,
    maxPlayers: 12,
    cardColorVar: 'var(--card-mostlikely)',
    badge: 'Added',
    voiceFriendly: true,
    silentFriendly: true,
    steps: [
      {
        title: 'Read the Prompt',
        description:
          'A spicy or hilarious "Who is most likely to..." prompt lands on every screen.'
      },
      {
        title: 'Vote in Secret',
        description: 'Pick the friend in the room who fits best — no peeking until everyone locks in.'
      },
      {
        title: 'Bar Race Reveal',
        description:
          'Votes burst onto the screen in an animated bar race and crown the group champion!'
      },
      {
        title: 'Crowd Bonus',
        description: 'Everyone who matched the majority pick earns a point. Debate the verdict!'
      }
    ]
  }
];

export function getGameMeta(id: GameId): GameMeta {
  return GAMES_CATALOG.find((g) => g.id === id) ?? GAMES_CATALOG[0];
}
