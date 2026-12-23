import type { AvatarId, GameId } from '../../worker/types';

/* 24fps-animated hand-drawn SVG mascots for the 4 games + 12 player avatars */

export function GameMascot({
  gameId,
  frame = 0,
  size = 48
}: {
  gameId: GameId;
  frame?: number;
  size?: number;
}) {
  const f = frame % 4;
  const tilt = f === 0 ? -3 : f === 1 ? 2 : f === 2 ? -1 : 3;
  const bob = f % 2 === 0 ? 0 : -2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{ overflow: 'visible' }}
    >
      <g transform={`translate(0 ${bob}) rotate(${tilt} 32 32)`}>
        {gameId === 'most-likely' && (
          <>
            <path
              d="M12 42 L16 18 L26 29 L32 14 L38 29 L48 18 L52 42 Z"
              fill="#ff8a2b"
              stroke="#14110f"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <rect x="12" y="42" width="40" height="8" rx="3" fill="#14110f" />
            <circle cx="32" cy="14" r="3" fill="#fff5e4" stroke="#14110f" strokeWidth="2" />
            <circle cx="16" cy="18" r="2.5" fill="#fff5e4" stroke="#14110f" strokeWidth="2" />
            <circle cx="48" cy="18" r="2.5" fill="#fff5e4" stroke="#14110f" strokeWidth="2" />
          </>
        )}

        {gameId === 'impostor' && (
          <>
            <path
              d="M12 36 C16 33, 48 33, 52 36 C56 38, 52 43, 32 43 C12 43, 8 38, 12 36 Z"
              fill="#14110f"
            />
            <path
              d="M18 35 L23 15 C26 12, 31 18, 34 15 C37 12, 42 13, 44 17 L47 35 Z"
              fill="#2b241f"
              stroke="#14110f"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M19 31 Q32 34 46 31" stroke="#ff7a1a" strokeWidth="4" fill="none" />
            <ellipse cx="24" cy="49" rx="5.5" ry="4" fill="#fff8ef" stroke="#14110f" strokeWidth="2.4" />
            <ellipse cx="40" cy="49" rx="5.5" ry="4" fill="#fff8ef" stroke="#14110f" strokeWidth="2.4" />
            <circle cx={f < 2 ? 26 : 22} cy="49" r="2.2" fill="#14110f" />
            <circle cx={f < 2 ? 42 : 38} cy="49" r="2.2" fill="#14110f" />
          </>
        )}

        {gameId === 'tilt-it' && (
          <>
            <g transform={`rotate(${f < 2 ? -12 : 10} 32 32)`}>
              <rect
                x="15"
                y="18"
                width="34"
                height="26"
                rx="6"
                fill="#14110f"
                stroke="#14110f"
                strokeWidth="2.5"
              />
              <rect x="19" y="21" width="26" height="20" rx="3" fill="#fff5e4" />
              <text
                x="32"
                y="35"
                textAnchor="middle"
                fontFamily="'Bricolage Grotesque', sans-serif"
                fontWeight="900"
                fontSize="11"
                fill="#14110f"
              >
                TILT!
              </text>
            </g>
            <path d="M8 22 Q5 31 10 40" stroke="#14110f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M56 22 Q59 31 54 40" stroke="#14110f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </>
        )}

        {gameId === 'who-am-i' && (
          <>
            <circle cx="32" cy="36" r="20" fill="#fff5e4" stroke="#14110f" strokeWidth="3" />
            <rect
              x="19"
              y="10"
              width="26"
              height="21"
              rx="4"
              fill="#ff8b2b"
              stroke="#14110f"
              strokeWidth="2.8"
              transform={`rotate(${f % 2 === 0 ? -5 : 4} 32 20)`}
            />
            <text
              x="32"
              y="26"
              textAnchor="middle"
              fontFamily="'Bricolage Grotesque', sans-serif"
              fontWeight="900"
              fontSize="16"
              fill="#14110f"
            >
              ?
            </text>
            <circle cx="24" cy="40" r="2.4" fill="#14110f" />
            <circle cx="40" cy="40" r="2.4" fill="#14110f" />
            <path d="M26 47 Q32 52 38 47" stroke="#14110f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </>
        )}
      </g>
    </svg>
  );
}

