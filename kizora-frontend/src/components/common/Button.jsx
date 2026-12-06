import React from 'react';

/**
 * Button — accessible, theme-aware, consistent focus states.
 * Uses CSS variables from index.css (no Tailwind kz-* classes).
 */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  'aria-controls': ariaControls,
  'aria-haspopup': ariaHaspopup,
  ...props
}) => {
  const baseStyles = `
    inline-flex items-center justify-center gap-2
    font-medium rounded
    transition-colors duration-[var(--transition-fast)]
    disabled:opacity-50 disabled:cursor-not-allowed
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--global-primary-bg)]
  `;

  const variants = {
    primary: `
      bg-[var(--primary-accent)] text-[var(--global-primary-bg)]
      hover:bg-[var(--primary-accent-dk)] active:bg-[var(--primary-accent-dk)]
      border border-transparent
    `,
    secondary: `
      bg-[var(--success)] text-[var(--global-primary-bg)]
      hover:bg-[#0ea57a] active:bg-[#059669]
      border border-transparent
    `,
    danger: `
      bg-[var(--danger)] text-white
      hover:bg-[#dc2626] active:bg-[#b91c1c]
      border border-transparent
    `,
    outline: `
      bg-transparent text-[var(--global-text)]
      border border-[var(--global-border-color)]
      hover:bg-[var(--global-div)] hover:border-[var(--primary-accent-tr)]
      active:bg-[var(--global-tertiary-bg)]
    `,
    ghost: `
      bg-transparent text-[var(--global-text-muted)]
      border border-transparent
      hover:bg-[var(--global-div)] hover:text-[var(--global-text)]
      active:bg-[var(--global-tertiary-bg)]
    `,
    link: `
      bg-transparent text-[var(--primary-accent)]
      border border-transparent
      hover:underline hover:text-[var(--primary-accent-dk)]
      p-0
    `,
  };

  const sizes = {
    sm: 'text-sm px-3 py-1.5 gap-1.5',
    md: 'text-base px-4 py-2 gap-2',
    lg: 'text-lg px-6 py-3 gap-2.5',
    icon: 'p-2',
  };

  const classNames = `${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`;

  return (
    <button
      className={classNames}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-haspopup={ariaHaspopup}
      aria-busy={loading}
      {...props}
    >
      {loading && (
        <svg
          className="w-4 h-4 animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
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
      )}
      {children}
    </button>
  );
};

Button.displayName = 'Button';