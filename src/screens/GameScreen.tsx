// ============================================
// BlockMaster - Game Screen (Native Touch Drag)
// ============================================

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useGame } from '../store/GameContext';
import { canPlace } from '../game/GameEngine';
import { getShapeCells } from '../game/blocks';
import type { Position } from '../game/types';
import { GRID_SIZE } from '../game/types';
import Grid from '../components/Grid';
import BlockPicker from '../components/BlockPicker';
import ScoreBoard from '../components/ScoreBoard';
import FeverBanner, { FeverIndicator } from '../components/FeverBanner';
import MilestoneBanner, { GameTips } from '../components/MilestoneBanner';
import ActionWords from '../components/ActionWords';
import PowerUpBar from '../components/PowerUpBar';
import './GameScreen.css';

// ─── Interactive Onboarding Overlay ───
function OnboardingOverlay() {
  const { state, dispatch } = useGame();
  const { tutorialStep, isFirstTime } = state;

  if (!isFirstTime || tutorialStep <= 0 || tutorialStep > 3) return null;

  const steps: Record<number, { text: string; sub: string; pointTo: 'blocks' | 'grid' | 'none' }> = {
    1: {
      text: '👆 Bir bloğa dokun ve yukarı sürükle!',
      sub: 'Grid\'e yerleştir',
      pointTo: 'blocks',
    },
    2: {
      text: '🎯 Harika! Şimdi satır veya sütunu tamamen doldur!',
      sub: 'Doldurduğunda otomatik temizlenecek',
      pointTo: 'grid',
    },
    3: {
      text: '🔥 Süper! Arka arkaya temizle → Kombo yap!',
      sub: 'Oyna ve keşfet!',
      pointTo: 'none',
    },
  };

  const step = steps[tutorialStep];
  if (!step) return null;

  return (
    <div className="onboarding-overlay" onClick={() => {
      if (tutorialStep >= 3) dispatch({ type: 'TUTORIAL_ADVANCE' });
    }}>
      <div className={`onboarding-hint onboarding-hint-${step.pointTo}`}>
        <div className="onboarding-text">{step.text}</div>
        <div className="onboarding-sub">{step.sub}</div>
        {step.pointTo === 'blocks' && (
          <div className="onboarding-arrow onboarding-arrow-down">↓</div>
        )}
        {step.pointTo === 'grid' && (
          <div className="onboarding-arrow onboarding-arrow-up">↑</div>
        )}
        {step.pointTo === 'none' && (
          <button className="onboarding-done-btn" onClick={() => dispatch({ type: 'TUTORIAL_ADVANCE' })}>Anladım! 🚀</button>
        )}
      </div>
    </div>
  );
}

interface DragState {
  blockIndex: number;
  x: number;
  y: number;
}

