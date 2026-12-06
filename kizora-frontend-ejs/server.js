const express = require('express');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static('public'));

// Set EJS as the template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Proxy API requests to backend
const API_BASE = 'http://localhost:5000/api/provider';

// Homepage route - fetch data from backend
app.get('/', async (req, res) => {
    try {
        // Fetch all required data in parallel for performance
        const [popular, trending, recent, genres] = await Promise.allSettled([
            fetch(`${API_BASE}/popular`).then(r => r.json()),
            fetch(`${API_BASE}/trending`).then(r => r.json()),
            fetch(`${API_BASE}/recent`).then(r => r.json()),
            fetch(`${API_BASE}/genres`).then(r => r.json())
        ]);

        // Use fallback data if requests fail
        const heroAnime = popular.status === 'fulfilled' ? popular.value.slice(0, 8) : [];
        const trendingData = trending.status === 'fulfilled' ? trending.value.slice(0, 12) : [];
        const recentData = recent.status === 'fulfilled' ? recent.value.slice(0, 12) : [];
        const genreList = genres.status === 'fulfilled' && Array.isArray(genres.value) ? genres.value : 
            ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Isekai', 'Mecha', 'Mystery', 'Romance'];

        res.render('index', {
            title: 'KIZORA Anime',
            heroAnime,
            trendingData,
            recentData,
            newEpisodes: [], // Will be populated by backend if available
            genres: genreList,
            user: null, // Not logged in
            loading: false,
            currentSlide: 0
        });
    } catch (error) {
        console.error('Error fetching data:', error);
        res.render('index', {
            title: 'KIZORA Anime',
            heroAnime: [],
            trendingData: [],
            recentData: [],
            newEpisodes: [],
            genres: [],
            user: null,
            loading: false,
            currentSlide: 0
        });
    }
});

// Search route
app.get('/search', async (req, res) => {
    const query = req.query.q || '';
    const genre = req.query.genre || '';
    const type = req.query.type || '';
    
    try {
        let url = `${API_BASE}/search?q=${encodeURIComponent(query)}`;
        if (genre) url += `&genre=${encodeURIComponent(genre)}`;
        if (type) url += `&type=${encodeURIComponent(type)}`;
        
        const data = await fetch(url).then(r => r.json());
        res.render('search', {
            title: query ? `Search: ${query}` : 'Search',
            results: Array.isArray(data) ? data : [],
            query,
            genre,
            type,
            user: null
        });
    } catch (error) {
        res.render('search', { 
            title: 'Search', 
            results: [], 
            query, 
            genre, 
            type,
            user: null 
        });
    }
});

// Anime detail route
app.get('/anime/:id', async (req, res) => {
    const animeId = req.params.id;
    try {
        const [info, episodes] = await Promise.allSettled([
            fetch(`${API_BASE}/info/${animeId}`).then(r => r.json()),
            fetch(`${API_BASE}/episodes/${animeId}`).then(r => r.json())
        ]);

        res.render('anime', {
            title: info.status === 'fulfilled' && info.value ? (info.value.title || 'Anime Details') : 'Anime Details',
            anime: info.status === 'fulfilled' ? info.value : null,
            episodes: episodes.status === 'fulfilled' && Array.isArray(episodes.value) ? episodes.value : [],
            user: null
        });
    } catch (error) {
        console.error('Error fetching anime:', error);
        res.render('anime', { title: 'Anime Details', anime: null, episodes: [], user: null });
    }
});

// Watch route
app.get('/watch/:animeId/:episodeId', async (req, res) => {
    const { animeId, episodeId } = req.params;
    try {
        const [info, episodes, stream] = await Promise.allSettled([
            fetch(`${API_BASE}/info/${animeId}`).then(r => r.json()),
            fetch(`${API_BASE}/episodes/${animeId}`).then(r => r.json()),
            fetch(`${API_BASE}/stream/${animeId}/${episodeId}`).then(r => r.json())
        ]);

        res.render('watch', {
            title: info.status === 'fulfilled' && info.value ? `Watch ${info.value.title || 'Episode'}` : 'Watch Episode',
            anime: info.status === 'fulfilled' ? info.value : null,
            episodes: episodes.status === 'fulfilled' && Array.isArray(episodes.value) ? episodes.value : [],
            currentEpisode: parseInt(episodeId) || 1,
            streamUrl: stream.status === 'fulfilled' && stream.value ? stream.value.url : null,
            server: stream.status === 'fulfilled' && stream.value ? stream.value.server : null,
            user: null
        });
    } catch (error) {
        console.error('Error fetching stream:', error);
        res.render('watch', { 
            title: 'Watch Episode', 
            anime: null, 
            episodes: [], 
            currentEpisode: parseInt(episodeId) || 1,
            streamUrl: null,
            server: null,
            user: null 
        });
    }
});

// Schedule route
app.get('/schedule', async (req, res) => {
    try {
        const schedule = await fetch(`${API_BASE}/schedule`).then(r => r.json());
        res.render('schedule', {
            title: 'Schedule',
            schedule: Array.isArray(schedule) ? schedule : [],
            user: null
        });
    } catch (error) {
        res.render('schedule', { title: 'Schedule', schedule: [], user: null });
    }
});

// Watchlist route
app.get('/watchlist', (req, res) => {
    res.render('watchlist', {
        title: 'Watchlist',
        watchlist: [], // In production, fetch from user's watchlist
        user: null
    });
});

app.listen(PORT, () => {
    console.log(`EJS Frontend running on http://localhost:${PORT}`);
});

module.exports = app;