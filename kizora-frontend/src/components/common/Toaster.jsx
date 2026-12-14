import React from 'react';
import { createContext, useContext, useState, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const ToastContext = createContext(null);

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const colors = {
  success: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/35',
  error: 'text-red-700 dark:text-red-300 bg-red-500/15 border-red-500/35',
  warning: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/35',
  info: 'text-[var(--color-global-text)] bg-[var(--color-global-card)]/90 border-[var(--color-primary-accent)]/35',
};

function ToastItem({ toast, onRemove }) {
  const Icon = icons[toast.type] || Info;
  const colorClass = colors[toast.type] || colors.info;

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border ${colorClass} animate-slide-up backdrop-blur-md shadow-lg`}
      role="alert"
      aria-live="polite"
    >
      <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="font-medium text-[var(--color-global-text)]">{toast.title}</p>
        )}
        <p className="text-sm text-[var(--color-global-text-muted)] mt-1">{toast.message}</p>
      </div>
      <button
        onClick={() => onRemove(toast.id)}
        className="flex-shrink-0 p-1 text-[var(--color-global-text-dim)] hover:text-[var(--color-global-text)] transition-colors"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ToasterProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const id = Date.now() + Math.random();
    const newToast = { ...toast, id };
    setToasts(prev => [...prev, newToast]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((options) => {
    if (typeof options === 'string') {
      return addToast({ type: 'info', message: options });
    }
    return addToast({
      type: 'info',
      title: '',
      message: '',
      duration: 5000,
      ...options,
    });
  }, [addToast]);

  toast.success = (message, title) => addToast({ type: 'success', message, title, duration: 4000 });
  toast.error = (message, title) => addToast({ type: 'error', message, title, duration: 6000 });
  toast.warning = (message, title) => addToast({ type: 'warning', message, title, duration: 5000 });
  toast.info = (message, title) => addToast({ type: 'info', message, title, duration: 5000 });

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[300] flex flex-col gap-2 w-full max-w-sm pointer-events-none"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map(toast => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onRemove={removeToast}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToasterProvider');
  }
  return context;
}

// Export a simple toast function for non-component usage
export const toast = {
  success: (message, title) => console.log('toast.success:', message, title),
  error: (message, title) => console.log('toast.error:', message, title),
  warning: (message, title) => console.log('toast.warning:', message, title),
  info: (message, title) => console.log('toast.info:', message, title),
};