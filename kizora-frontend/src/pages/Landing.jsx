import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';

export function Landing() {
  return (
    <div className="min-h-screen bg-[var(--color-global-primary-bg)] flex items-center justify-center overflow-hidden">
      {/* Anime banner background with blur */}
      <img
        src="https://images.wallpaperscrape.com/anime/4k-anime-background-4.jpg"
        alt="Anime background"
        className="absolute inset-0 w-full h-full object-cover blur-md brightness-50"
        loading="lazy"
      />

      {/* Content overlay */}
      <div className="relative z-10 text-center space-y-8 px-4">
        {/* Text Title */}
        <h1 className="text-6xl md:text-7xl font-bold text-white drop-shadow-2xl mb-6 inline-block">
          <span className="bg-gradient-to-r from-[#722F37] via-white to-[#722F37]">Ki</span>
          <span className="bg-gradient-to-r from-white via-[#722F37] to-white">ZORA</span>
        </h1>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/home"
            className="group inline-flex items-center gap-3 px-8 py-4 rounded-full bg-white text-[#722F37] font-bold text-lg shadow-lg hover:brightness-110 hover:-translate-y-0.5 transition-all active:scale-95"
          >
            Go to Home
            <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>

          <Link
            to="/search"
            className="group inline-flex items-center gap-3 px-8 py-4 rounded-full glass-pill text-[var(--color-global-text)] font-bold text-lg hover:-translate-y-0.5 transition-all active:scale-95"
          >
            Explore Library
            <Play className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </div>
  );
}