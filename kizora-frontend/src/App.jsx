import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, SettingsProvider, AuthProvider, WatchlistProvider } from './providers';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ProtectedRoute from './components/common/ProtectedRoute';

import HomeNew from './pages/HomeNew';
import AnimeDiscovery from './pages/AnimeDiscovery';
import MovieDiscovery from './pages/MovieDiscovery';
import AnimeDetails from './pages/AnimeDetails';
import MovieDetails from './pages/MovieDetails';
import ReviewsPage from './pages/ReviewsPage';
import Schedule from './pages/Schedule';
import Search from './pages/Search';
import Watchlist from './pages/Watchlist';
import Profile from './pages/Profile';
import ProfileCreation from './pages/ProfileCreation';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import NotFound from './pages/NotFound';

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <ThemeProvider>
          <SettingsProvider>
            <WatchlistProvider>
              <div className="kz-app">
                <Navbar />
                <Routes>
                  <Route path="/" element={<HomeNew />} />
                  <Route path="/anime" element={<AnimeDiscovery />} />
                  <Route path="/movies" element={<MovieDiscovery />} />
                  <Route path="/anime/:id" element={<AnimeDetails />} />
                  <Route path="/movie/:id" element={<MovieDetails />} />
                  <Route path="/reviews" element={<ReviewsPage />} />
                  <Route path="/reviews/:id" element={<ReviewsPage />} />
                  <Route path="/schedule" element={<Schedule />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/watchlist"
                    element={
                      <ProtectedRoute>
                        <Watchlist />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile/create"
                    element={
                      <ProtectedRoute>
                        <ProfileCreation />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/profile/:username" element={<Profile />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                <Footer />
                <MobileBottomNav />
              </div>
            </WatchlistProvider>
          </SettingsProvider>
        </ThemeProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;
