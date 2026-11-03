// ============================================
// BlockMaster - Dynamic Action Words
// Flash motivational words on combos, clears, etc.
// Uses createPortal to render above everything
// ============================================

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../store/GameContext';
import './ActionWords.css';

interface ActionWord {
  id: number;
  text: string;
  color: string;
  size: 'normal' | 'big' | 'mega';
}

// Action word definitions
function getActionWord(
  linesCleared: number,
  combo: number,
  isFullClear: boolean,
): { text: string; color: string; size: 'normal' | 'big' | 'mega' } | null {
  // Priority order: full clear > combo > lines

  if (isFullClear) {
    return { text: 'FULL CLEAR!! 🌟', color: '#FFD700', size: 'mega' };
  }

  // Combo words (take priority over line count)
  if (combo >= 5) {
    return { text: 'EFSANE! 👑', color: '#FFD700', size: 'mega' };
  }
  if (combo === 4) {
    return { text: 'İNANILMAZ! 💎', color: '#a78bfa', size: 'big' };
  }
  if (combo === 3) {
    return { text: 'SÜPERR! ⚡', color: '#00d4ff', size: 'big' };
  }
  if (combo === 2) {
    return { text: 'KOMBO x2! 🔥', color: '#f97316', size: 'normal' };
  }

  // Line clear words
  if (linesCleared >= 4) {
    return { text: 'MEGA CLEAR! ⚡', color: '#a78bfa', size: 'big' };
  }
  if (linesCleared === 3) {
    return { text: 'TRIPLE! 🔥', color: '#f97316', size: 'normal' };
  }
  if (linesCleared === 2) {
    return { text: 'DOUBLE! 💥', color: '#00d4ff', size: 'normal' };
  }
  if (linesCleared === 1) {
    return { text: 'TEMİZ! ✨', color: '#4ade80', size: 'normal' };
  }

  return null;
}

let wordIdCounter = 0;

export default function ActionWords() {
  const { state } = useGame();
  const [words, setWords] = useState<ActionWord[]>([]);
  const prevActionRef = useRef(state.lastActionId);

  const removeWord = useCallback((id: number) => {
    setWords(prev => prev.filter(w => w.id !== id));
  }, []);

  useEffect(() => {
    // Only react to new actions
    if (state.lastActionId === prevActionRef.current) return;
    prevActionRef.current = state.lastActionId;

    const { lastLinesCleared, combo, lastFullClear } = state;
    const result = getActionWord(lastLinesCleared, combo, lastFullClear);

    if (result) {
      const id = ++wordIdCounter;
      setWords(prev => [...prev, { id, ...result }]);
      setTimeout(() => removeWord(id), 1400);
    }
  }, [state.lastActionId, state.lastLinesCleared, state.combo, state.lastFullClear, removeWord]);

  if (words.length === 0) return null;

  // Use portal to render directly to body — bypasses any overflow:hidden
  return createPortal(
    <div className="action-words-container">
      {words.map(w => (
        <div
          key={w.id}
          className={`action-word action-word-${w.size}`}
          style={{ '--aw-color': w.color } as React.CSSProperties}
        >
          {w.text}
        </div>
      ))}
    </div>,
    document.body
  );
}
