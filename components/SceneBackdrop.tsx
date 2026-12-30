import React, { useState, useEffect } from 'react';
import { BackgroundTheme, getBackgroundFrameStyle } from '../lib/backgrounds';

interface SceneBackdropProps {
  imageUrl: string | null;
  theme: BackgroundTheme | null;
  /** Slightly soften & darken during gameplay so the board pops cleanly */
  variant?: 'menu' | 'game';
}

const SceneBackdrop: React.FC<SceneBackdropProps> = ({ imageUrl, theme, variant = 'menu' }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const frameStyle = getBackgroundFrameStyle(theme);

  useEffect(() => {
    setFailedUrl(null);
  }, [imageUrl]);

  const showImage = Boolean(imageUrl && failedUrl !== imageUrl);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{ background: frameStyle.fallbackGradient }}
      aria-hidden="true"
    >
      {showImage && (
        <img
          key={imageUrl}
          src={imageUrl!}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(imageUrl)}
          className={`w-full h-full object-cover object-center transition-opacity duration-700 ease-out animate-fadeIn ${
            variant === 'game' ? 'scale-[1.03]' : 'scale-[1.01]'
          }`}
        />
      )}

      {/* Tonal scrim tuned to each illustration so white/black balls & text stay legible */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          backgroundColor:
            variant === 'game' ? 'rgba(6, 10, 20, 0.46)' : frameStyle.viewportScrim,
        }}
      />

      {/* Soft cinematic vignette to draw focus cleanly toward the board & menu */}
      <div
        className="absolute inset-0"
        style={{
          background:
            variant === 'game'
              ? 'radial-gradient(ellipse at center, rgba(6,10,18,0.12) 0%, rgba(4,7,14,0.68) 100%)'
              : 'radial-gradient(ellipse at center, rgba(6,10,18,0.16) 0%, rgba(4,7,14,0.62) 100%)',
        }}
      />
    </div>
  );
};

export default SceneBackdrop;
