// ============================================
// BlockMaster - Fever Mode Banner
// ============================================

import { useEffect } from 'react';
import { useGame } from '../store/GameContext';
import './FeverBanner.css';

export default function FeverBanner() {
  const { state, dispatch } = useGame();

  useEffect(() => {
    if (state.showFeverBanner) {
      const timer = setTimeout(() => {
        dispatch({ type: 'DISMISS_FEVER_BANNER' });
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [state.showFeverBanner, dispatch]);

  if (!state.showFeverBanner) return null;

  return (
    <div className="fever-overlay">
      <div className="fever-banner">
        <h2>🔥 FEVER! 🔥</h2>
        <div className="fever-sub">Skor ×{state.feverMultiplier}</div>
      </div>
    </div>
  );
}

export function FeverIndicator() {
  const { state } = useGame();

  return (
    <div className="fever-indicator" style={{ opacity: state.feverMode ? 1 : 0, pointerEvents: 'none' }}>
      🔥 FEVER ×{state.feverMultiplier}
    </div>
  );
}
