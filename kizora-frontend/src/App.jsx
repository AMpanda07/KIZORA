import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './providers/ThemeProvider';
import { SettingsProvider } from './providers/SettingsProvider';
import { AuthProvider } from './providers/AuthProvider';
import { WatchlistProvider } from './providers/WatchlistProvider';
import { ToasterProvider } from './components/common/Toaster';
import { AppLayout } from './components/layout/AppLayout';
import { HomeNew } from './pages/HomeNew';
import { HomeHianime } from './pages/HomeHianime';
import { Landing } from './pages/Landing';
import { Search } from './pages/Search';
import { Schedule } from './pages/Schedule';
import { Watchlist } from './pages/Watchlist';
import { AnimeDetails } from './pages/AnimeDetails';
import { Watch } from './pages/Watch';
import { Profile } from './pages/Profile';

function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <WatchlistProvider>
            <ToasterProvider>
            <Routes>
              <Route path="/" element={<AppLayout />}>
                <Route index element={<Landing />} />
                <Route path="home" element={<HomeHianime />} />
                <Route path="search" element={<Search />} />
                <Route path="schedule" element={<Schedule />} />
                <Route path="watchlist" element={<Watchlist />} />
                <Route path="profile" element={<Profile />} />
                <Route path="anime/:id" element={<AnimeDetails />} />
              </Route>
              <Route path="/watch/:animeId/:episodeId" element={<Watch />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </ToasterProvider>
          </WatchlistProvider>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

export default App;