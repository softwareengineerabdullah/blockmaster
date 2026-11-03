// ============================================
// BlockMaster - Achievements Screen
// ============================================

import { useState } from 'react';
import { useGame } from '../store/GameContext';
import { ACHIEVEMENTS, loadAchievements, saveAchievements, getProgress } from '../services/AchievementService';
import { sounds } from '../game/sounds';
import './Achievements.css';

export default function Achievements() {
  const { state, goToMenu, addCoins } = useGame();
  const { player } = state;
  const [achData, setAchData] = useState(() => loadAchievements());

  const stats = {
    totalGames: player.totalGames,
    bestScore: player.bestScore,
    totalLinesCleared: player.totalLinesCleared,
    bestCombo: player.bestCombo,
    streak: player.streak,
    coins: player.coins,
  };

  const handleClaim = (achId: string, reward: number) => {
    sounds.reward();
    addCoins(reward);
    const updated = {
      ...achData,
      claimed: { ...achData.claimed, [achId]: true },
    };
    setAchData(updated);
    saveAchievements(updated);
  };

  const unclaimedCount = ACHIEVEMENTS.filter(
    a => achData.unlocked[a.id] && !achData.claimed[a.id]
  ).length;

  return (
    <div className="achievements-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => { sounds.click(); goToMenu(); }}>←</button>
        <h2 className="page-title">
          🏅 Başarımlar
          {unclaimedCount > 0 && <span className="ach-badge">{unclaimedCount}</span>}
        </h2>
      </div>

      <div className="ach-summary">
        {ACHIEVEMENTS.filter(a => achData.unlocked[a.id]).length}/{ACHIEVEMENTS.length} tamamlandı
      </div>

      <div className="ach-list">
        {ACHIEVEMENTS.map(ach => {
          const isUnlocked = achData.unlocked[ach.id];
          const isClaimed = achData.claimed[ach.id];
          const current = getProgress(ach.id, stats);
          const pct = Math.min(100, (current / ach.target) * 100);

          return (
            <div key={ach.id} className={`ach-item ${isUnlocked ? 'unlocked' : ''} ${isClaimed ? 'claimed' : ''}`}>
              <div className="ach-icon">{isUnlocked ? ach.emoji : '🔒'}</div>
              <div className="ach-info">
                <div className="ach-name">{ach.name}</div>
                <div className="ach-desc">{ach.description}</div>
                {!isUnlocked && (
                  <div className="ach-progress-bar">
                    <div className="ach-progress-fill" style={{ width: `${pct}%` }} />
                    <span className="ach-progress-text">{current}/{ach.target}</span>
                  </div>
                )}
              </div>
              <div className="ach-right">
                {isClaimed ? (
                  <span className="ach-done">✅</span>
                ) : isUnlocked ? (
                  <button className="ach-claim-btn" onClick={() => handleClaim(ach.id, ach.reward)}>
                    +{ach.reward} 🪙
                  </button>
                ) : (
                  <span className="ach-reward-preview">+{ach.reward} 🪙</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
