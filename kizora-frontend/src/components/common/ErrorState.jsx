import React from 'react';
import { AlertCircle, RefreshCw, FileX } from 'lucide-react';

export function ErrorState({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  onReset,
  showRetry = true,
  showReset = false,
  variant = 'default',
}) {
  const variantClasses = {
    default: 'border-red-500/20 bg-red-900/10',
    warning: 'border-yellow-500/20 bg-yellow-900/10',
    info: 'border-blue-500/20 bg-blue-900/10',
  };

  const iconClasses = {
    default: 'text-red-400',
    warning: 'text-yellow-400',
    info: 'text-blue-400',
  };

  return (
    <div
      className={`glass rounded-3xl p-8 md:p-12 text-center border ${variantClasses[variant]}`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4">
        {/* Icon */}
        <div className={`w-16 h-16 rounded-full bg-opacity-20 flex items-center justify-center ${iconClasses[variant]}`}>
          <AlertCircle className="w-8 h-8" aria-hidden="true" />
        </div>

        {/* Content */}
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-global-text)] mb-2" id="error-title">
            {title}
          </h1>
          <p className="text-[var(--color-global-text-dim)] mb-4 max-w-md mx-auto" id="error-message">
            {message}
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            {showRetry && onRetry && (
              <button
                onClick={onRetry}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-primary-accent)]/15 text-[var(--color-primary-accent)] font-medium hover:bg-[var(--color-primary-accent)]/25 transition-colors border border-[var(--color-primary-accent)]/30"
                aria-label="Retry last action"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Try Again
              </button>
            )}

            {showReset && onReset && (
              <button
                onClick={onReset}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-surface-subtle)] text-[var(--color-global-text-muted)] font-medium hover:bg-[var(--color-surface-hover)] transition-colors border border-[var(--color-border-subtle)]"
                aria-label="Reset view to default"
              >
                <FileX className="w-4 h-4" aria-hidden="true" />
                Reset View
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}