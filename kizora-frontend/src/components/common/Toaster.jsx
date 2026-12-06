import React from 'react';
import { X, Check, AlertCircle, Info, Circle, Minus } from 'lucide-react';

const ToastContext = React.createContext();

let toastId = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = React.useState([]);

  const addToast = (toast) => {
    const id = `toast-${++toastId}`;
    setToasts(prev => [...prev, { id, ...toast }]);
    return id;
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const toast = (message, options = {}) => {
    const duration = options.duration || 4000;
    const id = addToast({ message, ...options });

    setTimeout(() => removeToast(id), duration);

    return id;
  };

  const success = (message, options) => toast(message, { ...options, type: 'success' });
  const error = (message, options) => toast(message, { ...options, type: 'error' });
  const warning = (message, options) => toast(message, { ...options, type: 'warning' });
  const info = (message, options) => toast(message, { ...options, type: 'info' });

  const value = { addToast, removeToast, toast, success, error, warning, info };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

const ToastContainer = ({ toasts, onRemove }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-[200] flex flex-col gap-2 max-w-sm"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onClose={() => onRemove(toast.id)} />
      ))}
    </div>
  );
};

const ToastItem = ({ toast, onClose }) => {
  const typeConfig = {
    success: { icon: Check, color: '#10b981', bgColor: 'rgba(16, 185, 129, 0.1)' },
    error: { icon: X, color: '#ef4444', bgColor: 'rgba(239, 68, 68, 0.1)' },
    warning: { icon: AlertCircle, color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.1)' },
    info: { icon: Info, color: '#3b82f6', bgColor: 'rgba(59, 130, 246, 0.1)' },
  };

  const config = typeConfig[toast.type] || typeConfig.info;
  const Icon = config.icon;

  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl border"
      style={{
        background: config.bgColor,
        borderLeftColor: config.color,
        borderColor: `${config.color}33`,
      }}
      role="alert"
      aria-live="polite"
    >
      <div className="flex-shrink-0">
        <Icon className="w-5 h-5" style={{ color: config.color }} />
      </div>
      <div className="flex-1 text-sm text-white">{toast.message}</div>
      <button
        onClick={onClose}
        className="text-gray-400 hover:text-white transition-colors p-1"
        aria-label="Close toast"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

ToastItem.displayName = 'ToastItem';

export const Toaster = ({ children }) => <ToastProvider>{children}</ToastProvider>;