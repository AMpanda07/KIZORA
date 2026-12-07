import React from 'react';

export function Skeleton({ className = '', style, ...props }) {
  return (
    <div
      className={`animate-pulse bg-[var(--color-global-border-color)]/50 rounded-lg ${className}`}
      style={style}
      {...props}
      aria-hidden="true"
    />
  );
}

export function AnimeCardSkeleton() {
  return (
    <div className="group relative flex flex-col bg-[var(--color-global-card)]/30 rounded-xl overflow-hidden border border-[var(--color-global-border-color)]/50">
      <Skeleton className="aspect-[2/3] w-full" />
      <div className="p-3 space-y-2">
        <Skeleton className="h-4 w-3/4 rounded" />
        <Skeleton className="h-3 w-1/2 rounded" />
        <Skeleton className="h-3 w-1/3 rounded" />
      </div>
    </div>
  );
}

export function EpisodeListSkeleton({ count = 6 }) {
  return (
    <div className="space-y-2" role="list" aria-label="Episodes loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 bg-[var(--color-global-card)]/30 rounded-lg border border-[var(--color-global-border-color)]/50" role="listitem">
          <Skeleton className="w-8 h-8 rounded flex-shrink-0" />
          <div className="flex-1 space-y-1 min-w-0">
            <Skeleton className="h-4 w-1/2 rounded" />
            <Skeleton className="h-3 w-1/4 rounded" />
          </div>
          <Skeleton className="w-16 h-8 rounded flex-shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative h-80 sm:h-96 rounded-2xl overflow-hidden bg-[var(--color-global-card)]/30">
      <Skeleton className="absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-global-tertiary-bg)] via-[var(--color-global-card)]/60 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 space-y-4">
        <Skeleton className="h-8 w-48 rounded" />
        <Skeleton className="h-4 w-64 rounded" />
        <Skeleton className="h-8 w-32 rounded" />
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 6, className = '' }) {
  return (
    <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <AnimeCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TextSkeleton({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-4 w-full rounded" style={{ width: i === lines - 1 ? '60%' : '100%' }} />
      ))}
    </div>
  );
}

export function VideoPlayerSkeleton() {
  return (
    <div className="aspect-video bg-[var(--color-global-tertiary-bg)] rounded-xl overflow-hidden relative">
      <div className="absolute inset-0 flex items-center justify-center">
        <Spinner size="xl" />
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[var(--color-global-tertiary-bg)] to-transparent" />
    </div>
  );
}