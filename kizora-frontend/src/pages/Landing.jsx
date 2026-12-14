import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, Sun, Moon } from 'lucide-react';
import { useTheme } from '../providers/ThemeProvider';
import { useAnime } from '../hooks/useAnime';

const FALLBACK_ANIME_BG = 'https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFCOcDmneX.jpg';

export function Landing() {
  const { theme, toggleTheme } = useTheme();
  const { anime: spotlightData } = useAnime('/spotlight');
  const [imgFailed, setImgFailed] = React.useState(false);
  const isDark = theme === 'dark';

  const bgImage = React.useMemo(() => {
    if (Array.isArray(spotlightData) && spotlightData.length > 0) {
      const match = spotlightData.find((a) => a?.bannerImage || a?.coverImage);
      if (match) return match.bannerImage || match.coverImage;
    }
    return FALLBACK_ANIME_BG;
  }, [spotlightData]);

  return (
    <div className="relative min-h-screen bg-[var(--color-global-primary-bg)] text-[var(--color-global-text)] flex flex-col overflow-hidden transition-colors duration-300">
      {/* Fallback atmospheric gradient (theme-aware) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 80% 60% at 50% 20%, rgba(244, 63, 94, 0.25), transparent 65%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(114, 47, 55, 0.35), transparent 60%), #0A0B10'
            : 'radial-gradient(ellipse 80% 60% at 50% 20%, rgba(114, 47, 55, 0.16), transparent 65%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(196, 188, 175, 0.45), transparent 60%), #E8E3D8',
        }}
        aria-hidden="true"
      />

      {/* Blurred anime background image */}
      {!imgFailed && bgImage && (
        <img
          src={bgImage}
          alt=""
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover blur-md scale-110 transition-opacity duration-500 pointer-events-none ${
            isDark ? 'opacity-45 brightness-75' : 'opacity-30 brightness-95 saturate-110'
          }`}
          loading="eager"
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[var(--color-global-primary-bg)]/50 via-[var(--color-global-primary-bg)]/45 to-[var(--color-global-primary-bg)]/95 pointer-events-none"
        aria-hidden="true"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between max-w-6xl w-full mx-auto px-4 sm:px-6 py-5">
        <span className="text-xl font-extrabold tracking-tight text-[var(--color-global-text)]">
          Ki<span className="text-[var(--color-primary-accent)]">ZORA</span>
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
        </button>
      </header>

      {/* Content overlay */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-12">
        <div className="text-center space-y-6 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-[var(--color-primary-accent)]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            HD Anime Streaming · Sub &amp; Dub
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight drop-shadow-sm">
            <span className="text-shimmer">KiZORA</span>
          </h1>

          <p className="text-base sm:text-lg text-[var(--color-global-text-muted)] max-w-xl mx-auto leading-relaxed">
            Cinematic HLS anime playback, real-time release schedules, and a clean watchlist built for every screen.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 pt-2">
            <Link
              to="/home"
              className="group inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-full bg-[var(--color-primary-accent)] hover:bg-[var(--color-primary-accent-dk)] text-white hover:text-white font-bold text-base sm:text-lg shadow-glow transition-all hover:-translate-y-0.5 active:scale-95"
            >
              Start Watching
              <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </Link>

            <Link
              to="/search"
              className="group inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] font-semibold text-base sm:text-lg transition-all hover:-translate-y-0.5 active:scale-95"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
              Explore Library
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
