import { cva } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold',
    'transition-[background-color,border-color,color,box-shadow,transform] duration-150',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
  ].join(' '),
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--accent)] text-[var(--accent-fg)] shadow-[var(--glass-highlight),var(--shadow-card)] hover:bg-[var(--accent-hover)] active:scale-[0.98]',
        secondary:
          'border border-[var(--border-control)] bg-[var(--surface-subtle)] text-[var(--text-primary)] shadow-[var(--glass-highlight)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-subtle-hover)] active:scale-[0.98]',
        ghost:
          'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] active:scale-[0.98]',
        danger:
          'border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] shadow-[var(--glass-highlight)] hover:brightness-110 active:scale-[0.98]',
      },
      size: {
        default: 'min-h-10 px-4 py-2 text-sm',
        sm: 'min-h-8 rounded-[10px] px-3 py-1.5 text-xs',
        icon: 'min-h-9 min-w-9 rounded-[11px] p-1.5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  }
);

export function Button({
  className,
  variant,
  size,
  type = 'button',
  loading = false,
  children,
  disabled,
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 size={14} className="animate-spin text-current" aria-hidden="true" />}
      {children}
    </button>
  );
}
