// ============================================
// BlockMaster - Game Over Screen (Redesigned)
// ============================================

import { useEffect } from 'react';
import { useGame } from '../store/GameContext';
import { AdMobService } from '../services/AdMobService';
import { shareScore } from '../services/ReferralService';
import { sounds } from '../game/sounds';
import './GameOverScreen.css';

export default function GameOverScreen() {
  const { state, startGame, goToMenu, addCoins } = useGame();
  const { score, bestScore, totalLinesCleared, combo } = state;

  const isNewBest = score >= bestScore && score > 0;

  // Show interstitial on game over
  useEffect(() => {
    const adService = AdMobService.getInstance();
    adService.reportGameEnd();
  }, []);

  const handleWatchAdForCoins = async () => {
    sounds.click();
    const adService = AdMobService.getInstance();
    const ok = await adService.showRewardedAd();
    if (ok) {
      const bonusCoins = Math.max(20, Math.floor(score / 20));
      addCoins(bonusCoins);
      sounds.reward();
    }
  };

  const coinsEarned = Math.floor(score / 100);

  return (
    <div className="game-over">
      {/* Title */}
      <div className="go-title-area">
        <h2 className="go-title">{isNewBest ? '🏆 Yeni Rekor!' : 'Oyun Bitti'}</h2>
      </div>

      {/* Score Card */}
      <div className="go-score-card">
        <div className="go-score-label">SKOR</div>
        <div className="go-score-value">{score.toLocaleString()}</div>
        {coinsEarned > 0 && (
          <div className="go-coins-earned">+{coinsEarned} 🪙 kazandın</div>
        )}
      </div>

      {/* Stats Row */}
      <div className="go-stats">
        <div className="go-stat">
          <div className="go-stat-val">{totalLinesCleared}</div>
          <div className="go-stat-label">Satır</div>
        </div>
        <div className="go-stat-divider" />
        <div className="go-stat">
          <div className="go-stat-val">{bestScore.toLocaleString()}</div>
          <div className="go-stat-label">En İyi</div>
        </div>
        <div className="go-stat-divider" />
        <div className="go-stat">
          <div className="go-stat-val">×{combo}</div>
          <div className="go-stat-label">Kombo</div>
        </div>
      </div>

      {/* Buttons */}
      <div className="go-buttons">
        {/* Ad reward — most prominent */}
        <button className="go-btn go-btn-ad" onClick={handleWatchAdForCoins}>
          <span className="go-btn-icon">🎬</span>
          <span className="go-btn-text">
            <span className="go-btn-main">Reklam İzle</span>
            <span className="go-btn-sub">+{Math.max(20, Math.floor(score / 20))} coin kazan</span>
          </span>
        </button>

        {/* Play Again */}
        <button className="go-btn go-btn-play" onClick={() => { sounds.click(); startGame(); }}>
          Tekrar Oyna
        </button>

        {/* Bottom row: Share + Menu */}
        <div className="go-bottom-row">
          <button className="go-btn-small" onClick={() => { sounds.click(); shareScore(score, bestScore); }}>
            📤 Paylaş
          </button>
          <button className="go-btn-small" onClick={() => { sounds.click(); goToMenu(); }}>
            🏠 Menü
          </button>
        </div>
      </div>
    </div>
  );
}
