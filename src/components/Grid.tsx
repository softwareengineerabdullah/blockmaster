// ============================================
// BlockMaster - Grid Component (Special Cells)
// Supports both GameContext grid and external grid override
// ============================================

import { useState, useEffect, useCallback, type RefObject } from 'react';
import { useGame } from '../store/GameContext';
import { canPlace } from '../game/GameEngine';
import { getShapeCells } from '../game/blocks';
import type { Position, Cell, Block } from '../game/types';
import { GRID_SIZE } from '../game/types';
import './Grid.css';

interface GridProps {
  gridRef: RefObject<HTMLDivElement | null>;
  dragGhost: Position | null;
  // Optional overrides for puzzle mode
  externalGrid?: Cell[][];
  externalSelectedBlock?: Block | null;
}

export default function Grid({ gridRef, dragGhost, externalGrid, externalSelectedBlock }: GridProps) {
  const { state, placeBlockAction, applyPowerUp } = useGame();
  const { blocks, selectedBlockIndex, lastClearedCells, lastIceBreaks, activePowerUp } = state;

  // Use external grid if provided (puzzle mode), otherwise use GameContext grid
  const grid = externalGrid || state.grid;
  const selectedBlock = externalSelectedBlock !== undefined
    ? externalSelectedBlock
    : (selectedBlockIndex !== null ? blocks[selectedBlockIndex] : null);

  const [isClearing, setIsClearing] = useState(false);
  const [scorePopup, setScorePopup] = useState<{ score: number; key: number } | null>(null);
  const [popupKey, setPopupKey] = useState(0);

  useEffect(() => {
    if (lastClearedCells.length > 0 && !externalGrid) {
      setIsClearing(true);
      const timer = setTimeout(() => setIsClearing(false), 350);
      return () => clearTimeout(timer);
    }
  }, [lastClearedCells, externalGrid]);

  const getCenteredPosition = useCallback((raw: Position, block: typeof selectedBlock) => {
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

  const handleCellClick = useCallback((row: number, col: number) => {
    // Disable click placement in puzzle mode (drag only)
    if (externalGrid) return;

    if (activePowerUp) {
      applyPowerUp(activePowerUp, { row, col });
      return;
    }
    if (selectedBlock && selectedBlockIndex !== null) {
      const position = getCenteredPosition({ row, col }, selectedBlock);
      if (canPlace(grid, selectedBlock, position)) {
        placeBlockAction(selectedBlockIndex, position);
      }
    }
  }, [selectedBlock, selectedBlockIndex, grid, placeBlockAction, activePowerUp, applyPowerUp, getCenteredPosition, externalGrid]);

  // Ghost cells from drag
  const ghostCells = new Map<string, boolean>();
  let ghostValid = false;
  if (selectedBlock && dragGhost) {
    ghostValid = canPlace(grid, selectedBlock, dragGhost);
    for (const cell of getShapeCells(selectedBlock.shape)) {
      const r = dragGhost.row + cell.row;
      const c = dragGhost.col + cell.col;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        ghostCells.set(`${r}-${c}`, true);
      }
    }
  }

  const clearingSet = new Set<string>();
  if (isClearing && !externalGrid) {
    for (const pos of lastClearedCells) clearingSet.add(`${pos.row}-${pos.col}`);
  }

  const iceBreakSet = new Set<string>();
  if (lastIceBreaks && !externalGrid) {
    for (const pos of lastIceBreaks) iceBreakSet.add(`${pos.row}-${pos.col}`);
  }

  const showPowerupTarget = !externalGrid && activePowerUp && ['bomb', 'rainbow', 'lightning'].includes(activePowerUp);

  useEffect(() => {
    if (lastClearedCells.length > 0 && !externalGrid) {
      const newKey = popupKey + 1;
      setPopupKey(newKey);
      const linesCleared = Math.ceil(lastClearedCells.length / GRID_SIZE);
      const baseScore = [0, 10, 30, 60, 100][Math.min(linesCleared, 4)];
      setScorePopup({ score: baseScore, key: newKey });
      const timer = setTimeout(() => setScorePopup(null), 800);
      return () => clearTimeout(timer);
    }
  }, [lastClearedCells, externalGrid]);

  return (
    <div className="grid-container">
      <div
        ref={gridRef}
        className={`grid ${showPowerupTarget ? 'powerup-targeting' : ''} ${selectedBlock ? 'has-selection' : ''}`}
      >
        {Array.from({ length: GRID_SIZE }).map((_, row) =>
          Array.from({ length: GRID_SIZE }).map((_, col) => {
            const cell = grid[row][col];
            const key = `${row}-${col}`;
            const isGhost = ghostCells.has(key);
            const isClear = clearingSet.has(key);
            const isIceBreak = iceBreakSet.has(key);

            let className = 'grid-cell';

            // Special cell types
            if (cell.type === 'stone') {
              className += ' cell-stone';
            } else if (cell.type === 'ice' && !cell.filled) {
              className += cell.hp <= 1 ? ' cell-ice-cracked' : ' cell-ice';
            } else if (cell.type === 'ice' && cell.filled) {
              className += ' cell-ice filled';
            } else if (cell.filled && !isClear) {
              className += ' filled';
            }

            if (isGhost) className += ghostValid ? ' ghost' : ' ghost ghost-invalid';
            if (isClear) className += ' clearing';
            if (isIceBreak) className += ' ice-breaking';

            const style: React.CSSProperties = {};
            if (cell.filled && !isClear && cell.type !== 'stone') {
              style.background = cell.color;
            }
            if (isGhost && selectedBlock) {
              style.background = ghostValid ? selectedBlock.color : undefined;
              style.opacity = ghostValid ? 0.5 : undefined;
            }

            return (
              <div
                key={key}
                className={className}
                style={style}
                onClick={() => handleCellClick(row, col)}
              />
            );
          })
        )}
      </div>

      {scorePopup && !externalGrid && (
        <div className="score-popup" key={scorePopup.key}>+{scorePopup.score}</div>
      )}
      {isClearing && !externalGrid && <div className="line-flash" />}
    </div>
  );
}
