// ============================================
// BlockMaster - Puzzle Mode (5000 Level Map)
// ============================================

import { useState, useRef, useCallback, useEffect } from 'react';
import { useGame } from '../store/GameContext';
import { canPlace, placeBlock, findCompletedLines, clearLines, canAnyBlockFit } from '../game/GameEngine';
import { getShapeCells } from '../game/blocks';
import {
  generatePuzzleForLevel,
  generateFittingBlocks,
  loadLevelProgress,
  saveLevelProgress,
  TOTAL_LEVELS,
  type LevelPuzzleData,
  type PuzzleLevelProgress,
} from '../game/PuzzleGenerator';
import type { Cell, Position, Block } from '../game/types';
import { GRID_SIZE } from '../game/types';
import { sounds } from '../game/sounds';
import { AdMobService } from '../services/AdMobService';
import Grid from '../components/Grid';
import './DailyPuzzle.css';

// ─── World Helper ───
const LEVELS_PER_WORLD = 50;
function getWorldNumber(level: number): number {
  return Math.ceil(level / LEVELS_PER_WORLD);
}
function getWorldName(worldNum: number): string {
  const worldNames = [
    'Başlangıç Ovası', 'Yeşil Vadi', 'Kristal Mağara', 'Gün Batımı Tepesi', 'Ay Işığı Ormanı',
    'Buz Krallığı', 'Volkan Adası', 'Bulut Şehri', 'Batık Hazine', 'Yıldız Kulesi',
    'Sihirli Bahçe', 'Karanlık Zindan', 'Altın Çöl', 'Mercan Derinlik', 'Gökkuşağı Köprüsü',
    'Ejderha Yuvası', 'Fırtına Kale', 'Elmas Madeni', 'Gizli Tapınak', 'Zaman Kulesi',
  ];
  return worldNames[(worldNum - 1) % worldNames.length] || `Dünya ${worldNum}`;
}

// ═══════════════════════════════════════════
// Level Map Screen
// ═══════════════════════════════════════════

