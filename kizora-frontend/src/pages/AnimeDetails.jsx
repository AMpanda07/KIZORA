import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Bookmark, Star, Clock, Calendar, ArrowLeft, Share2, Heart, Film, Info } from 'lucide-react';
import { EpisodeSelector } from '../components/domain/EpisodeList';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { PageSpinner } from '../components/common/Spinner';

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
        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>

      {/* Hero Banner Section */}
      <div className="relative rounded-2xl overflow-hidden bg-purple-950/40 border border-purple-700/50">
        <div className="absolute inset-0 h-64 md:h-96 overflow-hidden">
          <img
            src={bannerImage}
            alt=""
            className="w-full h-full object-cover filter blur-sm opacity-30 transform scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-global-primary-bg)] via-[var(--color-global-primary-bg)]/80 to-transparent" />
        </div>

        <div className="relative p-6 md:p-10 flex flex-col md:flex-row gap-8 items-start">
          <div className="w-48 sm:w-60 flex-shrink-0 mx-auto md:mx-0 rounded-xl overflow-hidden shadow-2xl border border-purple-700/50 aspect-[2/3]">
            <img src={coverImage} alt={title} className="w-full h-full object-cover" />
          </div>

          <div className="flex-1 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-900/60 text-purple-300 border border-purple-700/50">
                  {status}
                </span>
                <span className="flex items-center gap-1 text-purple-400 font-medium text-sm">
                  <Star className="w-4 h-4 fill-current" />
                  {score}
                </span>
                <span className="text-gray-400 text-sm">• {totalEpisodes} Episodes</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight">{title}</h1>
            </div>

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {genres.map((genre, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 text-xs font-medium rounded-lg bg-purple-900/30 text-purple-300 border border-purple-700/50"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}

            <p className="text-gray-300 text-sm md:text-base leading-relaxed line-clamp-4">
              {description.replace(/<[^>]*>/g, '')}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={handlePlayFirst}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-bold shadow-glow hover:brightness-110 transition-all active:scale-95"
              >
                <Play className="w-5 h-5 fill-current" />
                Play Episode 1
              </button>

              <button
                onClick={() => setIsWatchlisted(!isWatchlisted)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl border transition-all ${
                  isWatchlisted
                    ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50'
                    : 'bg-purple-900/30 text-gray-300 hover:text-white border-purple-700/50 hover:bg-purple-700/30'
                }`}
              >
                <Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} />
                {isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Episodes & Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Episodes List (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Film className="w-6 h-6 text-purple-400" />
              Episodes
            </h2>
            <span className="text-sm text-gray-400">{episodes.length} episodes available</span>
          </div>

          <div className="bg-[var(--color-global-card)] rounded-2xl border border-[var(--color-global-border-color)] p-4">
            <EpisodeSelector
              episodes={episodes}
              onSelect={handleSelectEpisode}
              maxVisible={12}
            />
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="bg-[var(--color-global-card)] rounded-2xl border border-[var(--color-global-border-color)] p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Info className="w-5 h-5 text-purple-400" />
              Information
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-1 border-b border-purple-900/40">
                <span className="text-gray-400">Format</span>
                <span className="font-medium text-white">{anime.format || 'TV'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-purple-900/40">
                <span className="text-gray-400">Status</span>
                <span className="font-medium text-white">{status}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-purple-900/40">
                <span className="text-gray-400">Episodes</span>
                <span className="font-medium text-white">{totalEpisodes}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-purple-900/40">
                <span className="text-gray-400">Average Score</span>
                <span className="font-medium text-purple-400">{score}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="space-y-4 pt-4">
          <h2 className="text-2xl font-bold text-white">Recommended Anime</h2>
          <AnimeCardGrid animeList={recommendations} />
        </div>
      )}
    </div>
  );
}