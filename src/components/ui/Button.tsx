import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'warm';
  size?: 'default' | 'large' | 'xl';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'large',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sahaya-400 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] select-none touch-manipulation min-h-[48px] rounded-2xl';

    const variants = {
      primary:
        'bg-sahaya-700 hover:bg-sahaya-800 text-white shadow-sm hover:shadow-md border border-sahaya-800/20 font-semibold',
      secondary:
        'bg-warmth-100 hover:bg-warmth-200 text-warmth-900 border border-warmth-300/50 font-medium',
      warm:
        'bg-warmth-700 hover:bg-warmth-800 text-white shadow-sm hover:shadow-md border border-warmth-800/20 font-semibold',
      outline:
        'bg-transparent hover:bg-sahaya-50 text-sahaya-900 border-2 border-sahaya-600 font-semibold',
      ghost:
        'bg-transparent hover:bg-stone-100 text-stone-700 font-medium',
    };

    const sizes = {
      default: 'px-5 py-3 text-base min-h-[48px]',
      large: 'px-6 py-4 text-lg font-semibold min-h-[56px]',
      xl: 'px-8 py-5 text-xl font-bold min-h-[64px]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={twMerge(clsx(baseStyles, variants[variant], sizes[size], className))}
        {...props}
      >
        {isLoading ? (
          <span className="inline-flex items-center gap-2">
            <svg
              className="animate-spin -ml-1 mr-2 h-5 w-5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Please wait...</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-3">
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            <span>{children}</span>
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
