import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, Play, Star } from 'lucide-react';
import { GridSkeleton } from '../components/common/Skeleton';
import { Reveal } from '../components/common/Reveal';

const DAY_IDS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function Schedule() {
  const todayId = React.useMemo(() => DAY_IDS[new Date().getDay()], []);
  const [selectedDay, setSelectedDay] = React.useState(todayId);
  const [weekOffset, setWeekOffset] = React.useState(0);
  const [daysByKey, setDaysByKey] = React.useState({});
  const [weekRange, setWeekRange] = React.useState(null);
  const [timezone, setTimezone] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(true);
  const [hasError, setHasError] = React.useState(false);
  const [retryKey, setRetryKey] = React.useState(0);

  const days = [
    { id: 'monday', label: 'Monday', short: 'Mon' },
    { id: 'tuesday', label: 'Tuesday', short: 'Tue' },
    { id: 'wednesday', label: 'Wednesday', short: 'Wed' },
    { id: 'thursday', label: 'Thursday', short: 'Thu' },
    { id: 'friday', label: 'Friday', short: 'Fri' },
    { id: 'saturday', label: 'Saturday', short: 'Sat' },
    { id: 'sunday', label: 'Sunday', short: 'Sun' },
  ];

  // Backend groups the week Monday..Sunday and returns { days: [{ weekday, events, ... }] }
  React.useEffect(() => {
    let cancelled = false;
    const fetchSchedule = async () => {
      setIsLoading(true);
      setHasError(false);
      try {
        const response = await fetch(`/api/provider/schedule?weekOffset=${weekOffset}`);
        if (!response.ok) throw new Error(`Schedule request failed: ${response.status}`);
        const data = await response.json();

        // Map the days array into { monday: [...events], ... } for tab lookup
        const byDay = {};
        for (const day of data?.days || []) {
          const key = (day.weekday || '').toLowerCase();
          if (key) byDay[key] = day.events || [];
        }

        if (!cancelled) {
          setDaysByKey(byDay);
          setWeekRange(data?.weekRange || null);
          setTimezone(data?.timezone || '');
        }
      } catch (err) {
        console.error('Failed to fetch schedule:', err);
        if (!cancelled) {
          setDaysByKey({});
          setHasError(true);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchSchedule();
    return () => { cancelled = true; };
  }, [weekOffset, retryKey]);

  const currentEvents = daysByKey[selectedDay] || [];
  const selectedLabel = days.find((d) => d.id === selectedDay)?.label || selectedDay;

  return (
    <div className="space-y-8">
      {/* Header */}
      <Reveal>
        <div className="flex flex-col gap-2">
          <h1 className="text-display-lg flex items-center gap-3">
            <span className="w-1 h-10 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] rounded-full shadow-glow" aria-hidden="true" />
            <CalendarIcon className="w-7 h-7 text-[var(--color-primary-accent)]" aria-hidden="true" />
            Release Schedule
          </h1>
          <p className="text-lead max-w-2xl">
            Track your favorite ongoing anime release days and never miss an episode.
            {timezone ? ` All times shown in ${timezone}.` : ''}
          </p>
        </div>
      </Reveal>

      {/* Week navigation */}
      <Reveal delay={60}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-2 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setWeekOffset(0)}
              disabled={weekOffset === 0}
              className={`px-4 py-1.5 rounded-full glass-pill text-sm font-medium transition-colors ${
                weekOffset === 0
                  ? 'text-[var(--color-global-text-dim)] cursor-default'
                  : 'text-[var(--color-primary-accent)] hover:border-[var(--color-primary-accent-tr)]'
              }`}
            >
              {weekOffset === 0 ? 'This Week' : 'Back to This Week'}
            </button>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-2 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          {weekRange && (
            <span className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full glass-pill text-xs text-[var(--color-global-text-muted)] tabular-nums">
              <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
              {weekRange.start} → {weekRange.end}
            </span>
          )}
        </div>
      </Reveal>

      {/* Days Tabs */}
      <Reveal delay={80}>
        <div className="glass-panel rounded-2xl p-3">
          <div className="flex overflow-x-auto gap-2 pt-2.5 pb-1 scrollbar-none" role="tablist" aria-label="Days of the week">
            {days.map((day) => {
              const isSelected = selectedDay === day.id;
              const isToday = weekOffset === 0 && day.id === todayId;
              return (
                <button
                  key={day.id}
                  onClick={() => setSelectedDay(day.id)}
                  role="tab"
                  aria-selected={isSelected}
                  className={`relative px-4 py-2.5 rounded-xl font-medium text-sm whitespace-nowrap transition-all duration-200 border ${
                    isSelected
                      ? 'bg-[var(--color-primary-accent)] text-white border-transparent shadow-glow'
                      : 'bg-[var(--color-surface-subtle)] text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] border-[var(--color-border-subtle)]'
                  }`}
                >
                  <span className="hidden sm:inline">{day.label}</span>
                  <span className="sm:hidden">{day.short}</span>
                  {isToday && (
                    <span
                      className={`absolute -top-2 -right-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide ${
                        isSelected
                          ? 'bg-white text-[var(--color-primary-accent)]'
                          : 'bg-[var(--color-primary-accent)] text-white'
                      }`}
                    >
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
      ) : hasError ? (
        <Reveal delay={120}>
          <div className="glass-panel rounded-3xl p-12 text-center">
            <Clock className="w-10 h-10 text-[var(--color-primary-accent)] mx-auto mb-4" aria-hidden="true" />
            <h3 className="text-display-md mb-3 text-[var(--color-global-text)]">Schedule unavailable</h3>
            <p className="text-lead mb-6">Could not load the airing schedule. Please try again.</p>
            <button
              onClick={() => setRetryKey((k) => k + 1)}
              className="px-5 py-2.5 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-semibold hover:brightness-110 transition-all"
            >
              Retry
            </button>
          </div>
        </Reveal>
      ) : currentEvents.length > 0 ? (
        <Reveal delay={120}>
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-display-md">
                New Episodes:{' '}
                <span className="text-[var(--color-primary-accent)] tabular-nums">{currentEvents.length}</span>
              </h2>
              <span className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full glass-pill text-xs text-[var(--color-global-text-muted)]">
                <span className="live-dot" aria-hidden="true" />
                {selectedLabel}
              </span>
            </div>
            <div className="space-y-3">
              {currentEvents.map((event, index) => (
                <Reveal key={event.id || index} delay={Math.min(index * 40, 240)}>
                  <Link
                    to={`/anime/${event.malId || event.animeId}`}
                    className="group flex items-center gap-4 p-3 sm:p-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-global-card)]/85 backdrop-blur-md hover:border-[var(--color-primary-accent-tr)] hover:shadow-glow transition-all"
                  >
                    {/* Poster */}
                    <div className="relative w-14 h-20 sm:w-16 sm:h-24 flex-shrink-0 rounded-lg overflow-hidden border border-[var(--color-border-subtle)]">
                      {event.coverImage ? (
                        <img
                          src={event.coverImage}
                          alt={event.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.08]"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-[var(--color-global-surface)] flex items-center justify-center">
                          <Play className="w-5 h-5 text-[var(--color-global-text-dim)]" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-[var(--color-global-text)] text-sm sm:text-base line-clamp-1 group-hover:text-[var(--color-primary-accent)] transition-colors">
                        {event.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-[var(--color-global-text-muted)]">
                        <span className="flex items-center gap-1 font-semibold text-[var(--color-primary-accent)]">
                          EP {event.episode ?? '?'}
                        </span>
                        <span className="flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {event.airingTime}
                        </span>
                        {event.score && (
                          <span className="flex items-center gap-1">
                            <Star className="w-3 h-3 fill-current text-[var(--color-primary-accent)]" aria-hidden="true" />
                            {event.score}
                          </span>
                        )}
                        {event.genres?.length > 0 && (
                          <span className="hidden md:inline line-clamp-1">
                            {event.genres.slice(0, 3).join(' · ')}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Countdown / status */}
                    <div className="flex-shrink-0 text-right">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                          event.status === 'AIRED'
                            ? 'text-[var(--color-global-text-muted)] bg-[var(--color-surface-subtle)] border-[var(--color-border-subtle)]'
                            : 'text-[var(--color-primary-accent)] bg-[var(--color-primary-accent)]/10 border-[var(--color-primary-accent)]/25'
                        }`}
                      >
                        {event.status === 'AIRED' ? 'Aired' : 'Upcoming'}
                      </span>
                      <p className="mt-1.5 text-[11px] text-[var(--color-global-text-dim)] tabular-nums hidden sm:block">
                        {event.timeUntilAiring || ''}
                      </p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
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
              {days.filter((d) => (daysByKey[d.id] || []).length > 0).map((otherDay) => (
                <button
                  key={otherDay.id}
                  onClick={() => setSelectedDay(otherDay.id)}
                  className="px-3 py-1.5 rounded-full glass-pill text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] hover:border-[var(--color-primary-accent-tr)] transition-colors"
                >
                  {otherDay.short} ({(daysByKey[otherDay.id] || []).length})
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
