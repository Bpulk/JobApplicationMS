import { cva } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold',
    'transition-[background-color,border-color,color,box-shadow,transform] duration-150',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
  ].join(' '),
  {
    variants: {
      variant: {
        primary: 'btn-apple-primary active:scale-[0.97]',
        secondary: 'btn-apple-glass active:scale-[0.97]',
        ghost:
          'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] hover:shadow-[var(--glass-highlight-sm)] active:scale-[0.97]',
        danger:
          'border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] backdrop-blur-md shadow-[var(--glass-highlight-sm)] hover:brightness-110 active:scale-[0.97]',
      },
      size: {
        default: 'min-h-10 px-5 py-2 text-sm',
        sm: 'min-h-8 px-3.5 py-1.5 text-xs',
        icon: 'min-h-9 min-w-9 p-1.5',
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
