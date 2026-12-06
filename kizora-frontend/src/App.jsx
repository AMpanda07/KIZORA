import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './providers/ThemeProvider';
import { SettingsProvider } from './providers/SettingsProvider';
import { AuthProvider } from './providers/AuthProvider';
import { HomeNew } from './pages/HomeNew';
import { Search } from './pages/Search';
import { Schedule } from './pages/Schedule';
import { Watchlist } from './pages/Watchlist';
import { AnimeDetails } from './pages/AnimeDetails';
import { Watch } from './pages/Watch';
import { Profile } from './pages/Profile';
import { BottomNav } from './components/Navigation/BottomNav';
import { Toaster } from './components/common/Toaster';

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <SettingsProvider>
          <AuthProvider>
            <div className="min-h-screen bg-purple-900 text-white">
              <Routes>
                <Route path="/" element={<HomeNew />} />
                <Route path="search" element={<Search />} />
                <Route path="schedule" element={<Schedule />} />
                <Route path="watchlist" element={<Watchlist />} />
                <Route path="anime/:id" element={<AnimeDetails />} />
                <Route path="watch/:animeId/:episodeId" element={<Watch />} />
                <Route path="profile" element={<Profile />} />
                <Route path="*" element={<div className="min-h-screen flex items-center justify-center">Page not found</div>} />
              </Routes>
              <BottomNav />
              <Toaster />
            </div>
          </AuthProvider>
        </SettingsProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;