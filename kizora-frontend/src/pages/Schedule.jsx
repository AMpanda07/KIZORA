import React from 'react';
import { Calendar as CalendarIcon, Clock, Zap } from 'lucide-react';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { GridSkeleton } from '../components/common/Skeleton';
import { Reveal } from '../components/common/Reveal';

const DAY_IDS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function Schedule() {
  const todayId = React.useMemo(() => DAY_IDS[new Date().getDay()], []);
  const [selectedDay, setSelectedDay] = React.useState(todayId);
  const [scheduleData, setScheduleData] = React.useState({});
  const [isLoading, setIsLoading] = React.useState(true);

  const days = [
    { id: 'monday', label: 'Monday', short: 'Mon' },
    { id: 'tuesday', label: 'Tuesday', short: 'Tue' },
    { id: 'wednesday', label: 'Wednesday', short: 'Wed' },
    { id: 'thursday', label: 'Thursday', short: 'Thu' },
    { id: 'friday', label: 'Friday', short: 'Fri' },
    { id: 'saturday', label: 'Saturday', short: 'Sat' },
    { id: 'sunday', label: 'Sunday', short: 'Sun' },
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
  const selectedLabel = days.find((d) => d.id === selectedDay)?.label || selectedDay;

  return (
    <div className="space-y-8">
      {/* Header */}
      <Reveal>
        <div className="flex flex-col gap-2">
          <h1 className="text-display-lg flex items-center gap-3">
            <span className="w-1 h-10 bg-gradient-to-b from-[var(--color-primary-accent)] to-fuchsia-400 rounded-full shadow-glow" aria-hidden="true" />
            <CalendarIcon className="w-7 h-7 text-[var(--color-primary-accent)]" aria-hidden="true" />
            Release Schedule
          </h1>
          <p className="text-lead max-w-2xl">
            Track your favorite ongoing anime release days and never miss an episode.
          </p>
        </div>
      </Reveal>

      {/* Days Tabs */}
      <Reveal delay={80}>
        <div className="glass-panel rounded-2xl p-3">
          <div className="flex overflow-x-auto gap-1.5 scrollbar-none" role="tablist" aria-label="Days of the week">
            {days.map((day) => {
              const isSelected = selectedDay === day.id;
              const isToday = day.id === todayId;
              return (
                <button
                  key={day.id}
                  onClick={() => setSelectedDay(day.id)}
                  role="tab"
                  aria-selected={isSelected}
                  className={`relative px-4 py-2 rounded-xl font-medium text-sm whitespace-nowrap transition-all duration-200 border ${
                    isSelected
                      ? 'bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] border-transparent shadow-glow'
                      : 'bg-white/[.03] text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/[.07] border-white/[.05]'
                  }`}
                >
                  <span className="hidden sm:inline">{day.label}</span>
                  <span className="sm:hidden">{day.short}</span>
                  {isToday && (
                    <span
                      className={`absolute -top-1.5 -right-1.5 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide ${
                        isSelected
                          ? 'bg-white text-[var(--color-primary-accent)]'
                          : 'bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)]'
                      }`}
                    >
                      <Zap className="w-2 h-2 fill-current" aria-hidden="true" />
                      Today
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </Reveal>

      {/* Schedule Content */}
      {isLoading ? (
        <div className="glass-panel rounded-3xl p-6">
          <GridSkeleton count={6} />
        </div>
      ) : currentAnimeList.length > 0 ? (
        <Reveal delay={120}>
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-display-md">
                New Releases: <span className="text-[var(--color-primary-accent)] tabular-nums">{currentAnimeList.length}</span> episodes
              </h2>
              <span className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full glass-pill text-xs text-[var(--color-global-text-muted)]">
                <span className="live-dot" aria-hidden="true" />
                {selectedLabel}
              </span>
            </div>
            <AnimeCardGrid animeList={currentAnimeList} />
          </div>
        </Reveal>
      ) : (
        <Reveal delay={120}>
          <div className="glass-panel rounded-3xl p-12 text-center">
            <div className="w-20 h-20 glass-pill rounded-full flex items-center justify-center mx-auto mb-6">
              <Clock className="w-10 h-10 text-[var(--color-primary-accent)]" aria-hidden="true" />
            </div>
            <h3 className="text-display-md mb-3 text-[var(--color-global-text)]">No releases scheduled for {selectedLabel}</h3>
            <p className="text-lead mb-6">Check back later or pick another day</p>
            <div className="flex gap-2 justify-center flex-wrap">
              {days.filter((d) => d.id !== selectedDay).map((otherDay) => (
                <button
                  key={otherDay.id}
                  onClick={() => setSelectedDay(otherDay.id)}
                  className="px-3 py-1.5 rounded-full glass-pill text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] hover:border-[var(--color-primary-accent-tr)] transition-colors"
                >
                  {otherDay.short}
                </button>
              ))}
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
}

export default Schedule;
