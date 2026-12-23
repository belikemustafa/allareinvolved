import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ULTRA_SPICY_PASSCODE } from '../data/decks';
import { playFoley } from '../utils/fps24';

interface Props {
  open: boolean;
  onClose: () => void;
  onUnlocked: (passcode: string) => void;
}

export function PasscodeDialog({ open, onClose, onUnlocked }: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setCode('');
      setError(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let downOut = false;
    const onDown = (e: PointerEvent) => {
      downOut = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (downOut && outside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim();
    if (cleaned === ULTRA_SPICY_PASSCODE) {
      playFoley('celebrate');
      setError(null);
      onUnlocked(cleaned);
    } else {
      playFoley('skip');
      setError('Wrong passcode — try again!');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="game-dialog"
      aria-labelledby="passcode-dialog-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-sheet">
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="dialog-head">
          <div>
            <h1 id="passcode-dialog-title" className="dialog-title">
              🔞 Unlock Ultra Spicy
            </h1>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              18+ mode across Most Likely, Impostor &amp; Tilt It
            </div>
          </div>
          <form method="dialog">
            <button type="submit" className="btn btn-dark btn-sm" aria-label="Close passcode dialog">
              Cancel
            </button>
          </form>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label htmlFor="ultra-passcode-input" className="field-label">
              Enter 4-digit passcode
            </label>
            <input
              id="ultra-passcode-input"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              className="field-input"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '1.6rem',
                letterSpacing: '0.45em',
                textAlign: 'center'
              }}
              placeholder="••••"
              value={code}
              onChange={(e) => {
                setError(null);
                setCode(e.target.value.replace(/\D/g, '').slice(0, 4));
              }}
              autoFocus
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: '9px 12px',
                borderRadius: 12,
                background: 'var(--danger-bg)',
                color: 'var(--danger-fg)',
                fontWeight: 800,
                fontSize: '0.88rem',
                textAlign: 'center'
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" id="unlock-ultra-btn" className="btn btn-orange" style={{ width: '100%' }}>
            Unlock Ultra Spicy 🔥
          </button>
        </form>
      </div>
    </dialog>
  );
}
