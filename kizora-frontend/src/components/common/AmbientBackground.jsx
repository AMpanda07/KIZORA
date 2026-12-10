import React from 'react';

/**
 * Fixed, GPU-cheap ambient scene rendered behind the whole app.
 * Arc / Spline inspired: drifting aurora blobs + faint grid + film grain.
 * Pure CSS animation, disabled automatically under prefers-reduced-motion.
 */
export function AmbientBackground() {
  return (
    <div className="ambient-scene" aria-hidden="true">
      <div className="ambient-blob ambient-blob-a" />
      <div className="ambient-blob ambient-blob-b" />
      <div className="ambient-blob ambient-blob-c" />
      <div className="ambient-grid" />
      <div className="ambient-noise" />
    </div>
  );
}
