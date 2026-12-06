import React, { useState } from 'react';
import { useWatchlist, useWatchHistory } from '../hooks/useStorage';
import { AnimeCard } from '../components/domain/AnimeCard';
import { WatchlistTabs } from '../components/domain/WatchlistTabs';
import { EmptyState } from '../components/common/EmptyState';
import { Spinner } from '../components/common/Spinner';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { Calendar, CheckCircle, Clock, Trash2, Music } from 'lucide-react';

const STATUSES = ['All', 'Watching', 'Plan to Watch', 'Completed', 'Dropped'];

export const Watchlist = () => {
  const { watchlist } = useWatchlist();
  const { history } = useWatchHistory();
  const [selectedStatus, setSelectedStatus] = useState('All');
  const loading = false;

  // Map the local storage watchlist to the format expected by the new UI
  const mappedWatchlist = watchlist.map(anime => {
    // Find history entry for progress
    const historyItem = history.find(h => h.animeId === String(anime._id || anime.id));
    // Determine local status (Watchlist vs History overlap)
    const localStatus = historyItem ? (historyItem.progress >= 95 ? 'Completed' : 'Watching') : 'Plan to Watch';
    return {
      anime: {
        ...anime,
        id: anime._id || anime.id,
        episodes: anime.totalEpisodes || anime.episodes
      },
      status: localStatus,
      progress: historyItem ? historyItem.episodeNumber : 0
    };
  });

  const filteredWatchlist = selectedStatus === 'All'
    ? mappedWatchlist
    : mappedWatchlist.filter(item => item.status === selectedStatus);

  return (
    <div className="min-h-screen bg-kz-bg text-kz-text">
      <KizoraNavbar />

      <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
        <div className="space-y-6">
          <h1 className="text-2xl md:text-3xl font-bold px-4 lg:px-0 flex items-center gap-3">
            <Calendar className="text-kz-primary" size={28} />
            My Watchlist
          </h1>

          <WatchlistTabs
            statuses={STATUSES}
            selectedStatus={selectedStatus}
            onSelectStatus={setSelectedStatus}
          />

          {loading ? (
            <div className="flex justify-center py-12 px-4 lg:px-0">
              <Spinner size={48} />
            </div>
          ) : filteredWatchlist.length === 0 ? (
            <div className="px-4 lg:px-0">
              <EmptyState
                title="Your watchlist is empty"
                description={selectedStatus === 'All' ? "Start adding shows you want to watch!" : `You don't have any anime in '${selectedStatus}'.`}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 px-4 lg:px-0">
              {filteredWatchlist.map(item => (
                <div key={item.anime.id} className="relative group">
                  <AnimeCard anime={item.anime} />
                  
                  {/* Status badge */}
                  <div className="absolute top-2 left-2 z-10">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1 ${
                      item.status === 'Watching' 
                        ? 'bg-blue-500/20 text-blue-400'
                        : item.status === 'Completed'
                        ? 'bg-green-500/20 text-green-400'
                        : item.status === 'Plan to Watch'
                        ? 'bg-purple-500/20 text-purple-400'
                        : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {item.status === 'Watching' && <Clock size={10} />}
                      {item.status === 'Completed' && <CheckCircle size={10} />}
                      {item.status === 'Plan to Watch' && <Music size={10} />}
                      {item.status === 'Dropped' && <Trash2 size={10} />}
                      {item.status}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-1.5 bg-kz-card mt-2 rounded overflow-hidden">
                    <div
                      className="h-full bg-kz-primary transition-all"
                      style={{ width: `${Math.min(100, (item.progress / (item.anime.episodes || 1)) * 100)}%` }}
                    ></div>
                  </div>
                  
                  {/* Progress text */}
                  <div className="text-xs text-kz-muted text-right mt-1 px-1">
                    {item.progress} / {item.anime.episodes || '?'} eps
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};