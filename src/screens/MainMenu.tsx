// ============================================
// BlockMaster - Main Menu Screen (Redesigned)
// ============================================

import { useEffect, useState, useRef } from 'react';
import { useGame } from '../store/GameContext';
import { BLOCK_COLORS } from '../game/types';
import { AdMobService } from '../services/AdMobService';
import './MainMenu.css';

// Show banner on menu
function useBannerAd() {
  useEffect(() => {
    const ad = AdMobService.getInstance();
    ad.showBanner();
    return () => { ad.hideBanner(); };
  }, []);
}

function GridPreview() {
  const [cells, setCells] = useState<string[]>(Array(25).fill(''));
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    const animate = () => {
      setCells(prev => {
        const next = [...prev];
        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * 25);
          if (next[idx]) {
            next[idx] = '';
          } else {
            next[idx] = BLOCK_COLORS[Math.floor(Math.random() * BLOCK_COLORS.length)].color;
          }
        }
        return next;
      });
    };
    intervalRef.current = setInterval(animate, 600);
    return () => clearInterval(intervalRef.current);
  }, []);

  return (
    <div className="menu-grid-preview">
      {cells.map((color, i) => (
        <div
          key={i}
          className={`preview-cell ${color ? 'filled' : 'empty'}`}
          style={color ? { background: color, boxShadow: `0 0 8px ${color}50` } : undefined}
        />
      ))}
    </div>
  );
}

export default function MainMenu() {
  const { state, startGame, navigate, dispatch } = useGame();
  const { player, showStreakReward, streakReward } = state;
  useBannerAd();

  const hasMissionReward = player.dailyMissions?.some(m => m.completed && !m.claimed);

  return (
    <div className="main-menu">
      {/* Streak Reward Toast */}
      {showStreakReward && (
        <div className="streak-toast animate-fade-in-up" onClick={() => dispatch({ type: 'DISMISS_STREAK' })}>
          <span>🔥 {player.streak} gün streak! +{streakReward} 🪙</span>
        </div>
      )}

      <div className="menu-title">
        <h1>Block<br />Master</h1>
        <div className="subtitle">Puzzle Game</div>
      </div>

      <GridPreview />

      {/* Player Info Bar */}
      <div className="menu-info-bar">
        {player.bestScore > 0 && (
          <div className="menu-info-item">
            <span className="info-label">En İyi</span>
            <span className="info-value best">{player.bestScore.toLocaleString()}</span>
          </div>
        )}
        <div className="menu-info-item">
          <span className="info-label">Coin</span>
          <span className="info-value coins">🪙 {player.coins}</span>
        </div>
        <div className="menu-info-item">
          <span className="info-label">Streak</span>
          <span className="info-value streak">🔥 {player.streak}</span>
        </div>
      </div>

      {/* Main Play Button */}
      <button className="btn btn-primary menu-play-btn" onClick={startGame}>
        🎮 Oyna
      </button>

      {/* Feature Grid — Labeled Buttons */}
      <div className="menu-feature-grid">
        <button className="feature-btn" onClick={() => navigate('puzzle')}>
          <span className="feature-icon">📅</span>
          <span className="feature-label">Bulmaca</span>
        </button>
        <button className="feature-btn" onClick={() => navigate('missions')}>
          <span className="feature-icon">📋</span>
          <span className="feature-label">Görevler</span>
          {hasMissionReward && <span className="feature-badge">!</span>}
        </button>
        <button className="feature-btn" onClick={() => navigate('invite')}>
          <span className="feature-icon">🎁</span>
          <span className="feature-label">Davet</span>
        </button>
        <button className="feature-btn" onClick={() => navigate('achievements')}>
          <span className="feature-icon">🏅</span>
          <span className="feature-label">Başarım</span>
        </button>
        <button className="feature-btn" onClick={() => navigate('leaderboard')}>
          <span className="feature-icon">🏆</span>
          <span className="feature-label">Skor</span>
        </button>
        <button className="feature-btn" onClick={() => navigate('settings')}>
          <span className="feature-icon">⚙️</span>
          <span className="feature-label">Ayarlar</span>
        </button>
      </div>

      <div className="menu-footer">TOLAK STUDIO</div>
    </div>
  );
}
