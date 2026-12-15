import { cn } from '../../lib/utils.js';

export function Card({ className, ...props }) {
  return <section className={cn('surface-card', className)} {...props} />;
}
