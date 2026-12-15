import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;

export function DialogContent({ className, children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      {/* Apple Glass dimming backdrop */}
      <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-50 bg-[#04060e]/55 backdrop-blur-md" />
      {/* Apple Glass Modal Card */}
      <DialogPrimitive.Content
        className={cn(
          'dialog-content fixed left-1/2 top-1/2 z-50 max-h-[88vh] w-[min(94vw,540px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[24px] border border-white/[.14] bg-[#13172e]/90 p-6 text-white outline-none sm:p-8',
          'shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_28px_80px_rgba(0,0,0,.7)]',
          'backdrop-blur-2xl [-webkit-backdrop-filter:blur(24px)] will-change-transform',
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          className="absolute right-5 top-5 grid size-8 place-items-center rounded-xl border border-white/[.12] bg-white/[.06] text-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,.15)] transition hover:bg-white/[.12] hover:text-white active:scale-95"
        >
          <X size={15} />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
