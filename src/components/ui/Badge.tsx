import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'teal' | 'warm' | 'amber' | 'stone' | 'outline';
}

export function Badge({
  className,
  variant = 'teal',
  children,
  ...props
}: BadgeProps) {
  const base =
    'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold tracking-wide';

  const variants = {
    teal: 'bg-sahaya-100 text-sahaya-800 border border-sahaya-300/60',
    warm: 'bg-warmth-100 text-warmth-900 border border-warmth-300/60',
    amber: 'bg-amber-100 text-amber-900 border border-amber-300/60',
    stone: 'bg-stone-100 text-stone-800 border border-stone-300/60',
    outline: 'bg-transparent text-stone-700 border-2 border-stone-300 font-medium',
  };

  return (
    <span className={twMerge(clsx(base, variants[variant], className))} {...props}>
      {children}
    </span>
  );
}
