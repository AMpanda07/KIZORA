import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Bookmark, Star, Film, Info, ArrowLeft, Clock3 } from 'lucide-react';
import { EpisodeSelector } from '../components/domain/EpisodeList';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { PageSpinner } from '../components/common/Spinner';
import { Reveal } from '../components/common/Reveal';

export function AnimeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [anime, setAnime] = React.useState(null);
  const [episodes, setEpisodes] = React.useState([]);
  const [recommendations, setRecommendations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [isWatchlisted, setIsWatchlisted] = React.useState(false);

  React.useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const apiUrl = '/api/provider';
        const res = await fetch(`${apiUrl}/info/${id}`);
        const data = await res.json();
        
        if (data) {
          setAnime(data);
          setEpisodes(data.episodes || [
            { id: '1', number: 1, title: 'Episode 1', duration: '24m' },
            { id: '2', number: 2, title: 'Episode 2', duration: '24m' },
            { id: '3', number: 3, title: 'Episode 3', duration: '24m' },
          ]);
        }

        // Fetch recommendations - use trending since recommendations endpoint redirects
        try {
          const recRes = await fetch(`${apiUrl}/trending`);
          const recData = await recRes.json();
          setRecommendations(Array.isArray(recData) ? recData.slice(0, 6) : []);
        } catch (recErr) {
          console.error('Failed to fetch recommendations:', recErr);
          setRecommendations([]);
        }
      } catch (err) {
        console.error('Failed to fetch anime details:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchDetails();
    }
  }, [id]);

  if (loading) {
    return <PageSpinner message="Loading anime details..." />;
  }

  if (!anime) {
    return (
      <div className="text-center py-24 space-y-4">
        <h1 className="text-2xl font-bold text-white">Anime not found</h1>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-lg bg-purple-600 text-white font-medium hover:brightness-110 transition-all"
        >
          Return Home
        </button>
      </div>
    );
  }

  const title = anime.title || anime.title_english || anime.title_romaji || 'Untitled';
  const coverImage = anime.coverImage || anime.image || '';
  const bannerImage = anime.bannerImage || coverImage;
  const description = anime.description || 'No description available.';
  const genres = anime.genres || [];
  const score = anime.averageScore || anime.score || 'N/A';
  const status = anime.status || 'Unknown';
  const totalEpisodes = anime.episodes || episodes.length;

  const handlePlayFirst = () => {
    if (episodes.length > 0) {
      const firstEp = episodes[0];
      navigate(`/watch/${id}/${firstEp.id || firstEp._id || 1}`);
    } else {
      navigate(`/watch/${id}/1`);
    }
  };

  const handleSelectEpisode = (ep) => {
    const epId = ep.id || ep._id || ep.number || 1;
    navigate(`/watch/${id}/${epId}`);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] transition-colors glass-pill px-3 py-2 rounded-full text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Hero Banner Section */}
      <Reveal>
        <div className="relative rounded-3xl overflow-hidden glass-panel">
          <div className="absolute inset-0 h-64 md:h-96 overflow-hidden">
            <img
              src={bannerImage}
              alt=""
              className="w-full h-full object-cover blur-md scale-110 opacity-30"
              aria-hidden="true"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-global-primary-bg)] via-[rgba(10,10,15,.6)] to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-violet-600/10 to-transparent" />
          </div>

          <div className="relative p-6 md:p-10 flex flex-col md:flex-row gap-8 items-start">
            <div className="w-44 sm:w-52 flex-shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10 aspect-[2/3] animate-float-slow">
              <img src={coverImage} alt={title} className="w-full h-full object-cover" />
            </div>

            <div className="flex-1 space-y-4 min-w-0">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] border border-[var(--color-primary-accent-tr)] backdrop-blur-md">
                    {status}
                  </span>
                  <span className="flex items-center gap-1 text-amber-300 font-semibold text-sm">
                    <Star className="w-4 h-4 fill-current" aria-hidden="true" />
                    {score}
                  </span>
                  <span className="flex items-center gap-1 text-[var(--color-global-text-muted)] text-sm">
                    <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
                    {totalEpisodes} Episodes
                  </span>
                </div>
                <h1 className="text-display-lg text-[var(--color-global-text)]">{title}</h1>
              </div>

              {genres.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {genres.map((genre, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 text-xs font-medium rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-lead line-clamp-4">
                {description.replace(/<[^>]*>/g, '')}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={handlePlayFirst}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-bold shadow-glow hover:brightness-110 hover:-translate-y-0.5 transition-all active:scale-95"
                >
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  Play Episode 1
                </button>

                <button
                  onClick={() => setIsWatchlisted(!isWatchlisted)}
                  className={`flex items-center gap-2 px-5 py-3 rounded-full border transition-all ${
                    isWatchlisted
                      ? 'bg-amber-400/15 text-amber-300 border-amber-400/30 shadow-glow'
                      : 'glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] border-transparent hover:border-[var(--color-primary-accent-tr)]'
                  }`}
                >
                  <Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} aria-hidden="true" />
                  {isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Episodes & Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Episodes List (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-display-md flex items-center gap-2">
              <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-fuchsia-400 rounded-full" aria-hidden="true" />
              <Film className="w-5 h-5 text-[var(--color-primary-accent)]" aria-hidden="true" />
              Episodes
            </h2>
            <span className="text-sm text-[var(--color-global-text-dim)]">{episodes.length} episodes available</span>
          </div>

          <div className="glass-panel rounded-2xl p-4">
            <EpisodeSelector
              episodes={episodes}
              onSelect={handleSelectEpisode}
              maxVisible={12}
            />
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-[var(--color-global-text)] flex items-center gap-2">
              <Info className="w-5 h-5 text-[var(--color-primary-accent)]" aria-hidden="true" />
              Information
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-1.5 border-b border-white/5">
                <span className="text-[var(--color-global-text-dim)]">Format</span>
                <span className="font-medium text-[var(--color-global-text)]">{anime.format || 'TV'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/5">
                <span className="text-[var(--color-global-text-dim)]">Status</span>
                <span className="font-medium text-[var(--color-global-text)]">{status}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/5">
                <span className="text-[var(--color-global-text-dim)]">Episodes</span>
                <span className="font-medium text-[var(--color-global-text)]">{totalEpisodes}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[var(--color-global-text-dim)]">Average Score</span>
                <span className="font-medium text-[var(--color-primary-accent)]">{score}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Reveal className="space-y-4 pt-4">
          <h2 className="text-display-md">Recommended Anime</h2>
          <AnimeCardGrid animeList={recommendations} />
        </Reveal>
      )}
    </div>
  );
}