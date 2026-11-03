// ============================================
// BlockMaster - Splash Screen with Logo Animation
// ============================================

import { useState, useEffect } from 'react';
import './SplashScreen.css';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [phase, setPhase] = useState<'logo' | 'text' | 'fadeout'>('logo');

  useEffect(() => {
    // Phase 1: Logo appears (0-800ms)
    const t1 = setTimeout(() => setPhase('text'), 800);
    // Phase 2: Text appears (800-2000ms)
    const t2 = setTimeout(() => setPhase('fadeout'), 2000);
    // Phase 3: Fade out and done (2000-2500ms)
    const t3 = setTimeout(() => onComplete(), 2500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div className={`splash-screen ${phase === 'fadeout' ? 'splash-fadeout' : ''}`}>
      {/* Ambient glow */}
      <div className="splash-glow" />

      {/* Logo */}
      <div className={`splash-logo ${phase !== 'logo' ? 'splash-logo-up' : ''}`}>
        <img src="/logo.png" alt="BlockMaster" className="splash-logo-img" />
      </div>

      {/* Title text */}
      <div className={`splash-title ${phase === 'text' || phase === 'fadeout' ? 'splash-title-visible' : ''}`}>
        <h1>
          Block<span>Master</span>
        </h1>
        <div className="splash-subtitle">Puzzle Game</div>
      </div>

      {/* Studio footer */}
      <div className={`splash-studio ${phase === 'text' || phase === 'fadeout' ? 'splash-studio-visible' : ''}`}>
        TOLAK STUDIO
      </div>
    </div>
  );
}
