import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, Sun, Moon } from 'lucide-react';
import { useTheme } from '../providers/ThemeProvider';

export function Landing() {
  const { theme, toggleTheme } = useTheme();
  const [imgFailed, setImgFailed] = React.useState(false);

  return (
    <div className="relative min-h-screen bg-[#0A0B10] text-white flex flex-col overflow-hidden">
      {/* Fallback atmospheric gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 20%, rgba(220, 20, 60, 0.25), transparent 65%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(114, 47, 55, 0.35), transparent 60%), #0A0B10',
        }}
        aria-hidden="true"
      />

      {/* Anime banner background with blur */}
      {!imgFailed && (
        <img
          src="https://images.wallpaperscrape.com/anime/4k-anime-background-4.jpg"
          alt=""
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover blur-sm opacity-45 scale-105"
          loading="eager"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-[#0A0B10]" aria-hidden="true" />

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between max-w-6xl w-full mx-auto px-4 sm:px-6 py-5">
        <span className="text-xl font-extrabold tracking-tight text-white">
          Ki<span className="text-rose-400">ZORA</span>
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
        </button>
      </header>

      {/* Content overlay */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-12">
        <div className="text-center space-y-6 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-xs font-medium text-rose-300">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            HD Anime Streaming · Sub &amp; Dub
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight drop-shadow-2xl">
            <span className="bg-gradient-to-r from-rose-300 via-white to-rose-400 bg-clip-text text-transparent">
              KiZORA
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-200 max-w-xl mx-auto leading-relaxed">
            Cinematic HLS anime playback, real-time release schedules, and a clean watchlist built for every screen.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 pt-2">
            <Link
              to="/home"
              className="group inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-base sm:text-lg shadow-lg transition-all hover:-translate-y-0.5 active:scale-95"
            >
              Start Watching
              <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </Link>

            <Link
              to="/search"
              className="group inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-md text-white font-semibold text-base sm:text-lg transition-all hover:-translate-y-0.5 active:scale-95"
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
