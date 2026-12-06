import React from 'react';

/**
 * Input — accessible form input with label support, icon slot, and consistent styling.
 * Uses CSS variables from index.css.
 */
export const Input = React.forwardRef((
  {
    className = '',
    icon,
    label,
    id,
    error,
    helperText,
    ...props
  },
  ref
) => {
  const inputId = id || `input-${React.useId()}`;
  const errorId = error ? `${inputId}-error` : undefined;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[var(--global-text-muted)] mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div
            className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-[var(--global-text-dim)]"
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`
            w-full
            bg-[var(--global-secondary-bg)]
            border border-[var(--global-border-color)]
            rounded
            text-[var(--global-text)]
            placeholder-[var(--global-text-dim)]
            transition-colors duration-[var(--transition-fast)]
            ${icon ? 'pl-10' : 'pl-4'}
            pr-4 py-2.5
            ${className}
            ${error ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger-tr)]' : ''}
          `}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          aria-errormessage={errorId}
          {...props}
        />
        {error && (
          <div
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--danger)]"
            aria-hidden="true"
          >
            {!icon && <span className="sr-only">Error</span>}
          </div>
        )}
      </div>
      {error && (
        <p
          id={errorId}
          className="mt-1.5 text-sm text-[var(--danger)]"
          role="alert"
        >
          {error}
        </p>
      )}
      {helperText && !error && (
        <p
          id={helperId}
          className="mt-1.5 text-sm text-[var(--global-text-dim)]"
        >
          {helperText}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';