export function PlayerAvatar({
  avatar,
  frame = 0,
  size = 34
}: {
  avatar: AvatarId;
  frame?: number;
  size?: number;
}) {
  const f = frame % 2;
  const y = f === 0 ? 0 : -1.5;

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g transform={`translate(0 ${y})`}>
        {avatar === 'cat' && (
          <>
            <path d="M9 15 L12 6 L19 12 L21 12 L28 6 L31 15 A13 12 0 1 1 9 15 Z" fill="#ff9f43" stroke="#14110f" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="15" cy="22" r="2" fill="#14110f" />
            <circle cx="25" cy="22" r="2" fill="#14110f" />
            <path d="M18 26 L20 28 L22 26" stroke="#14110f" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        )}
        {avatar === 'fox' && (
          <>
            <path d="M8 14 L11 5 L20 12 L29 5 L32 14 L20 35 Z" fill="#ff6b2b" stroke="#14110f" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M12 22 L20 35 L28 22 Q20 26 12 22 Z" fill="#fff4e6" />
            <circle cx="15" cy="19" r="2" fill="#14110f" />
            <circle cx="25" cy="19" r="2" fill="#14110f" />
            <circle cx="20" cy="31" r="2.2" fill="#14110f" />
          </>
        )}
        {avatar === 'frog' && (
          <>
            <circle cx="13" cy="12" r="5" fill="#7dd87d" stroke="#14110f" strokeWidth="2.3" />
            <circle cx="27" cy="12" r="5" fill="#7dd87d" stroke="#14110f" strokeWidth="2.3" />
            <ellipse cx="20" cy="24" rx="14" ry="10" fill="#7dd87d" stroke="#14110f" strokeWidth="2.4" />
            <circle cx="13" cy="12" r="2" fill="#14110f" />
            <circle cx="27" cy="12" r="2" fill="#14110f" />
            <path d="M13 26 Q20 31 27 26" stroke="#14110f" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        )}
        {avatar === 'ghost' && (
          <>
            <path d="M9 34 L9 18 A11 11 0 0 1 31 18 L31 34 L26 30 L20 34 L14 30 Z" fill="#fff7ee" stroke="#14110f" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="16" cy="19" r="2.2" fill="#14110f" />
            <circle cx="24" cy="19" r="2.2" fill="#14110f" />
            <ellipse cx="20" cy="24" rx="2.4" ry="1.8" fill="#ff7a1a" />
          </>
        )}
        {avatar === 'robot' && (
          <>
            <line x1="20" y1="5" x2="20" y2="11" stroke="#14110f" strokeWidth="2.5" />
            <circle cx="20" cy="5" r="2.5" fill="#ff7a1a" stroke="#14110f" strokeWidth="1.8" />
            <rect x="8" y="11" width="24" height="22" rx="6" fill="#9bc7df" stroke="#14110f" strokeWidth="2.4" />
            <rect x="13" y="17" width="4.5" height="4.5" rx="1" fill="#14110f" />
            <rect x="22.5" y="17" width="4.5" height="4.5" rx="1" fill="#14110f" />
            <line x1="14" y1="27" x2="26" y2="27" stroke="#14110f" strokeWidth="2.3" strokeLinecap="round" />
          </>
        )}
        {avatar === 'toast' && (
          <>
            <path d="M10 17 C6 11, 13 7, 20 8 C27 7, 34 11, 30 17 L30 33 L10 33 Z" fill="#f3be7a" stroke="#14110f" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="16" cy="20" r="2" fill="#14110f" />
            <circle cx="24" cy="20" r="2" fill="#14110f" />
            <path d="M17 25 Q20 28 23 25" stroke="#14110f" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        )}
        {avatar === 'duck' && (
          <>
            <circle cx="20" cy="21" r="12" fill="#ffd95e" stroke="#14110f" strokeWidth="2.4" />
            <circle cx="15" cy="18" r="2" fill="#14110f" />
            <circle cx="25" cy="18" r="2" fill="#14110f" />
            <ellipse cx="20" cy="24" rx="5.5" ry="3" fill="#ff7a1a" stroke="#14110f" strokeWidth="2" />
          </>
        )}
        {avatar === 'dino' && (
          <>
            <path d="M10 32 L10 14 Q10 8 20 8 Q30 8 30 16 L30 32 Z" fill="#8ad49c" stroke="#14110f" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M16 8 L19 4 L22 8 L25 5 L27 9" fill="#ff8a2b" stroke="#14110f" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="16" cy="18" r="2.1" fill="#14110f" />
            <circle cx="25" cy="18" r="2.1" fill="#14110f" />
            <path d="M15 25 L25 25" stroke="#14110f" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {avatar === 'mushroom' && (
          <>
            <rect x="14" y="21" width="12" height="13" rx="4" fill="#fff3e0" stroke="#14110f" strokeWidth="2.3" />
            <path d="M6 22 C6 10, 34 10, 34 22 Z" fill="#e85d4a" stroke="#14110f" strokeWidth="2.4" />
            <circle cx="14" cy="16" r="2.4" fill="#fff3e0" />
            <circle cx="25" cy="15" r="2.8" fill="#fff3e0" />
            <circle cx="17" cy="27" r="1.6" fill="#14110f" />
            <circle cx="23" cy="27" r="1.6" fill="#14110f" />
          </>
        )}
        {avatar === 'star' && (
          <>
            <polygon
              points="20,5 24,14 34,15 26,22 29,33 20,27 11,33 14,22 6,15 16,14"
              fill="#ffd24c"
              stroke="#14110f"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="17" cy="19" r="1.8" fill="#14110f" />
            <circle cx="23" cy="19" r="1.8" fill="#14110f" />
            <path d="M18 23 Q20 25 22 23" stroke="#14110f" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </>
        )}
        {avatar === 'octopus' && (
          <>
            <circle cx="20" cy="18" r="11" fill="#f39bb5" stroke="#14110f" strokeWidth="2.4" />
            <path d="M10 27 Q12 34 15 29 Q18 35 20 29 Q22 35 25 29 Q28 34 30 27" fill="#f39bb5" stroke="#14110f" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="16" cy="18" r="2" fill="#14110f" />
            <circle cx="24" cy="18" r="2" fill="#14110f" />
          </>
        )}
        {avatar === 'panda' && (
          <>
            <circle cx="11" cy="12" r="4.5" fill="#14110f" />
            <circle cx="29" cy="12" r="4.5" fill="#14110f" />
            <circle cx="20" cy="22" r="12" fill="#fffaf3" stroke="#14110f" strokeWidth="2.4" />
            <ellipse cx="15" cy="21" rx="3.4" ry="2.6" fill="#14110f" />
            <ellipse cx="25" cy="21" rx="3.4" ry="2.6" fill="#14110f" />
            <circle cx="15" cy="20.5" r="1" fill="#fff" />
            <circle cx="25" cy="20.5" r="1" fill="#fff" />
            <ellipse cx="20" cy="25" rx="2" ry="1.3" fill="#14110f" />
          </>
        )}
      </g>
    </svg>
  );
}
