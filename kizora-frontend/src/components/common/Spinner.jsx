import React from 'react';

export function Spinner({ size = 'md', className = '', 'aria-label': ariaLabel = 'Loading' }) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-8 h-8 border-3',
    xl: 'w-12 h-12 border-4',
  };

  return (
    <svg
      className={`animate-spin text-[var(--color-primary-accent)] ${sizeClasses[size]} ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-label={ariaLabel}
      role="status"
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
  );
}

export function PageSpinner({ message = 'Loading...' }) {
  return (
    <div className="min-h-[300px] flex flex-col items-center justify-center gap-4 text-[var(--color-global-text-dim)]">
      <Spinner size="xl" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function InlineSpinner({ className = '' }) {
  return <Spinner size="sm" className={className} aria-label="Loading" />;
}