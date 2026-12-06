import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Star } from 'lucide-react';

export const AnimeCard = ({ anime, layout = 'vertical' }) => {
  const animeId = anime._id || anime.malId || anime.id || '';
  
  if (layout === 'horizontal') {
    return (
      <Link to={`/anime/${animeId}`} className="group flex bg-kz-surface rounded-xl overflow-hidden border border-kz-border hover:border-kz-primary transition-colors">
        <div className="w-24 sm:w-32 h-36 sm:h-48 flex-shrink-0 relative">
          <img src={anime.coverImage || anime.poster} alt={anime.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Play className="text-white" size={20} />
          </div>
        </div>
        <div className="p-3 flex flex-col flex-1 min-w-0">
          <h3 className="font-bold text-sm sm:text-base line-clamp-2 text-kz-text group-hover:text-kz-primary transition-colors">
            {anime.title || 'Untitled'}
          </h3>
          <div className="flex items-center text-xs text-kz-muted mt-1 gap-2">
            {anime.score && (
              <span className="flex items-center">
                <Star size={12} className="text-kz-secondary mr-1" />
                {anime.score}
              </span>
            )}
            {anime.genres && anime.genres.length > 0 && (
              <span className="hidden sm:inline">{anime.genres.slice(0, 2).join(', ')}</span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link to={`/anime/${animeId}`} className="group block">
      <div className="relative rounded-lg overflow-hidden aspect-[2/3] mb-2 border border-transparent group-hover:border-kz-primary transition-colors">
        <img 
          src={anime.coverImage || anime.poster || anime.bannerImage || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600'} 
          alt={anime.title} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Play className="text-white" size={28} />
        </div>
        <div className="absolute top-2 right-2 bg-black/70 px-2 py-0.5 rounded text-xs font-bold flex items-center">
          <Star size={10} className="text-kz-secondary mr-0.5" />
          {anime.score || '-'}
        </div>
      </div>
      <h3 className="font-bold text-sm text-kz-text group-hover:text-kz-primary transition-colors line-clamp-1">
        {anime.title || 'Untitled'}
      </h3>
    </Link>
  );
};