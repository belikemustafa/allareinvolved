import { useEffect, useRef } from 'react';
import type { GameMeta } from '../data/games';
import { ComicNumber } from './ComicNumber';
import { GameMascot } from './DoodleMascots';

interface Props {
  game: GameMeta | null;
  onClose: () => void;
  frame: number;
}

export function HowToPlayDialog({ game, onClose, frame }: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (game && !dialog.open) {
      dialog.showModal();
    } else if (!game && dialog.open) {
      dialog.close();
    }
  }, [game]);

  // Light-dismiss fallback for browsers without native dialog closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="game-dialog sheet-dialog"
      aria-labelledby="howto-dialog-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {game && (
        <div className="dialog-sheet">
          <div className="sheet-grabber" aria-hidden="true" />

          <div className="dialog-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: game.cardColorVar,
                  border: '2px solid #14110f',
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                <GameMascot gameId={game.id} frame={frame} size={38} />
              </div>
              <div>
                <h1 id="howto-dialog-title" className="dialog-title">
                  How to Play
                </h1>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                  {game.name} • {game.minPlayers}–{game.maxPlayers} players • Voice &amp; Silent
                </div>
              </div>
            </div>

            <form method="dialog">
              <button
                type="submit"
                className="btn btn-dark btn-sm"
                aria-label="Close How to Play"
                autoFocus
              >
                Done
              </button>
            </form>
          </div>

          <ol className="howto-steps">
            {game.steps.map((step, i) => (
              <li
                key={step.title}
                className="howto-step-card anim-pop-in"
                style={{ animationDelay: `${i * 42}ms` }}
              >
                <ComicNumber value={i + 1} />
                <div>
                  <h2 className="howto-step-title">{step.title}</h2>
                  <p className="howto-step-desc">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </dialog>
  );
}
