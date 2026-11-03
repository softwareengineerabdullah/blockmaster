// ============================================
// BlockMaster - Core Game Engine
// ============================================

import {
  type Cell,
  type Position,
  type Block,
  type LinesToClear,
  type ClearResult,
  GRID_SIZE,
} from './types';
import { getShapeCells } from './blocks';

// ---- Grid Operations ----

/** Create a fresh empty cell */
function emptyCell(): Cell {
  return { filled: false, color: '', type: 'normal', hp: 0 };
}

/** Create a fresh empty grid */
export function createEmptyGrid(): Cell[][] {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => emptyCell())
  );
}

/** Deep clone a grid */
function cloneGrid(grid: Cell[][]): Cell[][] {
  return grid.map(row => row.map(cell => ({ ...cell })));
}

// ---- Special Cell Spawning ----

/** Spawn ice cells on the grid at random empty positions */
export function spawnIceCells(grid: Cell[][], count: number): Cell[][] {
  const newGrid = cloneGrid(grid);
  const empty: Position[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!newGrid[r][c].filled && newGrid[r][c].type === 'normal') {
        empty.push({ row: r, col: c });
      }
    }
  }

  // Shuffle and pick
  for (let i = empty.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [empty[i], empty[j]] = [empty[j], empty[i]];
  }

  const toSpawn = Math.min(count, empty.length);
  for (let i = 0; i < toSpawn; i++) {
    const pos = empty[i];
    newGrid[pos.row][pos.col] = {
      filled: false,
      color: '',
      type: 'ice',
      hp: 2, // needs 2 line clears to disappear
    };
  }

  return newGrid;
}

/** Spawn stone cells on the grid */
export function spawnStoneCells(grid: Cell[][], count: number): Cell[][] {
  const newGrid = cloneGrid(grid);
  const empty: Position[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!newGrid[r][c].filled && newGrid[r][c].type === 'normal') {
        // Don't place stones on edges (would block too much)
        if (r > 0 && r < GRID_SIZE - 1 && c > 0 && c < GRID_SIZE - 1) {
          empty.push({ row: r, col: c });
        }
      }
    }
  }

  for (let i = empty.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [empty[i], empty[j]] = [empty[j], empty[i]];
  }

  const toSpawn = Math.min(count, empty.length);
  for (let i = 0; i < toSpawn; i++) {
    const pos = empty[i];
    newGrid[pos.row][pos.col] = {
      filled: true, // stone blocks placement
      color: '#3a3a4a',
      type: 'stone',
      hp: -1, // indestructible
    };
  }

  return newGrid;
}

// ---- Placement Logic ----

/** Check if a block can be placed at a given position */
export function canPlace(grid: Cell[][], block: Block, position: Position): boolean {
  const cells = getShapeCells(block.shape);

  for (const cell of cells) {
    const targetRow = position.row + cell.row;
    const targetCol = position.col + cell.col;

    if (targetRow < 0 || targetRow >= GRID_SIZE) return false;
    if (targetCol < 0 || targetCol >= GRID_SIZE) return false;

    const gridCell = grid[targetRow][targetCol];
    // Can't place on filled cells or stone cells
    if (gridCell.filled) return false;
    // Can place ON ice cells (ice is not filled, block goes on top)
  }

  return true;
}

/** Place a block on the grid, returns new grid */
export function placeBlock(grid: Cell[][], block: Block, position: Position): Cell[][] {
  const newGrid = cloneGrid(grid);
  const cells = getShapeCells(block.shape);

  for (const cell of cells) {
    const r = position.row + cell.row;
    const c = position.col + cell.col;

    const existing = newGrid[r][c];

    // If placing on ice cell, the ice remains underneath (type stays ice)
    newGrid[r][c] = {
      filled: true,
      color: block.color,
      type: existing.type === 'ice' ? 'ice' : 'normal',
      hp: existing.type === 'ice' ? existing.hp : 1,
    };
  }

  return newGrid;
}

// ---- Line Detection & Clearing ----

/** Find all complete rows and columns */
export function findCompletedLines(grid: Cell[][]): LinesToClear {
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    if (grid[r].every(cell => cell.filled)) {
      rows.push(r);
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let colComplete = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (!grid[r][c].filled) {
        colComplete = false;
        break;
      }
    }
    if (colComplete) cols.push(c);
  }

  return { rows, cols };
}

