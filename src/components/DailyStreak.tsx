// ============================================
// BlockMaster - Daily Streak Popup
// 7-day calendar with ad-for-2x reward
// ============================================

import { useState } from 'react';
import { useGame } from '../store/GameContext';
import { AdMobService } from '../services/AdMobService';
import { loadStreak, canClaimToday, claimDailyReward, STREAK_REWARDS } from '../services/DailyStreakService';
import { sounds } from '../game/sounds';
import './DailyStreak.css';

interface DailyStreakProps {
  onClose: () => void;
}

export default function DailyStreak({ onClose }: DailyStreakProps) {
  const { addCoins } = useGame();
  const streak = loadStreak();
  const [claimed, setClaimed] = useState(!canClaimToday());
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [showReward, setShowReward] = useState(false);

  const currentDay = claimed ? streak.currentDay : (
    streak.lastClaimDate === new Date(Date.now() - 86400000).toISOString().slice(0, 10) && streak.currentDay < 7
      ? streak.currentDay + 1
      : 1
  );

  const handleClaim = (multiplier: number) => {
    if (claimed) return;
    const { coins } = claimDailyReward(multiplier);
    addCoins(coins);
    setEarnedCoins(coins);
    setClaimed(true);
    setShowReward(true);
    sounds.reward();
  };

  const handleAdClaim = async () => {
    if (claimed) return;
    sounds.click();
    const adService = AdMobService.getInstance();
    const ok = await adService.showRewardedAd();
    if (ok) {
      handleClaim(2); // 2x reward
    }
  };

  return (
    <div className="streak-overlay" onClick={onClose}>
      <div className="streak-popup" onClick={e => e.stopPropagation()}>
        <div className="streak-header">
          <h2>🔥 Günlük Ödül</h2>
          <div className="streak-day-label">
            {streak.currentDay > 0 ? `${streak.currentDay}. gün serisi!` : 'Seriye başla!'}
          </div>
        </div>

        {/* 7-day calendar */}
        <div className="streak-calendar">
          {STREAK_REWARDS.map((reward, i) => {
            const dayNum = i + 1;
            const isPast = dayNum < currentDay;
            const isCurrent = dayNum === currentDay;
            const isFuture = dayNum > currentDay;

            return (
              <div
                key={dayNum}
                className={`streak-day ${isPast ? 'past' : ''} ${isCurrent ? 'current' : ''} ${isFuture ? 'future' : ''} ${isCurrent && claimed ? 'claimed' : ''}`}
              >
                <div className="streak-day-num">Gün {dayNum}</div>
                <div className="streak-day-reward">
                  {isPast ? '✅' : dayNum === 7 ? '👑' : '🪙'}
                </div>
                <div className="streak-day-coins">{reward.coins}</div>
              </div>
            );
          })}
        </div>

        {/* Claim buttons */}
        {!claimed ? (
          <div className="streak-buttons">
            <button className="streak-btn-ad" onClick={handleAdClaim}>
              🎬 Reklam İzle → 2x Ödül ({STREAK_REWARDS[currentDay - 1]?.coins * 2} 🪙)
            </button>
            <button className="streak-btn-free" onClick={() => { sounds.click(); handleClaim(1); }}>
              Topla ({STREAK_REWARDS[currentDay - 1]?.coins} 🪙)
            </button>
          </div>
        ) : showReward ? (
          <div className="streak-reward-show">
            <div className="streak-reward-text">+{earnedCoins} 🪙 kazandın!</div>
            <button className="streak-btn-close" onClick={() => { sounds.click(); onClose(); }}>
              Tamam
            </button>
          </div>
        ) : (
          <div className="streak-already">
            <div>Bugünkü ödülü zaten aldın! ✅</div>
            <button className="streak-btn-close" onClick={() => { sounds.click(); onClose(); }}>
              Kapat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