export default function GameScreen() {
  const { state, goToMenu, placeBlockAction, selectBlock } = useGame();
  const { totalLinesCleared, feverMode, blocks, grid, score } = state;
  const [drag, setDrag] = useState<DragState | null>(null);
  const [gridGhost, setGridGhost] = useState<Position | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  // Refs for native handlers
  const dragRef = useRef<DragState | null>(null);
  const gridGhostRef = useRef<Position | null>(null);
  const blocksRef = useRef(blocks);
  const gridDataRef = useRef(grid);

  blocksRef.current = blocks;
  gridDataRef.current = grid;

  const getCellFromPoint = useCallback((cx: number, cy: number): Position | null => {
    if (!gridRef.current) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const pad = 6;
    const w = (rect.width - pad * 2) / GRID_SIZE;
    const h = (rect.height - pad * 2) / GRID_SIZE;
    const col = Math.floor((cx - rect.left - pad) / w);
    const row = Math.floor((cy - rect.top - pad) / h);
    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return null;
    return { row, col };
  }, []);

  const getCenteredPos = useCallback((raw: Position, bIdx: number) => {
    const block = blocksRef.current[bIdx];
    if (!block) return raw;
    const cells = getShapeCells(block.shape);
    const minR = Math.min(...cells.map(c => c.row));
    const maxR = Math.max(...cells.map(c => c.row));
    const minC = Math.min(...cells.map(c => c.col));
    const maxC = Math.max(...cells.map(c => c.col));
    return {
      row: raw.row - Math.floor((minR + maxR) / 2),
      col: raw.col - Math.floor((minC + maxC) / 2),
    };
  }, []);

  // ─── NATIVE touch handlers on document ───
  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault(); // BLOCK ALL SCROLL
      const d = dragRef.current;
      if (!d) return;

      const t = e.touches[0];
      const newDrag = { ...d, x: t.clientX, y: t.clientY };
      dragRef.current = newDrag;
      setDrag(newDrag);

      const cell = getCellFromPoint(t.clientX, t.clientY - 50);
      if (cell) {
        const g = getCenteredPos(cell, d.blockIndex);
        gridGhostRef.current = g;
        setGridGhost(g);
      } else {
        gridGhostRef.current = null;
        setGridGhost(null);
      }
    };

    const onTouchEnd = () => {
      const d = dragRef.current;
      const g = gridGhostRef.current;
      if (d && g) {
        const block = blocksRef.current[d.blockIndex];
        if (block && canPlace(gridDataRef.current, block, g)) {
          placeBlockAction(d.blockIndex, g);
        }
      }
      dragRef.current = null;
      gridGhostRef.current = null;
      setDrag(null);
      setGridGhost(null);
    };

    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);

    return () => {
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [getCellFromPoint, getCenteredPos, placeBlockAction]);

  const handleDragStart = useCallback((bIdx: number, x: number, y: number) => {
    if (blocksRef.current[bIdx].used) return;
    const nd = { blockIndex: bIdx, x, y };
    dragRef.current = nd;
    setDrag(nd);
    selectBlock(bIdx);
  }, [selectBlock]);

  const dragBlock = drag ? blocks[drag.blockIndex] : null;

  // ─── Dynamic algorithmic theme (golden ratio, never repeats) ───
  const dynamicTheme = useMemo(() => {
    // Golden ratio for non-repeating hue rotation
    const GOLDEN_RATIO = 0.618033988749895;
    // Rotate hue based on total lines cleared (each clear = new theme)
    const hue = (totalLinesCleared * GOLDEN_RATIO * 360) % 360;
    // Score controls saturation & intensity
    const intensity = Math.min(1, score / 2000);
    const sat = 50 + intensity * 30; // 50% → 80%
    const light = 6 + intensity * 3; // 6% → 9% (subtle bg shift)
    const accentLight = 55 + intensity * 15;
    const glowOpacity = 0.03 + intensity * 0.06;

    return {
      '--dyn-bg': `hsl(${hue}, ${sat * 0.3}%, ${light}%)`,
      '--dyn-accent': `hsl(${hue}, ${sat}%, ${accentLight}%)`,
      '--dyn-glow': `hsla(${hue}, ${sat}%, 50%, ${glowOpacity})`,
      '--dyn-glow2': `hsla(${(hue + 120) % 360}, ${sat}%, 50%, ${glowOpacity * 0.6})`,
      '--dyn-title-from': `hsl(${hue}, ${sat}%, ${accentLight}%)`,
      '--dyn-title-to': `hsl(${(hue + 60) % 360}, ${sat}%, ${accentLight}%)`,
    } as React.CSSProperties;
  }, [totalLinesCleared, score]);

  return (
    <div ref={screenRef} className={`game-screen ${feverMode ? 'fever-active' : ''}`} style={dynamicTheme}>
      <div className="game-header">
        <div className="game-title-row">
          <div className="game-title">BlockMaster</div>
          <FeverIndicator />
        </div>
        <div className="header-right">
          <div className="header-coins">🪙 {state.player.coins}</div>
          <button className="pause-btn" onClick={goToMenu} title="Ana Menü">✕</button>
        </div>
      </div>

      <div className="game-score-area">
        <ScoreBoard />
      </div>

      <div className="game-grid-area">
        <Grid gridRef={gridRef} dragGhost={gridGhost} />
      </div>

      <PowerUpBar />

      <div className="game-picker-area">
        <BlockPicker onDragStart={handleDragStart} isDragging={!!drag} dragBlockIndex={drag?.blockIndex ?? -1} />
        <div className="lines-counter" style={{ opacity: totalLinesCleared > 0 ? 1 : 0 }}>
          Temizlenen: <span>{totalLinesCleared}</span>
        </div>
      </div>

      {/* Floating ghost */}
      {dragBlock && drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y - 50 }}>
          <div
            className="drag-ghost-shape"
            style={{
              gridTemplateColumns: `repeat(${dragBlock.shape[0]?.length ?? 1}, 18px)`,
              gridTemplateRows: `repeat(${dragBlock.shape.length}, 18px)`,
            }}
          >
            {dragBlock.shape.flatMap((row, r) =>
              row.map((filled, c) => (
                <div
                  key={`${r}-${c}`}
                  className={`drag-ghost-cell ${filled ? 'filled' : ''}`}
                  style={filled ? { background: dragBlock.color } : undefined}
                />
              ))
            )}
          </div>
        </div>
      )}

      <MilestoneBanner />
      <GameTips />
      <FeverBanner />
      <ActionWords />
      <OnboardingOverlay />
    </div>
  );
}
