import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface AlertProps {
  variant?: 'error' | 'info';
  children: ReactNode;
  className?: string;
}

export function Alert({ variant = 'error', children, className }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-md border px-4 py-3 text-sm',
        variant === 'error' && 'border-destructive/50 bg-destructive/10 text-destructive',
        variant === 'info' && 'border-primary/50 bg-primary/10 text-primary',
        className
      )}
    >
      {children}
    </div>
  );
}
