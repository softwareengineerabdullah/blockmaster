// ============================================
// BlockMaster - Full Screen Daily Missions Page
// ============================================

import { useGame } from '../store/GameContext';
import { sounds } from '../game/sounds';
import './DailyMissions.css';

export default function DailyMissions() {
  const { state, claimMission, goToMenu } = useGame();
  const { player } = state;

  const missions = player.dailyMissions || [];
  const completedCount = missions.filter(m => m.completed).length;

  return (
    <div className="missions-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => { sounds.click(); goToMenu(); }}>
          ←
        </button>
        <h2 className="page-title">📋 Günlük Görevler</h2>
      </div>

      {/* Summary */}
      <div className="missions-summary">
        <span className="summary-text">Tamamlanan</span>
        <span className="summary-value">{completedCount}/{missions.length}</span>
      </div>

      {/* Mission Cards */}
      {missions.map((mission, index) => {
        const progress = Math.min(mission.progress / mission.target, 1);
        const isCompleted = mission.completed;
        const isClaimed = mission.claimed;

        return (
          <div key={mission.id} className={`mission-card ${isCompleted ? 'completed' : ''}`}>
            <div className="mission-top">
              <div className="mission-left">
                <div className="mission-icon-box">
                  {isClaimed ? '✅' : isCompleted ? '🎉' : '📌'}
                </div>
                <div className="mission-text">
                  <div className="mission-name">{mission.description}</div>
                  <div className="mission-values">
                    {mission.progress} / {mission.target}
                  </div>
                </div>
              </div>

              <div className="mission-reward-badge">
                🪙 {mission.reward}
              </div>
            </div>

            <div className="mission-progress-bar">
              <div
                className="mission-progress-fill"
                style={{ width: `${progress * 100}%` }}
              />
            </div>

            {isClaimed ? (
              <div className="claimed-badge">✓ Alındı</div>
            ) : isCompleted ? (
              <button
                className="claim-btn-full"
                onClick={() => claimMission(index)}
              >
                🪙 Ödülü Al (+{mission.reward})
              </button>
            ) : null}
          </div>
        );
      })}

      {missions.length === 0 && (
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px 20px' }}>
          Görevler yükleniyor...
        </div>
      )}
    </div>
  );
}
