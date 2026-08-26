import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'warm' | 'subtle' | 'highlight';
}

export function Card({
  className,
  variant = 'default',
  children,
  ...props
}: CardProps) {
  const base =
    'rounded-3xl p-5 sm:p-7 md:p-8 transition-all duration-200 border text-stone-900 break-words';

  const variants = {
    default:
      'bg-white border-stone-200/80 shadow-sm hover:shadow-md',
    warm:
      'bg-warmth-50/80 border-warmth-200 shadow-sm hover:shadow-md',
    subtle:
      'bg-stone-50/60 border-stone-200/60',
    highlight:
      'bg-sahaya-50/80 border-sahaya-200 shadow-sm hover:shadow-md',
  };

  return (
    <div className={twMerge(clsx(base, variants[variant], className))} {...props}>
      {children}
    </div>
  );
}
