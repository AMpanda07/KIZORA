import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import PosterImage from '../components/common/PosterImage';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'Asia/Tokyo',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
];

const Schedule = () => {
  const [weekOffset, setWeekOffset] = useState(0);
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [days, setDays] = useState([]);
  const [selectedDay, setSelectedDay] = useState('');
  const [weekRange, setWeekRange] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    apiFetch(`/api/schedule?weekOffset=${weekOffset}&timezone=${encodeURIComponent(timezone)}`, {
      signal: controller.signal,
    })
      .then((data) => {
        const list = Array.isArray(data?.days) ? data.days : [];
        setDays(list);
        setWeekRange(data?.weekRange || null);
        const today = list.find((d) => d.isToday) || list[0];
        if (today) setSelectedDay(today.date);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Unable to load schedule.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [weekOffset, timezone]);

  const activeDay = days.find((d) => d.date === selectedDay) || days[0] || null;
  const events = activeDay?.events || [];

  return (
    <div className="kz-container kz-main">
      <div className="kz-section-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 className="kz-section-title" style={{ fontSize: '1.85rem' }}>Weekly Anime Release Schedule</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--kz-text-muted)', fontSize: '0.88rem' }}>
            {weekRange ? `${weekRange.start} to ${weekRange.end}` : 'Monday through Sunday'} • {timezone}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="kz-btn" onClick={() => setWeekOffset((w) => w - 1)}>
            ← Prev Week
          </button>
          <button type="button" className="kz-btn" disabled={weekOffset === 0} onClick={() => setWeekOffset(0)}>
            This Week
          </button>
          <button type="button" className="kz-btn" onClick={() => setWeekOffset((w) => w + 1)}>
            Next Week →
          </button>
          <select
            className="kz-select"
            style={{ width: 'auto' }}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            aria-label="Select timezone"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {/* Monday - Sunday Tabs */}
      {days.length > 0 && (
        <div className="kz-tabs" role="tablist" aria-label="Days of the week">
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              role="tab"
              aria-selected={activeDay?.date === d.date}
              className={`kz-tab ${activeDay?.date === d.date ? 'active' : ''}`}
              onClick={() => setSelectedDay(d.date)}
            >
              {d.weekday} ({d.dayNumber}) {d.isToday ? '• Today' : ''}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="kz-grid-wide">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="kz-skeleton" style={{ height: '108px' }} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
          No scheduled releases for {activeDay?.weekday || 'this day'}.
        </div>
      ) : (
        <div className="kz-grid-wide">
          {events.map((ev) => (
            <Link
              key={ev.id}
              to={`/anime/${ev.malId || ev.animeId}`}
              className="kz-panel"
              style={{ display: 'flex', gap: '14px', alignItems: 'center' }}
            >
              <div style={{ width: '64px', height: '92px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
                <PosterImage src={ev.coverImage} alt={ev.title} title={ev.title} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                  <span className="kz-badge">EP {ev.episode ?? '?'}</span>
                  <span className="kz-badge">{ev.status}</span>
                </div>
                <strong style={{ display: 'block', marginBottom: '4px' }}>{ev.title}</strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--kz-text-muted)' }}>
                  {ev.airingTime} • {ev.timeUntilAiring}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Schedule;