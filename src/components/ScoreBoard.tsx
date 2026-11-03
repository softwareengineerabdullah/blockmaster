// ============================================
// BlockMaster - ScoreBoard Component
// ============================================

import { useEffect, useRef, useState } from 'react';
import { useGame } from '../store/GameContext';
import './ScoreBoard.css';

export default function ScoreBoard() {
  const { state } = useGame();
  const { score, bestScore, combo } = state;
  const [displayScore, setDisplayScore] = useState(score);
  const [scoreChange, setScoreChange] = useState<number | null>(null);
  const prevScore = useRef(score);
  const changeKey = useRef(0);

  // Animate score counter
  useEffect(() => {
    if (score === prevScore.current) return;

    const diff = score - prevScore.current;
    if (diff > 0) {
      changeKey.current += 1;
      setScoreChange(diff);
      setTimeout(() => setScoreChange(null), 800);
    }

    const steps = 15;
    const increment = diff / steps;
    let current = prevScore.current;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current += increment;
      if (step >= steps) {
        current = score;
        clearInterval(timer);
      }
      setDisplayScore(Math.round(current));
    }, 20);

    prevScore.current = score;
    return () => clearInterval(timer);
  }, [score]);

  return (
    <div className="scoreboard">
      <div className="score-card" style={{ position: 'relative' }}>
        <span className="score-card-label">Skor</span>
        <span className="score-card-value current">
          {displayScore.toLocaleString()}
        </span>
        {scoreChange !== null && (
          <span className="score-change" key={changeKey.current}>
            +{scoreChange}
          </span>
        )}
      </div>

      <div className="score-card combo-card">
        <span className="score-card-label">Kombo</span>
        <span className={`combo-value ${combo > 0 ? 'active' : ''}`}>
          {combo > 0 ? `×${combo}` : '—'}
        </span>
      </div>

      <div className="score-card">
        <span className="score-card-label">En İyi</span>
        <span className="score-card-value best">
          {bestScore.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
