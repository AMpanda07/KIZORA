import React from 'react';
import { Play } from 'lucide-react';

/**
 * SignalRings - pulse rings around a play glyph. Reads as "connecting to the
 * stream" rather than a generic working spinner. Sizes map to the old Spinner
 * scale so existing call sites keep working.
 */
export function SignalRings({ size = 'md', className = '' }) {
  const dims = {
    sm: { box: 'w-8 h-8', icon: 'w-3.5 h-3.5', ring: 'border' },
    md: { box: 'w-14 h-14', icon: 'w-5 h-5', ring: 'border-2' },
    lg: { box: 'w-16 h-16', icon: 'w-6 h-6', ring: 'border-2' },
    xl: { box: 'w-24 h-24', icon: 'w-9 h-9', ring: 'border-2' },
  }[size] || { box: 'w-14 h-14', icon: 'w-5 h-5', ring: 'border-2' };

  return (
    <div className={`relative ${dims.box} ${className}`} role="status" aria-label="Loading">
      {/* Expanding signal rings (staggered so they ripple outward) */}
      <span
        className={`absolute inset-0 rounded-full ${dims.ring} border-[var(--color-primary-accent)]/50 animate-ping`}
        style={{ animationDuration: '1.8s' }}
      />
      <span
        className={`absolute inset-0 rounded-full ${dims.ring} border-[var(--color-primary-accent)]/30 animate-ping`}
        style={{ animationDuration: '1.8s', animationDelay: '0.45s' }}
      />
      {/* Solid core */}
      <span className="absolute inset-0 rounded-full bg-[var(--color-primary-accent)]/10 border border-[var(--color-primary-accent)]/25" />
      <span className="absolute inset-0 flex items-center justify-center">
        <Play className={`${dims.icon} text-[var(--color-primary-accent)] fill-current`} />
      </span>
    </div>
  );
}

export function Spinner({ size = 'md', className = '', 'aria-label': ariaLabel = 'Loading' }) {
  // Small contexts (buttons, inline rows) keep a compact glyph.
  const sizePx = { sm: 16, md: 24, lg: 30, xl: 44 }[size] || 24;
  return (
    <svg
      className={`animate-spin text-[var(--color-primary-accent)] ${className}`}
      style={{ width: sizePx, height: sizePx }}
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
    <div className="min-h-[300px] flex flex-col items-center justify-center gap-5 text-[var(--color-global-text-dim)]">
      <SignalRings size="xl" />
      <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--color-global-text-muted)]">
        {message}
      </p>
    </div>
  );
}

export function InlineSpinner({ className = '' }) {
  return <Spinner size="sm" className={className} aria-label="Loading" />;
}