/** Clear completed lines — handles ice and stone cells */
export function clearLines(grid: Cell[][], lines: LinesToClear): ClearResult {
  const newGrid = cloneGrid(grid);
  const clearedCells: Position[] = [];
  const iceBreaks: Position[] = [];
  const linesCleared = lines.rows.length + lines.cols.length;

  // Collect all cells in completed lines
  const lineCells = new Set<string>();
  for (const row of lines.rows) {
    for (let c = 0; c < GRID_SIZE; c++) {
      lineCells.add(`${row}-${c}`);
    }
  }
  for (const col of lines.cols) {
    for (let r = 0; r < GRID_SIZE; r++) {
      lineCells.add(`${r}-${col}`);
    }
  }

  // Process each cell
  for (const key of lineCells) {
    const [rStr, cStr] = key.split('-');
    const r = parseInt(rStr);
    const c = parseInt(cStr);
    const cell = newGrid[r][c];

    if (cell.type === 'stone') {
      // Stone is indestructible — skip
      continue;
    }

    if (cell.type === 'ice') {
      // Ice: reduce hp
      const newHp = cell.hp - 1;
      if (newHp <= 0) {
        // Ice fully broken — clear the cell
        newGrid[r][c] = emptyCell();
        clearedCells.push({ row: r, col: c });
      } else {
        // Ice cracked but not broken
        newGrid[r][c] = { ...cell, hp: newHp, filled: false, color: '' };
        iceBreaks.push({ row: r, col: c });
      }
    } else {
      // Normal cell — clear it
      newGrid[r][c] = emptyCell();
      clearedCells.push({ row: r, col: c });
    }
  }

  return { grid: newGrid, linesCleared, clearedCells, iceBreaks };
}

// ---- Color Combo Detection ----

/** Find clusters of 4+ same-color adjacent cells that include at least one newly placed cell */
export function findColorCombos(grid: Cell[][], newCells: Position[]): { cells: Position[]; color: string }[] {
  if (newCells.length === 0) return [];

  const visited = new Set<string>();
  const combos: { cells: Position[]; color: string }[] = [];
  const checkedColors = new Set<string>();

  // Only start flood-fill from newly placed cells
  for (const start of newCells) {
    const startKey = `${start.row}-${start.col}`;
    if (visited.has(startKey)) continue;

    const cell = grid[start.row]?.[start.col];
    if (!cell || !cell.filled || cell.type === 'stone' || !cell.color) continue;

    // Flood fill to find connected same-color cells
    const color = cell.color;
    const cluster: Position[] = [];
    const stack: Position[] = [{ row: start.row, col: start.col }];

    while (stack.length > 0) {
      const pos = stack.pop()!;
      const pk = `${pos.row}-${pos.col}`;
      if (visited.has(pk)) continue;

      const target = grid[pos.row]?.[pos.col];
      if (!target || !target.filled || target.color !== color || target.type === 'stone') continue;

      visited.add(pk);
      cluster.push(pos);

      // 4 directions
      if (pos.row > 0) stack.push({ row: pos.row - 1, col: pos.col });
      if (pos.row < GRID_SIZE - 1) stack.push({ row: pos.row + 1, col: pos.col });
      if (pos.col > 0) stack.push({ row: pos.row, col: pos.col - 1 });
      if (pos.col < GRID_SIZE - 1) stack.push({ row: pos.row, col: pos.col + 1 });
    }

    if (cluster.length >= 4 && !checkedColors.has(`${color}-${cluster.map(c => `${c.row},${c.col}`).sort().join('|')}`)) {
      combos.push({ cells: cluster, color });
    }
  }

  return combos;
}

/** Clear color combo cells from grid */
export function clearComboCells(grid: Cell[][], combos: { cells: Position[]; color: string }[]): { grid: Cell[][]; clearedCells: Position[] } {
  const newGrid = cloneGrid(grid);
  const clearedCells: Position[] = [];

  for (const combo of combos) {
    for (const pos of combo.cells) {
      const cell = newGrid[pos.row][pos.col];
      if (cell.type === 'ice') {
        const newHp = cell.hp - 1;
        if (newHp <= 0) {
          newGrid[pos.row][pos.col] = emptyCell();
          clearedCells.push(pos);
        } else {
          newGrid[pos.row][pos.col] = { ...cell, hp: newHp, filled: false, color: '' };
        }
      } else if (cell.type !== 'stone') {
        newGrid[pos.row][pos.col] = emptyCell();
        clearedCells.push(pos);
      }
    }
  }

  return { grid: newGrid, clearedCells };
}

// ---- Scoring ----

export function calculateScore(blockCellCount: number, linesCleared: number, combo: number): number {
  let score = blockCellCount;

  if (linesCleared > 0) {
    const lineBonus = [0, 10, 30, 60, 100, 150, 200, 260, 330];
    score += lineBonus[Math.min(linesCleared, lineBonus.length - 1)] || (linesCleared * 50);

    if (combo > 1) {
      score = Math.floor(score * (1 + combo * 0.5));
    }
  }

  return score;
}

// ---- Game Over Detection ----

export function canAnyBlockFit(grid: Cell[][], blocks: Block[]): boolean {
  const availableBlocks = blocks.filter(b => !b.used);

  for (const block of availableBlocks) {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (canPlace(grid, block, { row: r, col: c })) {
          return true;
        }
      }
    }
  }

  return false;
}

export function getValidPositions(grid: Cell[][], block: Block): Position[] {
  const positions: Position[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (canPlace(grid, block, { row: r, col: c })) {
        positions.push({ row: r, col: c });
      }
    }
  }

  return positions;
}
