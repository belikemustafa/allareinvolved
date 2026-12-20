import { useEffect, useMemo, useRef, useState } from 'react';
import { getInviteLink } from '../net/roomClient';
import { buildQrMatrix } from '../utils/qrcode';
import { playFoley } from '../utils/fps24';

interface Props {
  open: boolean;
  roomCode: string;
  targetPlayers: number;
  currentPlayers: number;
  onClose: () => void;
  onCopied: () => void;
}

export function InviteDialog({
  open,
  roomCode,
  targetPlayers,
  currentPlayers,
  onClose,
  onCopied
}: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);

  const inviteUrl = useMemo(() => getInviteLink(roomCode), [roomCode]);
  const qrMatrix = useMemo(() => buildQrMatrix(inviteUrl), [inviteUrl]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      const input = document.createElement('input');
      input.value = inviteUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    playFoley('ding');
    setCopied(true);
    onCopied();
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `Join my All Are Involved room (${roomCode})`,
        text: `Jump into our party game room! Code: ${roomCode}`,
        url: inviteUrl
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  const n = qrMatrix.length;

  return (
    <dialog
      ref={dialogRef}
      className="game-dialog"
      aria-labelledby="invite-dialog-title"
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
            <h1 id="invite-dialog-title" className="dialog-title">
              Invite Friends
            </h1>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              {currentPlayers} of {targetPlayers} players joined • Share link or scan QR
            </div>
          </div>
          <form method="dialog">
            <button type="submit" className="btn btn-dark btn-sm" aria-label="Close Invite modal">
              Close
            </button>
          </form>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div className="qr-frame anim-pop-in">
            <svg
              width="196"
              height="196"
              viewBox={`0 0 ${n} ${n}`}
              role="img"
              aria-label={`QR code for room ${roomCode}`}
              shapeRendering="crispEdges"
            >
              <rect width={n} height={n} fill="#fff7ec" />
              {qrMatrix.map((row, r) =>
                row.map((dark, c) =>
                  dark ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#14110f" /> : null
                )
              )}
            </svg>
          </div>
          <div style={{ marginTop: 12 }}>
            <span className="room-code-pill">{roomCode}</span>
          </div>
        </div>

        <div className="field-group" style={{ marginBottom: 14 }}>
          <span className="field-label">Direct Invite Link</span>
          <div className="invite-url-box">
            <span className="invite-url-text">{inviteUrl}</span>
            <button
              type="button"
              className="btn btn-peach btn-sm"
              onClick={handleCopy}
              autoFocus
            >
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

        {'share' in navigator && (
          <button
            type="button"
            className="btn btn-orange"
            style={{ width: '100%' }}
            onClick={handleNativeShare}
          >
            Share Invite via Apps
          </button>
        )}
      </div>
    </dialog>
  );
}
