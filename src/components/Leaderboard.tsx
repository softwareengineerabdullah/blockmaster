// ============================================
// BlockMaster - Leaderboard (Personal Scores)
// ============================================

import { useState } from 'react';
import { useGame } from '../store/GameContext';
import { sounds } from '../game/sounds';
import './Leaderboard.css';

// ─── Score History Storage ───
const SCORES_KEY = 'blockmaster_score_history';

interface ScoreEntry {
  score: number;
  date: string;
  lines: number;
}

function loadScores(): ScoreEntry[] {
  try {
    const saved = localStorage.getItem(SCORES_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return [];
}

type Tab = 'week' | 'all';

export default function Leaderboard() {
  const { state, goToMenu } = useGame();
  const { player } = state;
  const [tab, setTab] = useState<Tab>('all');
  const allScores = loadScores();

  // Filter for this week
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekScores = allScores.filter(s => new Date(s.date) >= weekAgo);

  const scores = tab === 'week' ? weekScores : allScores;
  const sorted = [...scores].sort((a, b) => b.score - a.score).slice(0, 20);

  const medalEmoji = (rank: number) => {
    if (rank === 0) return '🥇';
    if (rank === 1) return '🥈';
    if (rank === 2) return '🥉';
    return `${rank + 1}`;
  };

  return (
    <div className="leaderboard-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => { sounds.click(); goToMenu(); }}>←</button>
        <h2 className="page-title">🏆 Skorlarım</h2>
      </div>

      {/* Best Score Card */}
      <div className="lb-best-card">
        <div className="lb-best-label">En İyi Skor</div>
        <div className="lb-best-value">{player.bestScore.toLocaleString()}</div>
        <div className="lb-best-stats">
          {player.totalGames} oyun · {player.totalLinesCleared} satır
        </div>
      </div>

      {/* Tabs */}
      <div className="lb-tabs">
        <button className={`lb-tab ${tab === 'all' ? 'active' : ''}`} onClick={() => { sounds.click(); setTab('all'); }}>
          Tüm Zamanlar
        </button>
        <button className={`lb-tab ${tab === 'week' ? 'active' : ''}`} onClick={() => { sounds.click(); setTab('week'); }}>
          Bu Hafta
        </button>
      </div>

      {/* Score List */}
      <div className="lb-list">
        {sorted.length === 0 ? (
          <div className="lb-empty">Henüz skor yok. Oyna ve buraya geri dön!</div>
        ) : (
          sorted.map((entry, i) => (
            <div key={i} className={`lb-item ${i < 3 ? 'top3' : ''}`}>
              <div className="lb-rank">{medalEmoji(i)}</div>
              <div className="lb-score-info">
                <div className="lb-score-val">{entry.score.toLocaleString()}</div>
                <div className="lb-score-meta">{entry.lines} satır · {new Date(entry.date).toLocaleDateString('tr-TR')}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Save Score (call from GameContext on game over) ───
export function saveGameScore(score: number, lines: number): void {
  const scores = loadScores();
  scores.push({
    score,
    date: new Date().toISOString(),
    lines,
  });
  // Keep last 50
  if (scores.length > 50) scores.shift();
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
  } catch { /* ignore */ }
}
