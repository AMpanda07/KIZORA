import React, { useEffect, useState } from 'react';
import { useSettings } from '../providers';
import { apiFetch } from '../utils/api';

const Schedule = () => {
  const { textColor, background } = useSettings();

  const fallbackSchedule = [
    { id: 1, title: 'Dr. Stone: Ryusui', day: 'Friday', time: '7:00 PM', episode: 'Episode 2', platform: 'Crunchyroll' },
    { id: 2, title: 'Kono Oto Tomare!: Sounds of Life', day: 'Friday', time: '8:00 PM', episode: 'Episode 4', platform: 'Crunchyroll' },
    { id: 3, title: 'Overgeared', day: 'Saturday', time: '6:00 PM', episode: 'Episode 3', platform: 'Crunchyroll' },
    { id: 4, title: 'March Comes In Like a Lion', day: 'Saturday', time: '7:30 PM', episode: 'Episode 2', platform: 'Crunchyroll' },
    { id: 5, title: 'Firefly Wedding', day: 'Sunday', time: '6:00 PM', episode: 'Episode 1', platform: 'Crunchyroll' },
    { id: 6, title: 'Dr. Stone: Ryusui', day: 'Sunday', time: '8:00 PM', episode: 'Episode 3', platform: 'Crunchyroll' },
  ];

  const [airingSchedule, setAiringSchedule] = useState(fallbackSchedule);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/provider/schedule', { signal: controller.signal })
      .then((data) => {
        if (Array.isArray(data?.days)) {
          const flattened = [];
          for (const dayObj of data.days) {
            for (const ev of dayObj.events || []) {
              flattened.push({
                id: ev.id || `${dayObj.weekday}-${ev.title}`,
                title: ev.title,
                day: dayObj.weekday,
                time: ev.airingTime || 'TBA',
                episode: `Episode ${ev.episode ?? '?'}`,
                platform: 'AniList Live',
              });
            }
          }
          if (flattened.length > 0) setAiringSchedule(flattened.slice(0, 18));
        }
      })
      .catch(() => {
        /* keep fallback schedule if backend is unavailable */
      });
    return () => controller.abort();
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: background, color: textColor }}>
      <nav style={{ padding: '20px', background: 'rgba(10, 10, 15, 0.8)', backdropFilter: 'blur(10px)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '18px' }}>Anime Schedule</h2>
          <p style={{ color: '#7b7b8a', margin: '0 0 24px 0' }}>Here's what's airing this week</p>
          <button style={{ padding: '8px 16px', background: '#b5a8ff', border: 'none', borderRadius: '6px', color: '#0a0a0f', fontSize: '13px', cursor: 'pointer' }}>
            View Full Calendar
          </button>
        </div>
      </nav>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
          {airingSchedule.map((show) => (
            <div
              key={show.id}
              style={{
                background: 'linear-gradient(135deg, #1e1e2e 0%, #0a0a0f 100%)',
                borderRadius: '8px',
                padding: '20px',
                border: '1px solid #2a2a3e',
                transition: 'transform 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{
                  padding: '4px 8px',
                  background: 'rgba(181, 168, 255, 0.1)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  color: '#b5a8ff',
                  marginRight: '8px',
                }}>
                  {show.platform}
                </span>
                <span style={{ fontWeight: '600', color: '#e4e4e7' }}>{show.title}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#7b7b8a', fontSize: '13px' }}>
                <span>{show.day} • {show.time}</span>
                <span>{show.episode}</span>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Schedule;