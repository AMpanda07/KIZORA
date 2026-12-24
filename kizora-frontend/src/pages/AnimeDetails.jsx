import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Bookmark, Star, Film, Info, Youtube } from 'lucide-react';
import { EpisodeSelector } from '../components/domain/EpisodeList';
import { PageSpinner } from '../components/common/Spinner';
import { Reveal } from '../components/common/Reveal';
import { useWatchlist } from '../providers/WatchlistProvider';
import { useToast } from '../components/common/Toaster';

export function AnimeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [anime, setAnime] = React.useState(null);
  const [episodes, setEpisodes] = React.useState([]);
  const [recommendations, setRecommendations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const { isWatchlisted, toggleWatchlist } = useWatchlist();
  const toast = useToast();

  React.useEffect(() => {
    if (!id) return undefined;
    const controller = new AbortController();
    let cancelled = false;

    const fetchDetails = async () => {
      setLoading(true);
      try {
        const apiUrl = '/api/provider';
        const res = await fetch(`${apiUrl}/info/${id}`, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Failed to fetch anime details: ${res.status}`);
        }
        const data = await res.json();
        if (cancelled) return;

        if (data && !data.error) {
          setAnime(data);
          const total = parseInt(data.episodes || data.totalEpisodes, 10) || 12;
          const eps = Array.from({ length: total }, (_, i) => ({
            id: String(i + 1),
            number: i + 1,
            title: `Episode ${i + 1}`,
          }));
          setEpisodes(eps);
        } else {
          setAnime(null);
        }

        try {
          const recRes = await fetch(`${apiUrl}/trending`, { signal: controller.signal });
          if (recRes.ok) {
            const recData = await recRes.json();
            if (!cancelled) {
              setRecommendations(Array.isArray(recData) ? recData.slice(0, 6) : []);
            }
          }
        } catch (recErr) {
          if (recErr.name !== 'AbortError' && !cancelled) {
            console.error('Failed to fetch recommendations:', recErr);
            setRecommendations([]);
          }
        }
      } catch (err) {
        if (err.name !== 'AbortError' && !cancelled) {
          console.error('Failed to fetch anime details:', err);
          setAnime(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDetails();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [id]);

  if (loading) {
    return <PageSpinner message="Loading anime details..." />;
  }

  if (!anime) {
    return (
      <div className="text-center py-24 space-y-4">
        <h1 className="text-2xl font-bold text-[var(--color-global-text)]">Anime not found</h1>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2.5 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-bold"
        >
          Return Home
        </button>
      </div>
    );
  }

  const title = anime.title || 'Untitled';
  const coverImage = anime.coverImage || '';
  const bannerImage = anime.bannerImage || coverImage;
  const description = anime.description || 'No description available.';
  const genres = anime.genres || [];
  const score = anime.tmdb?.vote_average ? anime.tmdb.vote_average.toFixed(1) : (anime.averageScore || anime.score || 'N/A');
  const ratingCount = anime.tmdb?.vote_count ? `${anime.tmdb.vote_count} votes` : '';
  const status = anime.status || 'Unknown';
  const totalEpisodes = anime.episodes || anime.totalEpisodes || episodes.length;
  const trailer = anime.tmdb?.trailer;

  // Info endpoint returns `seasons` (self + prequel/sequel), catalog returns `relations`.
  // Normalize both into one renderable list, excluding the current anime itself.
  const relations = (anime.relations || (anime.seasons || [])
    .filter(s => !s.isCurrent)
    .map(s => ({
      id: s._id,
      title: s.title,
      relationType: s.relation,
      status: s.status,
      coverImage: s.coverImage
    }))).filter(r => String(r.id) !== String(id));

  const handleToggleWatchlist = () => {
    const added = toggleWatchlist(anime);
    toast.success(added ? 'Added to watchlist' : 'Removed from watchlist');
  };

  const handlePlayFirst = () => {
    navigate(`/watch/${id}/1`);
  };

  const handleSelectEpisode = (ep) => {
    const epId = ep.id || ep._id || ep.number || 1;
    navigate(`/watch/${id}/${epId}`);
  };

  return (
    <div className="relative min-h-screen pb-20">
      {/* Cinematic Hero Section */}
      <div className="relative min-h-[50vh] md:min-h-[65vh] w-full overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={bannerImage}
            alt=""
            className="w-full h-full object-cover opacity-40 scale-105 blur-[2px]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-global-primary-bg)] via-[var(--color-global-primary-bg)]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-global-primary-bg)] via-transparent to-transparent" />
        </div>

        <div className="relative min-h-[50vh] md:min-h-[65vh] max-w-[1600px] mx-auto px-4 sm:px-6 flex items-end pt-28 pb-10 md:pb-12">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end w-full">
            {/* Poster with Glow */}
            <Reveal className="flex-shrink-0 relative group">
              <div className="absolute -inset-1 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
              <div className="relative w-36 sm:w-44 md:w-64 aspect-[2/3] rounded-xl overflow-hidden shadow-2xl border border-white/10">
                <img src={coverImage} alt={title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              </div>
            </Reveal>

            {/* Title and Metadata */}
            <div className="flex-1 space-y-6 text-center md:text-left min-w-0">
              <Reveal className="space-y-4">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <span className="px-3 py-1 rounded-full text-[10px] fontblack uppercase tracking-widest bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)]">
                    {status}
                  </span>
                  <span className="flex items-center gap-1.5 text-[var(--color-primary-accent)] font-bold text-sm">
                    <Star className="w-4 h-4 fill-current" />
                    {score}
                    {ratingCount && <span className="text-[var(--color-global-text-muted)]">{ratingCount}</span>}
                  </span>
                  <span className="text-[var(--color-global-text-muted)] text-sm font-medium">
                    {anime.releaseYear} • {anime.format || 'TV'} • {totalEpisodes} EPS
                  </span>
                </div>
                
                <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-black text-[var(--color-global-text)] leading-tight tracking-tighter uppercase italic break-words">
                  {title}
                </h1>

                <div className="flex flex-wrap justify-center md:justify-start gap-2">
                  {genres.map((genre, idx) => (
                    <span key={idx} className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:border-[var(--color-primary-accent)] transition-all">
                      {genre}
                    </span>
                  ))}
                </div>
              </Reveal>

              <Reveal className="flex flex-wrap items-center justify-center md:justify-start gap-3 sm:gap-4">
                <button
                  onClick={handlePlayFirst}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-3 px-6 sm:px-10 py-3.5 sm:py-4 rounded-2xl bg-[var(--color-primary-accent)] text-white font-black uppercase tracking-widest text-sm shadow-glow hover:brightness-110 hover:-translate-y-1 transition-all active:scale-95"
                >
                  <Play className="w-6 h-6 fill-current" />
                  Watch Now
                </button>
                <button
                  onClick={handleToggleWatchlist}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 sm:px-8 py-3.5 sm:py-4 rounded-2xl font-bold text-sm transition-all border ${
                    isWatchlisted(id)
                      ? 'bg-[var(--color-primary-accent)]/15 text-[var(--color-primary-accent)] border-[var(--color-primary-accent)]/40'
                      : 'bg-[var(--color-surface-subtle)] text-[var(--color-global-text)] border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <Bookmark className={`w-5 h-5 ${isWatchlisted(id) ? 'fill-current' : ''}`} />
                  {isWatchlisted(id) ? 'In Watchlist' : 'Add to Watchlist'}
                </button>
              </Reveal>
            </div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-12 grid grid-cols-1 lg:grid-cols-4 gap-12">
        {/* Left Column - Main Details */}
        <div className="lg:col-span-3 space-y-12">
          {/* Synopsis Section */}
          <section className="space-y-4">
            <h2 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3">
              <span className="w-1.5 h-6 bg-[var(--color-primary-accent)] rounded-full" />
              Synopsis
            </h2>
            <div className="glass-panel p-6 rounded-2xl border border-[var(--color-border-subtle)]">
              <p className="text-lg leading-relaxed text-[var(--color-global-text-muted)] font-medium">
                {description.replace(/<[^>]*>/g, '')}
              </p>
            </div>
          </section>

          {/* Trailer Section */}
          {trailer && (
            <section className="space-y-4">
              <h2 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3">
                <Youtube className="w-5 h-5 text-[var(--color-primary-accent)]" />
                Trailer
              </h2>
              <div className="glass-panel rounded-2xl border border-[var(--color-border-subtle)] overflow-hidden">
                <div className="relative aspect-video">
                  <iframe
                    src={trailer.embedUrl}
                    title={`${title} - Trailer`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              </div>
            </section>
          )}

          {/* Cast Section */}
          {anime.tmdb?.cast && anime.tmdb.cast.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3">
                <Film className="w-5 h-5 text-[var(--color-primary-accent)]" />
                Cast
              </h2>
              <div className="glass-panel p-4 rounded-2xl border border-[var(--color-border-subtle)]">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {anime.tmdb.cast.slice(0, 12).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center gap-3"
                    >
                      {member.profile_path ? (
                        <img src={member.profile_path} alt={member.name} className="w-10 h-10 object-cover rounded-full" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[var(--color-surface-subtle)] flex items-center justify-center">
                          <Film className="w-5 h-5 text-[var(--color-global-text-muted)]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--color-global-text)] truncate">{member.name}</p>
                        <p className="text-[8px] text-[var(--color-global-text-muted)] truncate">{member.character}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Watch Providers Section */}
          {anime.tmdb?.watchProviders && (
            <section className="space-y-4">
              <h2 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3">
                <span className="w-1.5 h-6 bg-[var(--color-primary-accent)] rounded-full" />
                Where to Watch
              </h2>
              <div className="glass-panel p-4 rounded-2xl border border-[var(--color-border-subtle)] space-y-4">
                {/* Streaming (Subscription) */}
                {anime.tmdb.watchProviders.flatrate && anime.tmdb.watchProviders.flatrate.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-global-text-muted)] mb-2">Streaming</p>
                    <div className="flex flex-wrap gap-2">
                      {anime.tmdb.watchProviders.flatrate.map((p) => (
                        <span
                          key={p.provider_id}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] text-sm font-medium"
                        >
                          {p.logo_path && <img src={p.logo_path} alt={p.provider_name} className="w-4 h-4" />}
                          <span>{p.provider_name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rent */}
                {anime.tmdb.watchProviders.rent && anime.tmdb.watchProviders.rent.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-global-text-muted)] mb-2">Rent</p>
                    <div className="flex flex-wrap gap-2">
                      {anime.tmdb.watchProviders.rent.map((p) => (
                        <span
                          key={p.provider_id}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] text-sm font-medium"
                        >
                          {p.logo_path && <img src={p.logo_path} alt={p.provider_name} className="w-4 h-4" />}
                          <span>{p.provider_name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Relations (Seasons) Section */}
          {relations.length > 0 && (
            <section className="space-y-6">
              <h2 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3">
                <span className="w-1.5 h-6 bg-[var(--color-primary-accent)] rounded-full" />
                Seasons & Relations
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {relations.map((rel) => (
                  <button
                    key={rel.id}
                    onClick={() => navigate(`/anime/${rel.id}`)}
                    className="group relative aspect-[2/3] rounded-xl overflow-hidden border border-[var(--color-border-subtle)] hover:border-[var(--color-primary-accent)] transition-all text-left"
                  >
                    {rel.coverImage ? (
                      <img src={rel.coverImage} alt={rel.title} className="w-full h-full object-cover opacity-75 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500" />
                    ) : (
                      <div className="w-full h-full bg-[var(--color-surface-subtle)] flex items-center justify-center group-hover:bg-[var(--color-surface-hover)] transition-colors">
                        <Film className="w-8 h-8 text-[var(--color-global-text-dim)]" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <p className="text-[10px] font-black uppercase text-rose-400 mb-0.5">{(rel.relationType || 'Related').replace(/_/g, ' ')}</p>
                      <p className="text-xs font-bold text-white line-clamp-2 leading-tight">{rel.title}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Episode Section */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3">
                <span className="w-1.5 h-6 bg-[var(--color-primary-accent)] rounded-full" />
                Episodes
              </h2>
              <span className="text-[10px] font-bold text-[var(--color-global-text-muted)] bg-[var(--color-surface-subtle)] px-3 py-1.5 rounded-full border border-[var(--color-border-subtle)] uppercase tracking-tighter">
                {episodes.length} Episodes Available
              </span>
            </div>
            <div className="glass-panel p-4 rounded-3xl border border-[var(--color-border-subtle)] overflow-hidden">
              <EpisodeSelector
                episodes={episodes}
                onSelect={handleSelectEpisode}
              />
            </div>
          </section>
        </div>

        {/* Right Column - Information Sidebar */}
        <aside className="space-y-8">
          <section className="glass-panel p-6 rounded-3xl border border-[var(--color-border-subtle)] space-y-6">
            <h3 className="text-lg font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3 border-b border-[var(--color-border-subtle)] pb-4">
              <Info className="w-5 h-5 text-[var(--color-primary-accent)]" />
              Details
            </h3>
            
            <div className="space-y-4">
              {[
                { label: 'Type', value: anime.format || 'TV' },
                { label: 'Status', value: status },
                { label: 'Aired', value: anime.releaseYear },
                { label: 'Score', value: score, highlight: true },
                { label: 'Japanese', value: anime.japaneseTitle },
              ].map((item, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[var(--color-global-text-muted)]">{item.label}</span>
                  <span className={`text-sm font-bold truncate ${item.highlight ? 'text-[var(--color-primary-accent)]' : 'text-[var(--color-global-text)]'}`}>
                    {item.value || 'Unknown'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recommendations Sidebar (Mini) */}
          {recommendations.length > 0 && (
            <section className="space-y-4">
              <h3 className="text-lg font-black text-[var(--color-global-text)] italic uppercase tracking-widest flex items-center gap-3">
                Related
              </h3>
              <div className="space-y-3">
                {recommendations.slice(0, 3).map((rec) => (
                  <button
                    key={rec._id}
                    onClick={() => navigate(`/anime/${rec._id}`)}
                    className="w-full flex gap-3 p-2 rounded-xl hover:bg-[var(--color-surface-hover)] transition-all text-left group"
                  >
                    <div className="w-16 h-20 flex-shrink-0 rounded-lg overflow-hidden border border-[var(--color-border-subtle)]">
                      <img src={rec.coverImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <p className="text-sm font-bold text-[var(--color-global-text)] line-clamp-1 group-hover:text-[var(--color-primary-accent)] transition-colors">{rec.title}</p>
                      <p className="text-[10px] font-medium text-[var(--color-global-text-muted)] mt-1 uppercase tracking-wider">{rec.status}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