function LevelMap({
  progress,
  onSelectLevel,
  onBack,
}: {
  progress: PuzzleLevelProgress;
  onSelectLevel: (level: number) => void;
  onBack: () => void;
}) {
  const currentWorld = getWorldNumber(progress.currentLevel);
  const [selectedWorld, setSelectedWorld] = useState(currentWorld);
  const scrollRef = useRef<HTMLDivElement>(null);
  const currentLevelRef = useRef<HTMLButtonElement>(null);

  const worldStart = (selectedWorld - 1) * LEVELS_PER_WORLD + 1;
  const worldEnd = Math.min(selectedWorld * LEVELS_PER_WORLD, TOTAL_LEVELS);
  const totalWorlds = Math.ceil(TOTAL_LEVELS / LEVELS_PER_WORLD);

  // Scroll to current level on mount
  useEffect(() => {
    if (selectedWorld === currentWorld && currentLevelRef.current) {
      setTimeout(() => {
        currentLevelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
    }
  }, [selectedWorld, currentWorld]);

  const isLevelUnlocked = (level: number) => {
    return level <= progress.currentLevel;
  };

  const isLevelCompleted = (level: number) => {
    return progress.completedLevels.includes(level);
  };

  return (
    <div className="puzzle-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => { sounds.click(); onBack(); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M15 19l-7-7 7-7" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h2 className="page-title">🗺️ Bulmaca Haritası</h2>
        <div className="level-counter">
          <span className="level-counter-value">{progress.completedLevels.length}</span>
          <span className="level-counter-total">/{TOTAL_LEVELS}</span>
        </div>
      </div>

      {/* World Selector */}
      <div className="world-selector">
        <button
          className="world-nav-btn"
          disabled={selectedWorld <= 1}
          onClick={() => { sounds.click(); setSelectedWorld(w => Math.max(1, w - 1)); }}
        >◀</button>
        <div className="world-info">
          <div className="world-name">{getWorldName(selectedWorld)}</div>
          <div className="world-range">Level {worldStart} - {worldEnd}</div>
        </div>
        <button
          className="world-nav-btn"
          disabled={selectedWorld >= totalWorlds}
          onClick={() => { sounds.click(); setSelectedWorld(w => Math.min(totalWorlds, w + 1)); }}
        >▶</button>
      </div>

      {/* Level Grid */}
      <div className="level-map-scroll" ref={scrollRef}>
        <div className="level-grid">
          {Array.from({ length: worldEnd - worldStart + 1 }, (_, i) => {
            const level = worldStart + i;
            const unlocked = isLevelUnlocked(level);
            const completed = isLevelCompleted(level);
            const isCurrent = level === progress.currentLevel;

            return (
              <button
                key={level}
                ref={isCurrent ? currentLevelRef : undefined}
                className={`level-node ${completed ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${!unlocked ? 'locked' : ''}`}
                onClick={() => {
                  if (unlocked) {
                    sounds.click();
                    onSelectLevel(level);
                  }
                }}
                disabled={!unlocked}
              >
                <span className="level-node-num">{level}</span>
                {completed && <span className="level-node-check">✓</span>}
                {!unlocked && <span className="level-node-lock">🔒</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// Puzzle Game Screen
// ═══════════════════════════════════════════

function PuzzleGame({
  puzzle,
  onComplete,
  onBack,
}: {
  puzzle: LevelPuzzleData;
  onComplete: (level: number, coins: number) => void;
  onBack: () => void;
}) {
  const [grid, setGrid] = useState<Cell[][]>(() =>
    puzzle.grid.map(row => row.map(cell => ({ ...cell })))
  );
  const [blocks, setBlocks] = useState<Block[]>(() =>
    puzzle.blocks.map(b => ({ ...b }))
  );
  const [cellsCleared, setCellsCleared] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isFailed, setIsFailed] = useState(false);
  const [showingAd, setShowingAd] = useState(false);

  // Count pre-placed filled cells (initial state)
  const [initialFilled] = useState(() => {
    let count = 0;
    for (const row of puzzle.grid) {
      for (const cell of row) {
        if (cell.filled && cell.type !== 'stone') count++;
      }
    }
    return count;
  });

  // Drag state
  const [drag, setDrag] = useState<{ blockIndex: number; x: number; y: number } | null>(null);
  const [gridGhost, setGridGhost] = useState<Position | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ blockIndex: number; x: number; y: number } | null>(null);
  const gridGhostRef = useRef<Position | null>(null);
  const blocksRef = useRef(blocks);
  const gridRef2 = useRef(grid);
  blocksRef.current = blocks;
  gridRef2.current = grid;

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

  // Touch handlers
  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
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
        if (block && canPlace(gridRef2.current, block, g)) {
          handlePlace(d.blockIndex, g);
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
  }, [getCellFromPoint, getCenteredPos]);

  const handlePlace = (blockIndex: number, position: Position) => {
    const block = blocksRef.current[blockIndex];
    if (!block || block.used) return;
    if (!canPlace(gridRef2.current, block, position)) return;

    let newGrid = placeBlock(gridRef2.current, block, position);
    const newBlocks = blocksRef.current.map((b, i) =>
      i === blockIndex ? { ...b, used: true } : b
    );

    const completedLines = findCompletedLines(newGrid);
    const totalLines = completedLines.rows.length + completedLines.cols.length;

    if (totalLines > 0) {
      const result = clearLines(newGrid, completedLines);
      newGrid = result.grid;
      sounds.clear(result.linesCleared);
      const newCellsCleared = cellsCleared + result.clearedCells.length;
      setCellsCleared(newCellsCleared);

      // Check if grid is clear (no non-stone filled cells)
      let remaining = 0;
      for (const row of newGrid) {
        for (const cell of row) {
          if (cell.filled && cell.type !== 'stone') remaining++;
        }
      }
      if (remaining === 0) {
        setIsComplete(true);
        sounds.reward();
      }
    } else {
      sounds.place();
    }

    setGrid(newGrid);
    setBlocks(newBlocks);

    // Check if stuck: all blocks used but grid not cleared, or no remaining block fits
    const remainingBlocks = newBlocks.filter(b => !b.used);
    const allUsed = remainingBlocks.length === 0;

    if (allUsed) {
      let remaining = 0;
      for (const row of newGrid) {
        for (const cell of row) {
          if (cell.filled && cell.type !== 'stone') remaining++;
        }
      }
      if (remaining > 0) {
        setIsFailed(true);
      }
    } else if (!canAnyBlockFit(newGrid, newBlocks)) {
      // No remaining block can fit anywhere
      setIsFailed(true);
    }
  };

  const handleDragStart = useCallback((bIdx: number, x: number, y: number) => {
    if (blocksRef.current[bIdx].used) return;
    const nd = { blockIndex: bIdx, x, y };
    dragRef.current = nd;
    setDrag(nd);
  }, []);

  // ── Continue: rewarded ad → new fitting blocks ──
  const handleContinue = async () => {
    setShowingAd(true);
    const adService = AdMobService.getInstance();
    const adShown = await adService.showRewardedAd();

    if (adShown) {
      // Generate new blocks that fit the current grid
      const newBlocks = generateFittingBlocks(grid, 3);
      setBlocks(newBlocks);
      setIsFailed(false);
    }
    setShowingAd(false);
  };

  // ── Retry: interstitial ad → reset level ──
  const handleRetry = async () => {
    setShowingAd(true);
    const adService = AdMobService.getInstance();
    await adService.showInterstitialDirect();

    // Reset puzzle
    setGrid(puzzle.grid.map(row => row.map(cell => ({ ...cell }))));
    setBlocks(puzzle.blocks.map(b => ({ ...b })));
    setCellsCleared(0);
    setIsComplete(false);
    setIsFailed(false);
    setShowingAd(false);
  };

  // ── Next Level: interstitial ad → complete ──
  const handleNextLevel = async () => {
    setShowingAd(true);
    const adService = AdMobService.getInstance();
    await adService.showInterstitialDirect();
    setShowingAd(false);
    onComplete(puzzle.level, puzzle.coinReward);
  };

  const dragBlock = drag ? blocks[drag.blockIndex] : null;

  // Block picker for puzzle
  const renderPicker = () => (
    <div className="puzzle-picker">
      {blocks.map((block, i) => {
        if (block.used) return <div key={i} className="puzzle-block-slot empty" />;
        return (
          <div
            key={i}
            className="puzzle-block-slot"
            onTouchStart={(e) => {
              const t = e.touches[0];
              handleDragStart(i, t.clientX, t.clientY);
            }}
          >
            <div
              className="puzzle-block-mini"
              style={{
                gridTemplateColumns: `repeat(${block.shape[0]?.length ?? 1}, 14px)`,
                gridTemplateRows: `repeat(${block.shape.length}, 14px)`,
              }}
            >
              {block.shape.flatMap((row, r) =>
                row.map((filled, c) => (
                  <div
                    key={`${r}-${c}`}
                    className={`mini-cell ${filled ? 'filled' : ''}`}
                    style={filled ? { background: block.color } : undefined}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div ref={screenRef} className="puzzle-game">
      <div className="puzzle-game-header">
        <button className="back-btn" onClick={() => { sounds.click(); onBack(); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M15 19l-7-7 7-7" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <div className="puzzle-game-info">
          <span className="puzzle-level-badge">Level {puzzle.level}</span>
          <span className="puzzle-progress">
            Temizlenen: {cellsCleared}/{initialFilled}
          </span>
        </div>
      </div>

      <div className="puzzle-progress-bar">
        <div
          className="puzzle-progress-fill"
          style={{ width: `${Math.min(100, (cellsCleared / Math.max(1, initialFilled)) * 100)}%` }}
        />
      </div>

      <div className="puzzle-grid-area">
        <Grid gridRef={gridRef} dragGhost={gridGhost} externalGrid={grid} externalSelectedBlock={drag ? blocks[drag.blockIndex] : null} />
      </div>

      {renderPicker()}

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

      {/* Success overlay */}
      {isComplete && (
        <div className="puzzle-overlay">
          <div className="puzzle-result success">
            <div className="puzzle-result-emoji">🎉</div>
            <div className="puzzle-result-title">Tebrikler!</div>
            <div className="puzzle-result-sub">Level {puzzle.level} tamamlandı!</div>
            <div className="puzzle-result-reward">+{puzzle.coinReward} 🪙</div>
            <button
              className="btn btn-primary puzzle-action-btn"
              onClick={handleNextLevel}
              disabled={showingAd}
            >
              {showingAd ? '⏳ Yükleniyor...' : '▶ Sonraki Level'}
            </button>
          </div>
        </div>
      )}

      {/* Failed overlay */}
      {isFailed && !isComplete && (
        <div className="puzzle-overlay">
          <div className="puzzle-result fail">
            <div className="puzzle-result-emoji">😔</div>
            <div className="puzzle-result-title">Takıldın!</div>
            <div className="puzzle-result-sub">Bloklar sığmıyor, ne yapmak istersin?</div>
            <div className="puzzle-result-actions">
              <button
                className="btn btn-rewarded puzzle-action-btn"
                onClick={handleContinue}
                disabled={showingAd}
              >
                <span className="btn-icon">🎬</span>
                {showingAd ? 'Yükleniyor...' : 'Devam Et'}
                <span className="btn-sub">Yeni bloklar al</span>
              </button>
              <button
                className="btn btn-secondary puzzle-action-btn"
                onClick={handleRetry}
                disabled={showingAd}
              >
                <span className="btn-icon">🔄</span>
                {showingAd ? 'Yükleniyor...' : 'Tekrar Dene'}
                <span className="btn-sub">Baştan başla</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════

export default function DailyPuzzle() {
  const { goToMenu, addCoins } = useGame();
  const [progress, setProgress] = useState(() => loadLevelProgress());
  const [activeLevel, setActiveLevel] = useState<number | null>(null);
  const [activePuzzle, setActivePuzzle] = useState<LevelPuzzleData | null>(null);

  const handleSelectLevel = (level: number) => {
    const puzzle = generatePuzzleForLevel(level);
    setActiveLevel(level);
    setActivePuzzle(puzzle);
  };

  const handleComplete = (level: number, coins: number) => {
    addCoins(coins);
    const newProgress = { ...progress };
    if (!newProgress.completedLevels.includes(level)) {
      newProgress.completedLevels = [...newProgress.completedLevels, level];
    }
    // Advance current level if completing current one
    if (level >= newProgress.currentLevel) {
      newProgress.currentLevel = Math.min(level + 1, TOTAL_LEVELS);
    }
    setProgress(newProgress);
    saveLevelProgress(newProgress);
    setActiveLevel(null);
    setActivePuzzle(null);
  };

  if (activePuzzle && activeLevel !== null) {
    return (
      <PuzzleGame
        puzzle={activePuzzle}
        onComplete={handleComplete}
        onBack={() => { setActiveLevel(null); setActivePuzzle(null); }}
      />
    );
  }

  return (
    <LevelMap
      progress={progress}
      onSelectLevel={handleSelectLevel}
      onBack={goToMenu}
    />
  );
}
