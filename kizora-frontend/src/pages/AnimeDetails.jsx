import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Play, Star, BookmarkPlus, Film } from 'lucide-react';
import { animeService } from '../services/animeService';
import { useWatchlist } from '../hooks/useStorage';
import { EpisodeList } from '../components/domain/EpisodeList';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { Button } from '../components/common/Button';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { GenrePill } from '../components/domain/GenrePill';

export const AnimeDetails = () => {
  const { id } = useParams();
  const [anime, setAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { toggleWatchlist, isInWatchlist } = useWatchlist();
  const inWatchlist = anime ? isInWatchlist(anime.id) : false;

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const [animeData, episodesData] = await Promise.all([
          animeService.getAnime(id),
          animeService.getEpisodes(id)
        ]);
        setAnime(animeData);
        setEpisodes(episodesData || []);
      } catch (err) {
        setError(err.message || 'Failed to load anime details');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleWatchNow = () => {
    if (episodes && episodes.length > 0) {
      window.location.href = `/watch/${anime.id}/${episodes[0].episodeNumber || 1}`;
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--global-primary-bg)] text-[var(--global-text)]">
        <KizoraNavbar />
        <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
          <ErrorState 
            message={error}
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--global-primary-bg)] text-[var(--global-text)]">
        <KizoraNavbar />
        <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
          <div className="space-y-8">
            <Skeleton className="w-full h-[300px] md:h-[400px] rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 lg:gap-8">
              <Skeleton className="h-[500px] rounded-2xl" />
              <div className="md:col-span-3 space-y-4">
                <Skeleton className="h-10 w-2/3 rounded" />
                <Skeleton className="h-6 w-full rounded" />
                <Skeleton className="h-6 w-full rounded" />
                <Skeleton className="h-6 w-3/4 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!anime) {
    return (
      <div className="min-h-screen bg-[var(--global-primary-bg)] text-[var(--global-text)]">
        <KizoraNavbar />
        <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
          <div className="px-4 lg:px-0">
            <ErrorState 
              title="Anime Not Found"
              message="The requested anime could not be found."
            />
          </div>
        </div>
      </div>
    );
  }

  const animeId = anime.id || anime._id || anime.malId;
  const totalEpisodes = anime.totalEpisodes || anime.episodes || episodes?.length || 24;

  return (
    <div className="min-h-screen bg-[var(--global-primary-bg)] text-[var(--global-text)]">
      <KizoraNavbar />

      <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
        <div className="space-y-8 px-4 lg:px-0">
          {/* Hero Banner */}
          <div className="relative h-[280px] sm:h-[340px] md:h-[400px] lg:h-[500px] rounded-2xl overflow-hidden shadow-2xl">
            <img
              src={anime.bannerImage || anime.coverImage || anime.poster}
              alt={`${anime.title} banner`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[var(--global-primary-bg)] via-[var(--global-primary-bg)]/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-transparent" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 lg:gap-8">
            {/* Sidebar */}
            <div className="md:col-span-1">
              <div className="sticky top-24 space-y-4">
                <div className="relative rounded-xl overflow-hidden shadow-lg">
                  <img
                    src={anime.coverImage || anime.poster}
                    alt={anime.title}
                    className="w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--global-primary-bg)]/60 to-transparent" />
                </div>

                <div className="space-y-3">
                  <Button
                    onClick={handleWatchNow}
                    className="w-full bg-gradient-to-r from-[var(--primary-accent)] to-[var(--primary-accent-dk)] hover:brightness-110 font-bold py-2.5"
                  >
                    <Play size={18} className="mr-2 fill-current" />
                    Watch Episodes
                  </Button>

                  <Button
                    variant={inWatchlist ? "secondary" : "outline"}
                    className={`w-full ${inWatchlist ? 'border-[var(--primary-accent)] text-[var(--primary-accent)]' : ''}`}
                    onClick={() => toggleWatchlist(anime)}
                  >
                    <BookmarkPlus size={18} className="mr-2" />
                    {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                  </Button>
                </div>

                {/* Info Cards */}
                <div className="space-y-3">
                  <div className="bg-[var(--global-card)]/50 border border-[var(--global-border-color)] rounded-lg p-3">
                    <div className="text-xs text-[var(--global-text-muted)] mb-2">Score</div>
                    <div className="flex items-center font-bold text-[var(--primary-accent)] text-lg">
                      <Star size={16} className="mr-1" />
                      {anime.score || '-'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[var(--global-card)]/50 border border-[var(--global-border-color)] rounded-lg p-3">
                      <div className="text-xs text-[var(--global-text-muted)] mb-1">Episodes</div>
                      <div className="font-bold text-[var(--global-text)]">{totalEpisodes}</div>
                    </div>
                    <div className="bg-[var(--global-card)]/50 border border-[var(--global-border-color)] rounded-lg p-3 text-center">
                      <div className="text-xs text-[var(--global-text-muted)] mb-1">Status</div>
                      <div className="font-bold text-[var(--primary-accent)] text-sm">{anime.status || 'Ongoing'}</div>
                    </div>
                  </div>

                  <div className="bg-[var(--global-card)]/50 border border-[var(--global-border-color)] rounded-lg p-3">
                    <div className="text-xs text-[var(--global-text-muted)] mb-2">Type</div>
                    <div className="font-medium text-[var(--global-text)]">{(anime.type || 'TV').toUpperCase()}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="md:col-span-3 space-y-6">
              <div>
                <h1 className="text-2xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-4 leading-tight">
                  {anime.title || 'Untitled'}
                </h1>
                
                {anime.japaneseTitle && (
                  <p className="text-sm text-[var(--global-text-muted)] mb-4 italic">
                    {anime.japaneseTitle}
                  </p>
                )}

                {/* Genres */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {anime.genres?.map(g => (
                    <GenrePill key={g} genre={g} />
                  ))}
                </div>

                {/* Synopsis */}
                <div className="bg-[var(--global-card)]/30 border border-[var(--global-border-color)]/50 rounded-xl p-4 mb-6">
                  <h3 className="font-bold text-[var(--global-text)] mb-2">Synopsis</h3>
                  <p className="text-sm text-[var(--global-text-muted)] leading-relaxed">
                    {anime.synopsis || anime.description || 'No synopsis available.'}
                  </p>
                </div>

                {/* Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm mb-6">
                  {anime.releaseYear && (
                    <div className="bg-[var(--global-card)]/30 border border-[var(--global-border-color)]/50 rounded-lg p-3">
                      <div className="text-xs text-[var(--global-text-muted)] mb-1">Release Year</div>
                      <div className="font-medium text-[var(--global-text)]">{anime.releaseYear || anime.year || 'TBA'}</div>
                    </div>
                  )}
                  {anime.duration && (
                    <div className="bg-[var(--global-card)]/30 border border-[var(--global-border-color)]/50 rounded-lg p-3">
                      <div className="text-xs text-[var(--global-text-muted)] mb-1">Duration</div>
                      <div className="font-medium text-[var(--global-text)]">{anime.duration}</div>
                    </div>
                  )}
                  {anime.rating && (
                    <div className="bg-[var(--global-card)]/30 border border-[var(--global-border-color)]/50 rounded-lg p-3">
                      <div className="text-xs text-[var(--global-text-muted)] mb-1">Rating</div>
                      <div className="font-medium text-[var(--global-text)]">{anime.rating}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Season Selector */}
              {anime.seasons && anime.seasons.length > 1 && (
                <div className="bg-[var(--global-card)]/30 border border-[var(--global-border-color)]/50 rounded-xl p-4 mb-6">
                  <h3 className="font-bold text-[var(--global-text)] mb-3">Related Seasons</h3>
                  <select
                    className="w-full bg-[var(--global-primary-bg)] border border-[var(--global-border-color)] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[var(--primary-accent)]"
                    defaultValue={anime.seasons.find(s => s.isCurrent)?._id || anime.id}
                    onChange={(e) => {
                      if (e.target.value && e.target.value !== String(anime.id)) {
                        window.location.href = `/anime/${e.target.value}`;
                      }
                    }}
                  >
                    {anime.seasons.map((season) => (
                      <option key={season._id} value={season._id} className="bg-[var(--global-primary-bg)]">
                        {season.title} {season.relation && `(${season.relation.replace('_', ' ')})`}
                      </option>
                    ))}
                  </select>
                </div>
              )}


              {/* Episodes Section */}
              <div>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
                  <Film className="text-[var(--primary-accent)]" size={24} />
                  Episodes ({totalEpisodes})
                </h2>
                <EpisodeList 
                  episodes={episodes} 
                  animeId={animeId} 
                  totalEpisodes={totalEpisodes}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};