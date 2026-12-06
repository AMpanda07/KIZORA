import React from 'react';
import { Calendar, CheckCircle, Clock, Music, X } from 'lucide-react';

export const WatchlistTabs = ({ statuses, selectedStatus, onSelectStatus }) => {
  const statusIcons = {
    'All': null,
    'Watching': Clock,
    'Plan to Watch': Music,
    'Completed': CheckCircle,
    'Dropped': X
  };

  return (
    <div className="bg-kz-card/50 border border-kz-border rounded-lg p-1 mb-6">
      <div className="flex space-x-1 overflow-x-auto">
        {statuses.map(status => {
          const Icon = statusIcons[status] || Calendar;
          return (
            <button
              key={status}
              onClick={() => onSelectStatus(status)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${
                selectedStatus === status
                  ? 'bg-kz-primary text-white shadow-md'
                  : 'text-kz-muted hover:text-kz-text hover:bg-kz-card/50'
              }`}
            >
              {Icon && <Icon size={14} />}
              {status}
            </button>
          );
        })}
      </div>
    </div>
  );
};