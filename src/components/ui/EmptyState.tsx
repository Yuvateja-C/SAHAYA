import React from 'react';
import { Card } from './Card';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <Card variant="subtle" className="text-center py-12 px-6 flex flex-col items-center">
      {icon && (
        <div className="w-16 h-16 rounded-2xl bg-warmth-100 flex items-center justify-center text-warmth-800 mb-5 shadow-sm">
          {icon}
        </div>
      )}
      <h3 className="text-xl sm:text-2xl font-bold text-stone-900 mb-3">{title}</h3>
      <p className="text-lg text-stone-600 max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="primary" size="large" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}

export function LoadingState({ message = 'Loading your space...' }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
    >
      <div className="w-14 h-14 rounded-full border-4 border-sahaya-200 border-t-sahaya-700 animate-spin mb-5" />
      <p className="text-lg font-medium text-stone-700">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something unexpected happened',
  message = 'We could not complete your request. Your existing information is safe.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Card variant="warm" className="text-center py-10 px-6 max-w-lg mx-auto">
      <h3 className="text-xl font-bold text-warmth-900 mb-2">{title}</h3>
      <p className="text-base text-stone-700 mb-6">{message}</p>
      {onRetry && (
        <Button variant="outline" size="default" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </Card>
  );
}
