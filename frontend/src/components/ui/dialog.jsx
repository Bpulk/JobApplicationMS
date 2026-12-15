import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const DialogContext = createContext(null);

let cachedDisplayTransitionSupport;
function canTransitionDisplay() {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeTopLayer(dialogEl) {
  if (!dialogEl || !dialogEl.open) return;
  if (!supportsTopLayerExit()) {
    dialogEl.setAttribute('data-closing', '');
    const animations = dialogEl.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((anim) => anim.finished)),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
    }
    if (!dialogEl.hasAttribute('data-closing')) return;
    dialogEl.removeAttribute('data-closing');
  }
  if (dialogEl.open) {
    dialogEl.close();
  }
}

export function Dialog({ open, onOpenChange, closedBy = 'any', children }) {
  const titleId = useId();
  const descriptionId = useId();
  const [hasDescription, setHasDescription] = useState(false);

  const contextValue = useMemo(
    () => ({
      open,
      onOpenChange,
      closedBy,
      titleId,
      descriptionId,
      hasDescription,
      setHasDescription,
    }),
    [open, onOpenChange, closedBy, titleId, descriptionId, hasDescription]
  );

  return <DialogContext.Provider value={contextValue}>{children}</DialogContext.Provider>;
}

export function DialogContent({ className, children, ...props }) {
  const ctx = useContext(DialogContext);
  const dialogRef = useRef(null);
  const closingRef = useRef(false);
  const onOpenChange = ctx?.onOpenChange;
  const closedBy = ctx?.closedBy ?? 'any';
  const open = Boolean(ctx?.open);

  const requestClose = useCallback(async () => {
    const dialogEl = dialogRef.current;
    if (!dialogEl || !dialogEl.open || closingRef.current) return;
    if (closedBy === 'none') return;
    closingRef.current = true;
    try {
      await closeTopLayer(dialogEl);
      onOpenChange?.(false);
    } finally {
      closingRef.current = false;
    }
  }, [closedBy, onOpenChange]);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open) {
      dialogEl.removeAttribute('data-closing');
      if (!dialogEl.open) {
        dialogEl.showModal();
      }
    } else if (dialogEl.open && !closingRef.current) {
      closingRef.current = true;
      closeTopLayer(dialogEl).finally(() => {
        closingRef.current = false;
      });
    }
  }, [open]);

  // Route native cancel (Esc / closedby light dismiss) through smooth close animation
  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    const handleCancel = (event) => {
      event.preventDefault();
      if (closedBy === 'none') return;
      requestClose();
    };

    const handleClose = () => {
      dialogEl.returnValue = '';
      if (open && !closingRef.current) {
        onOpenChange?.(false);
      }
    };

    dialogEl.addEventListener('cancel', handleCancel);
    dialogEl.addEventListener('close', handleClose);
    return () => {
      dialogEl.removeEventListener('cancel', handleCancel);
      dialogEl.removeEventListener('close', handleClose);
    };
  }, [closedBy, open, onOpenChange, requestClose]);

  // Fallback for Safari / browsers lacking HTMLDialogElement.prototype.closedBy
  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl || closedBy !== 'any' || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (event) => {
      const rect = dialogEl.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (event) => {
      pressedOutside = dialogEl.open && isOutside(event);
    };
    const onPointerUp = (event) => {
      if (pressedOutside && dialogEl.open && isOutside(event)) {
        requestClose();
      }
      pressedOutside = false;
    };

    dialogEl.addEventListener('pointerdown', onPointerDown);
    dialogEl.addEventListener('pointerup', onPointerUp);
    return () => {
      dialogEl.removeEventListener('pointerdown', onPointerDown);
      dialogEl.removeEventListener('pointerup', onPointerUp);
    };
  }, [closedBy, requestClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby={closedBy}
      aria-labelledby={ctx?.titleId}
      aria-describedby={ctx?.hasDescription ? ctx.descriptionId : undefined}
      className="orbit-dialog orbit-scroll"
    >
      <div className={cn('relative p-5 sm:p-6', className)} {...props}>
        {children}
        <button
          type="button"
          onClick={requestClose}
          aria-label="Close dialog"
          className="absolute end-5 top-5 grid min-h-9 min-w-9 place-items-center rounded-xl border border-[var(--border-control)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] shadow-[var(--glass-highlight)] transition hover:border-[var(--border-hover)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)] active:scale-95"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}

export function DialogTitle({ className, children, ...props }) {
  const ctx = useContext(DialogContext);
  return (
    <h1
      id={ctx?.titleId}
      className={cn('font-display text-xl font-bold tracking-tight text-[var(--text-primary)]', className)}
      {...props}
    >
      {children}
    </h1>
  );
}

export function DialogDescription({ className, children, ...props }) {
  const ctx = useContext(DialogContext);
  const setHasDescription = ctx?.setHasDescription;
  const present = Boolean(children);

  useEffect(() => {
    setHasDescription?.(present);
    return () => setHasDescription?.(false);
  }, [present, setHasDescription]);

  if (!present) return null;

  return (
    <p
      id={ctx?.descriptionId}
      className={cn('text-sm leading-relaxed text-[var(--text-muted)]', className)}
      {...props}
    >
      {children}
    </p>
  );
}
