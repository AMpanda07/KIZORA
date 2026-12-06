import React, { useEffect, useState, useMemo } from 'react';
import { animeService } from '../services/animeService';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';

export const Schedule = () => {
  const [weekOffset, setWeekOffset] = useState(0);
  const [scheduleData, setScheduleData] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        setLoading(true);
        const data = await animeService.getSchedule(weekOffset);
        if (data && data.success) {
          setScheduleData(data);

          // Auto-select today if it's the current week, otherwise Monday
          if (!selectedDay || data.weekOffset !== weekOffset) {
            const today = data.days.find(d => d.isToday);
            setSelectedDay(today ? today.weekday : data.days[0]?.weekday || 'Monday');
          }
        } else {
          setError('Failed to load schedule data');
        }
      } catch (err) {
        setError(err.message || 'Failed to load schedule');
      } finally {
        setLoading(false);
      }
    };
    fetchSchedule();
  }, [weekOffset]);

  const handlePrevWeek = () => setWeekOffset(prev => prev - 1);
  const handleNextWeek = () => setWeekOffset(prev => prev + 1);

  // Map day names to short names
  const dayMap = {
    'Monday': 'Mon',
    'Tuesday': 'Tue', 
    'Wednesday': 'Wed',
    'Thursday': 'Thu',
    'Friday': 'Fri',
    'Saturday': 'Sat',
    'Sunday': 'Sun'
  };

  // Get active day events
  const activeDayEvents = useMemo(() => {
    if (!scheduleData || !selectedDay) return [];
    const day = scheduleData.days.find(d => d.weekday === selectedDay);
    return day ? day.events : [];
  }, [scheduleData, selectedDay]);

  return (
    <div className="min-h-screen bg-kz-bg text-kz-text">
      <KizoraNavbar />

      <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 px-4 lg:px-0">
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
              <Calendar className="text-kz-primary" size={28} />
              Release Schedule
            </h1>

            {/* Week Navigation */}
            <div className="flex items-center space-x-2 bg-kz-surface border border-kz-border rounded-lg px-3 py-2">
              <button
                onClick={handlePrevWeek}
                className="p-2 text-kz-muted hover:text-white transition-colors hover:bg-kz-card rounded"
                aria-label="Previous Week"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="text-sm font-medium text-kz-text px-2">
                {weekOffset === 0 ? 'Current Week' :
                 weekOffset === -1 ? 'Last Week' :
                 weekOffset === 1 ? 'Next Week' :
                 `${Math.abs(weekOffset)} ${weekOffset > 0 ? 'Weeks Ahead' : 'Weeks Ago'}`}
              </span>

              <button
                onClick={handleNextWeek}
                className="p-2 text-kz-muted hover:text-white transition-colors hover:bg-kz-card rounded"
                aria-label="Next Week"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Day Selector */}
          {!loading && scheduleData && scheduleData.days && (
            <div className="px-4 lg:px-0">
              <div className="flex space-x-1 sm:space-x-2 overflow-x-auto pb-3 bg-kz-surface border border-kz-border rounded-lg p-2">
                {scheduleData.days.map((day) => (
                  <button
                    key={day.weekday}
                    onClick={() => setSelectedDay(day.weekday)}
                    className={`flex flex-col items-center justify-center px-3 py-2 sm:px-4 sm:py-2 rounded-lg transition-all text-xs sm:text-sm ${
                      selectedDay === day.weekday
                        ? 'bg-kz-primary text-white'
                        : 'text-kz-muted hover:text-kz-text hover:bg-kz-card/50'
                    }`}
                  >
                    <span className="font-bold text-lg">{dayMap[day.weekday] || day.weekday}</span>
                    {day.isToday && (
                      <span className="text-xs bg-white/20 px-1 rounded mt-0.5">Today</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Schedule Content */}
          {error ? (
            <div className="px-4 lg:px-0">
              <EmptyState
                title="Schedule Error"
                description={error}
              />
            </div>
          ) : loading ? (
            <div className="px-4 lg:px-0">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array(6).fill(0).map((_, i) => (
                  <div key={i} className="bg-kz-card rounded-xl p-4 border border-kz-border">
                    <Skeleton className="h-5 w-3/4 mb-3 rounded" />
                    <Skeleton className="h-4 w-full mb-2 rounded" />
                    <Skeleton className="h-4 w-5/6 rounded" />
                  </div>
                ))}
              </div>
            </div>
          ) : activeDayEvents.length === 0 ? (
            <div className="px-4 lg:px-0">
              <EmptyState
                title={`No anime on ${selectedDay || 'Selected Day'}`}
                description="Check another day for your favorite shows."
              />
            </div>
          ) : (
            <div className="px-4 lg:px-0">
              <h2 className="text-xl font-bold mb-4 text-kz-text">
                {selectedDay || 'Selected Day'} Releases
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeDayEvents.map((anime) => (
                  <div key={anime._id || anime.malId || anime.id} className="bg-kz-card rounded-xl overflow-hidden border border-kz-border hover:border-kz-primary transition-colors">
                    <div className="flex gap-3 p-4">
                      <div className="flex-shrink-0">
                        <img 
                          src={anime.coverImage || anime.poster} 
                          alt={anime.title}
                          className="w-20 h-28 rounded-lg object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm line-clamp-2 text-kz-text">
                          {anime.title || 'Untitled'}
                        </h3>
                        <p className="text-xs text-kz-muted mt-1 line-clamp-2">
                          {anime.synopsis?.substring(0, 80)}...
                        </p>
                        <div className="flex items-center gap-2 mt-2 text-xs text-kz-muted">
                          {anime.score && (
                            <span className="flex items-center">
                              ★ {anime.score}
                            </span>
                          )}
                          {anime.status && (
                            <span className="bg-kz-card px-2 py-0.5 rounded">
                              {anime.status}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};