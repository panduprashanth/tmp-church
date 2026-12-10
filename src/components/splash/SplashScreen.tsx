import React, { useEffect, useState } from 'react';
import { CHURCH_LOGO } from '../../assets/images';
import { Sparkles } from 'lucide-react';
import './SplashScreen.css';

interface SplashScreenProps {
  onFinish?: () => void;
  duration?: number; // In milliseconds, default 7000
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  duration = 7000,
}) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Begin fade-out slightly before duration completes
    const fadeTimer = setTimeout(() => {
      setIsExiting(true);
    }, Math.max(duration - 300, 1500));

    // Call onFinish when duration expires
    const finishTimer = setTimeout(() => {
      if (onFinish) {
        onFinish();
      }
    }, duration);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [duration, onFinish]);

  return (
    <div
      className={`splash-container transition-opacity duration-500 ease-out ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      id="app-splash-screen"
    >
      {/* Background Ambient Radial Glow */}
      <div className="splash-ambient-bg" />

      {/* Main Center Content */}
      <div className="relative z-10 flex flex-col items-center justify-center px-4 text-center max-w-sm mx-auto">
        {/* Church Logo Emblem with 360° Rotating Stamp Seal Ring */}
        <div className="relative mb-8">
          {/* Outer Dashed Golden Rotating Seal Ring */}
          <div className="splash-seal-ring" />
          <div className="splash-seal-ring-inner" />

          {/* Golden Badge Emblem */}
          <div className="splash-logo-wrapper flex items-center justify-center">
            <img
              src={CHURCH_LOGO}
              alt="Tejomahima Prathyakshatha Church Logo"
              className="splash-logo-img"
            />
          </div>

          {/* Floating Subtle Sparkle Accent */}
          <div className="absolute -top-1 -right-1 p-1 rounded-full bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/50 animate-bounce">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* TMP CHURCH Title */}
        <h1 className="splash-title text-3xl sm:text-4xl font-black tracking-tight text-amber-200 mb-1 drop-shadow-md">
          TMP CHURCH
        </h1>

        {/* Telugu Subtitle */}
        <p className="splash-subtitle text-xs sm:text-sm font-semibold tracking-widest text-amber-400 uppercase mb-2">
          తేజోమహిమ ప్రత్యక్షత
        </p>

        {/* Tagline */}
        <div className="splash-tagline flex items-center justify-center gap-2 text-[11px] sm:text-xs text-slate-400 font-medium tracking-wider mb-8">
          <span>Faith</span>
          <span className="text-amber-500 font-bold">•</span>
          <span>Hope</span>
          <span className="text-amber-500 font-bold">•</span>
          <span>Community</span>
        </div>

        {/* Sleek Golden Loading Indicator Bar */}
        <div className="splash-progress-track">
          <div
            className="splash-progress-bar"
            style={{ animationDuration: `${duration / 1000}s` }}
          />
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-6 text-center z-10">
        <p className="text-[10px] text-slate-500 tracking-widest font-mono uppercase">
          Welcome to Church
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
