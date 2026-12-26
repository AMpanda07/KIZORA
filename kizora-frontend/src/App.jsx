import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './providers/ThemeProvider';
import { SettingsProvider } from './providers/SettingsProvider';
import { AuthProvider } from './providers/AuthProvider';
import HomeNew from './pages/HomeNew';
import Watch from './pages/Watch';
import AnimeDetails from './pages/AnimeDetails';
import Search from './pages/Search';
import Schedule from './pages/Schedule';
import Watchlist from './pages/Watchlist';
import Profile from './pages/Profile';
import Home from './pages/Home';

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <ThemeProvider>
          <SettingsProvider>
            <Routes>
              <Route path="/" element={<HomeNew />} />
              <Route path="watch/:animeId" element={<Watch />} />
              <Route path="anime-details/:animeId" element={<AnimeDetails />} />
              <Route path="search" element={<Search />} />
              <Route path="schedule" element={<Schedule />} />
              <Route path="watchlist" element={<Watchlist />} />
              <Route path="profile" element={<Profile />} />
              <Route path="home" element={<Home />} />
              <Route path="*" element={<HomeNew />} />
            </Routes>
          </SettingsProvider>
        </ThemeProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;