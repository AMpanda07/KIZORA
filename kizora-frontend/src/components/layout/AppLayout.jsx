import React from 'react';
import { Outlet } from 'react-router-dom';
import { KizoraNavbar } from './KizoraNavbar';
import { BottomNav } from '../navigation/BottomNav';
import { AmbientBackground } from '../common/AmbientBackground';

export const AppLayout = () => {
  return (
    <div className="min-h-screen overflow-x-hidden text-[var(--color-global-text)]">
      <AmbientBackground />
      <KizoraNavbar />
      <main className="pt-16 lg:pt-20 pb-24 lg:pb-12 min-h-screen">
        <div className="container-wide mx-auto px-4 md:px-6 py-4 md:py-8">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  );
};
