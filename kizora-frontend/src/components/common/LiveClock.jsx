import React from 'react';

/**
 * Real-time clock. Ticks every second.
 * Pauses when the tab is hidden to avoid wasted timers.
 */
export function LiveClock({ className = '', showSeconds = false }) {
  const [now, setNow] = React.useState(() => new Date());

  React.useEffect(() => {
    let intervalId = null;

    const start = () => {
      if (intervalId === null) {
        setNow(new Date());
        intervalId = setInterval(() => setNow(new Date()), 1000);
      }
    };
    const stop = () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    start();
    document.addEventListener('visibilitychange', onVisibility);
    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const time = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(showSeconds ? { second: '2-digit' } : {}),
  });
  const day = now.toLocaleDateString([], { weekday: 'short' });

  return (
    <div className={`flex items-center gap-2 font-mono text-xs tabular-nums ${className}`} aria-label={`Current time ${time}`}>
      <span className="live-dot" aria-hidden="true" />
      <span className="text-[var(--color-global-text-muted)]">{day}</span>
      <span className="text-[var(--color-global-text)]">{time}</span>
    </div>
  );
}

/**
 * Live countdown to a future Date. Re-renders every minute (or every second
 * when `precise`). Returns null-render when the target has passed.
 */
export function Countdown({ to, precise = false, className = '', prefix = '' }) {
  const [now, setNow] = React.useState(() => Date.now());

  React.useEffect(() => {
    let intervalId = null;
    const tick = () => setNow(Date.now());
    const start = () => {
      if (intervalId === null) {
        tick();
        intervalId = setInterval(tick, precise ? 1000 : 30000);
      }
    };
    const stop = () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };
    start();
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [precise]);

  if (!(to instanceof Date) || Number.isNaN(to.getTime())) return null;

  const diff = to.getTime() - now;
  if (diff <= 0) return null;

  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  let text;
  if (days > 0) text = `${days}d ${hours}h`;
  else if (hours > 0) text = `${hours}h ${minutes}m`;
  else text = `${minutes}m`;

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {text}
    </span>
  );
}

export default LiveClock;
