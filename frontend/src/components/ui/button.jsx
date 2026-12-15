import { cva } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent disabled:pointer-events-none disabled:opacity-50 will-change-transform btn-ripple select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-b from-[#c5beff] to-[#aba0ff] text-[#120e29] shadow-[0_8px_24px_-4px_rgba(150,135,255,.35),inset_0_1px_0_rgba(255,255,255,.5)] hover:from-[#d5ceff] hover:to-[#b8aeff] hover:shadow-[0_12px_28px_-4px_rgba(150,135,255,.5),inset_0_1px_0_rgba(255,255,255,.6)] active:scale-[0.97]',
        secondary:
          'border border-white/[.12] bg-white/[.06] text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,.14)] hover:border-white/[.22] hover:bg-white/[.1] active:scale-[0.97]',
        ghost:
          'text-white/60 hover:bg-white/[.07] hover:text-white active:scale-[0.97]',
        danger:
          'border border-rose-300/[.2] bg-rose-500/[.12] text-rose-200 shadow-[inset_0_1px_0_rgba(255,100,100,.15)] hover:bg-rose-500/[.2] hover:border-rose-300/[.35] active:scale-[0.97]',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 rounded-xl px-3 text-xs',
        icon: 'size-9 rounded-xl p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  }
);

export function Button({ className, variant, size, loading = false, children, disabled, ...props }) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 size={13} className="animate-spin text-current" />}
      {children}
    </button>
  );
}
