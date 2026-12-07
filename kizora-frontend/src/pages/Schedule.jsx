import React from 'react';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { GridSkeleton } from '../components/common/Skeleton';

export function Schedule() {
  const [selectedDay, setSelectedDay] = React.useState('monday');
  const [scheduleData, setScheduleData] = React.useState({});
  const [isLoading, setIsLoading] = React.useState(true);

  const days = [
    { id: 'monday', label: 'Monday' },
    { id: 'tuesday', label: 'Tuesday' },
    { id: 'wednesday', label: 'Wednesday' },
    { id: 'thursday', label: 'Thursday' },
    { id: 'friday', label: 'Friday' },
    { id: 'saturday', label: 'Saturday' },
    { id: 'sunday', label: 'Sunday' },
  ];

  React.useEffect(() => {
    const fetchSchedule = async () => {
      setIsLoading(true);
      try {
        const apiUrl = '/api/provider';
        const response = await fetch(`${apiUrl}/schedule`);
        const data = await response.json();
        setScheduleData(data || {});
      } catch (err) {
        console.error('Failed to fetch schedule:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSchedule();
  }, []);

  const currentAnimeList = scheduleData[selectedDay] || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl md:text-5xl font-bold text-white flex items-center gap-4">
          <div className="w-1 h-12 bg-[var(--color-primary-accent)] rounded-full" />
          <span className="flex items-center gap-2">
            <CalendarIcon className="w-8 h-8 text-purple-400" />
            Release Schedule
          </span>
        </h1>
        <p className="text-lg text-gray-400 max-w-2xl">Track your favorite ongoing anime release days and never miss an episode.</p>
      </div>

      {/* Days Tabs */}
      <div className="glass rounded-2xl p-4 border border-[var(--color-global-border-color)]">
        <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-none">
          {days.map((day) => (
            <button
              key={day.id}
              onClick={() => setSelectedDay(day.id)}
              className={`px-4 py-2 rounded-xl font-medium whitespace-nowrap transition-all duration-200 ${
                selectedDay === day.id
                  ? 'bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] shadow-lg shadow-[var(--color-primary-accent)]/30'
                  : 'bg-transparent text-gray-300 hover:text-white hover:bg-purple-700/30 border border-purple-700/30'
              }`}
            >
              {day.label}
            </button>
          ))}
        </div>
      </div>

      {/* Schedule Content */}
      {isLoading ? (
        <div className="glass rounded-3xl p-6 border border-[var(--color-global-border-color)]">
          <GridSkeleton count={6} />
        </div>
      ) : currentAnimeList.length > 0 ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">
              New Releases: <span className="text-purple-400">{currentAnimeList.length}</span> episodes
            </h2>
            <button
              onClick={() => {/* Add to favorites */}}
              className="px-4 py-2 rounded-xl bg-purple-700/30 text-gray-300 hover:text-white text-sm transition-colors border border-purple-700/50"
            >
              Add All to Watchlist
            </button>
          </div>
          <AnimeCardGrid animeList={currentAnimeList} />
        </div>
      ) : (
        <div className="glass rounded-3xl p-12 text-center border border-[var(--color-global-border-color)]">
          <div className="w-20 h-20 bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-purple-400" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">No releases scheduled for {selectedDay}</h3>
          <p className="text-gray-400 mb-4">Check back later or pick another day</p>
          <div className="flex gap-2 justify-center flex-wrap">
            {days.slice(1).map((otherDay) => (
              <button
                key={otherDay.id}
                onClick={() => setSelectedDay(otherDay.id)}
                className="px-3 py-1.5 rounded-lg bg-purple-900/30 text-gray-300 hover:text-white text-sm transition-colors border border-purple-700/50"
              >
                {otherDay.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}