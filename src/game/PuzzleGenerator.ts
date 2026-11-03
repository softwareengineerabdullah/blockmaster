// ============================================
// BlockMaster - Level-Based Puzzle Generator
// 5000 solvable puzzles with progressive difficulty
// ============================================

import type { Cell, Block } from './types';
import { GRID_SIZE, BLOCK_COLORS } from './types';

// ─── Seeded Random ───
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 1664525 + 1013904223) & 0xffffffff;
    return (this.seed >>> 0) / 0xffffffff;
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  shuffle<T>(arr: T[]): T[] {
    const result = [...arr];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  pick<T>(arr: T[]): T {
    return arr[this.nextInt(0, arr.length - 1)];
  }
}

// ─── Difficulty Configuration ───

interface LevelConfig {
  targetRows: number;
  blockCount: number;
  extraCells: number;
  maxGrowPerBlock: number;
  coinReward: number;
}

function getLevelConfig(level: number): LevelConfig {
  if (level <= 100) {
    // Very easy start — 2 rows, 2-3 blocks, no extra
    return { targetRows: 2, blockCount: 2 + Math.floor(level / 50), extraCells: 0, maxGrowPerBlock: 2, coinReward: 5 };
  } else if (level <= 500) {
    // Easy — 2 rows, 3 blocks, 0-1 extra cells
    return { targetRows: 2, blockCount: 3, extraCells: Math.floor((level - 100) / 200), maxGrowPerBlock: 3, coinReward: 10 };
  } else if (level <= 1000) {
    // Medium — 2 rows, 3-4 blocks, 1-2 extra cells
    return { targetRows: 2, blockCount: 3 + Math.floor((level - 500) / 250), extraCells: 1 + Math.floor((level - 500) / 300), maxGrowPerBlock: 3, coinReward: 15 };
  } else if (level <= 2000) {
    // Medium-Hard — 2-3 rows, 4 blocks, 2-3 extra cells
    return { targetRows: 2 + Math.floor((level - 1000) / 500), blockCount: 4, extraCells: 2 + Math.floor((level - 1000) / 500), maxGrowPerBlock: 3, coinReward: 20 };
  } else if (level <= 3500) {
    // Hard — 3 rows, 4-5 blocks, 3-4 extra cells
    return { targetRows: 3, blockCount: 4 + Math.floor((level - 2000) / 750), extraCells: 3 + Math.floor((level - 2000) / 500), maxGrowPerBlock: 3, coinReward: 30 };
  } else {
    // Expert — 3-4 rows, 5-6 blocks, 4-6 extra cells
    return { targetRows: 3 + Math.floor((level - 3500) / 1000), blockCount: 5 + Math.floor((level - 3500) / 750), extraCells: 4 + Math.floor((level - 3500) / 500), maxGrowPerBlock: 4, coinReward: 40 };
  }
}

// ─── Level Puzzle Data ───

export interface LevelPuzzleData {
  level: number;
  grid: Cell[][];
  blocks: Block[];
  coinReward: number;
}

// ─── Create Empty Grid ───
function createEmptyGrid(): Cell[][] {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => ({
      filled: false,
      color: '',
      type: 'normal' as const,
      hp: 0,
    }))
  );
}

// ─── Generate solvable puzzle for a level ───
// Strategy: fill target rows completely, then carve out block shapes.
// The carved shapes become the player's blocks — placing them back
// guarantees the rows complete and clear. 100% solvable.

function generateSolvablePuzzle(
  rng: SeededRandom,
  config: LevelConfig,
): { grid: Cell[][]; blocks: Block[] } {
  const grid = createEmptyGrid();

  // Clamp values to sane ranges
  const targetRowCount = Math.min(config.targetRows, GRID_SIZE);
  const blockCount = Math.min(config.blockCount, 8);
  const extraCells = Math.min(config.extraCells, 8);

  // Pick which rows will be complete lines
  const allRows = Array.from({ length: GRID_SIZE }, (_, i) => i);
  const targetRows = rng.shuffle(allRows).slice(0, targetRowCount);

  // Fill those rows completely with a color per row
  for (const r of targetRows) {
    const colorEntry = BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length - 1)];
    for (let c = 0; c < GRID_SIZE; c++) {
      grid[r][c] = {
        filled: true,
        color: colorEntry.color,
        type: 'normal',
        hp: 1,
      };
    }
  }

  // Carve blocks from filled rows — these become the player's blocks
  const blocks: Block[] = [];
  const carved = new Set<string>();

  // Track how many cells remain per row to ensure we don't carve entire rows
  // (at least leaving some cells so the puzzle has pre-filled content)
  const rowCellsRemaining = new Map<number, number>();
  for (const r of targetRows) {
    rowCellsRemaining.set(r, GRID_SIZE);
  }

  for (let b = 0; b < blockCount; b++) {
    // Find available cells from target rows that haven't been carved
    const available: { row: number; col: number }[] = [];
    for (const r of targetRows) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (grid[r][c].filled && !carved.has(`${r}-${c}`)) {
          available.push({ row: r, col: c });
        }
      }
    }

    if (available.length === 0) break;

    // Start from a random available cell and grow a shape
    const start = rng.pick(available);
    const shapeCells: { row: number; col: number }[] = [start];
    carved.add(`${start.row}-${start.col}`);

    // Grow 1-maxGrow more cells adjacent (only within target rows)
    const maxGrow = Math.min(
      config.maxGrowPerBlock,
      available.length - 1
    );

    for (let g = 0; g < maxGrow; g++) {
      const neighbors: { row: number; col: number }[] = [];
      for (const cell of shapeCells) {
        const dirs = [
          { row: cell.row, col: cell.col - 1 },
          { row: cell.row, col: cell.col + 1 },
          { row: cell.row - 1, col: cell.col },
          { row: cell.row + 1, col: cell.col },
        ];
        for (const d of dirs) {
          const key = `${d.row}-${d.col}`;
          if (
            d.row >= 0 && d.row < GRID_SIZE &&
            d.col >= 0 && d.col < GRID_SIZE &&
            grid[d.row][d.col].filled &&
            !carved.has(key) &&
            targetRows.includes(d.row)
          ) {
            neighbors.push(d);
          }
        }
      }

      if (neighbors.length === 0) break;
      const next = rng.pick(neighbors);
      shapeCells.push(next);
      carved.add(`${next.row}-${next.col}`);
    }

    // Convert shapeCells to shape matrix
    const minR = Math.min(...shapeCells.map(c => c.row));
    const minC = Math.min(...shapeCells.map(c => c.col));
    const maxR = Math.max(...shapeCells.map(c => c.row));
    const maxC = Math.max(...shapeCells.map(c => c.col));
    const h = maxR - minR + 1;
    const w = maxC - minC + 1;
    const shape: boolean[][] = Array.from({ length: h }, () =>
      Array.from({ length: w }, () => false)
    );
    for (const cell of shapeCells) {
      shape[cell.row - minR][cell.col - minC] = true;
    }

    // Use the SAME color as the row where the block was carved from
    // This ensures it visually matches when placed back
    const carvedColor = grid[start.row][start.col].color;
    const matchingColor = BLOCK_COLORS.find(bc => bc.color === carvedColor);
    const colorEntry = matchingColor || BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length - 1)];

    blocks.push({
      id: `puzzle_${b}`,
      shape,
      color: colorEntry.color,
      glowColor: colorEntry.glow,
      used: false,
    });

    // Remove carved cells from grid (these are the gaps the player fills)
    for (const cell of shapeCells) {
      grid[cell.row][cell.col] = {
        filled: false,
        color: '',
        type: 'normal',
        hp: 0,
      };
    }
  }

  // Add decoration cells on non-target rows for medium+ difficulty
  if (extraCells > 0) {
    let placed = 0;
    const attempts = extraCells * 10; // prevent infinite loop
    for (let i = 0; i < attempts && placed < extraCells; i++) {
      const r = rng.nextInt(0, GRID_SIZE - 1);
      const c = rng.nextInt(0, GRID_SIZE - 1);
      if (!grid[r][c].filled && !targetRows.includes(r)) {
        const colorEntry = BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length - 1)];
        grid[r][c] = {
          filled: true,
          color: colorEntry.color,
          type: 'normal',
          hp: 1,
        };
        placed++;
      }
    }
  }

  // Shuffle block order so puzzle isn't too obvious
  return { grid, blocks: rng.shuffle(blocks) };
}

// ─── Public: Generate puzzle for a specific level ───
export function generatePuzzleForLevel(level: number): LevelPuzzleData {
  // Use level as seed — deterministic per level
  const rng = new SeededRandom(level * 7919 + 104729);
  const config = getLevelConfig(level);
  const { grid, blocks } = generateSolvablePuzzle(rng, config);

  return {
    level,
    grid,
    blocks,
    coinReward: config.coinReward,
  };
}

// ─── Generate replacement blocks that fit the current grid ───
// Used for the "Devam Et" (Continue) feature
export function generateFittingBlocks(
  grid: Cell[][],
  count: number = 3,
): Block[] {
  const blocks: Block[] = [];

  // Find empty positions where we can place small blocks
  const emptyCells: { row: number; col: number }[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c].filled) {
        emptyCells.push({ row: r, col: c });
      }
    }
  }

  if (emptyCells.length === 0) return blocks;

  // Generate small blocks that fit into available spaces
  const rng = new SeededRandom(Date.now() & 0xffffffff);

  for (let b = 0; b < count && emptyCells.length > 0; b++) {
    // Pick a random empty cell as start
    const startIdx = rng.nextInt(0, emptyCells.length - 1);
    const start = emptyCells[startIdx];

    // Grow a small shape (1-3 cells) from this start
    const shapeCells: { row: number; col: number }[] = [start];
    const used = new Set<string>([`${start.row}-${start.col}`]);

    const growSize = rng.nextInt(0, 2); // 0-2 more cells
    for (let g = 0; g < growSize; g++) {
      const neighbors: { row: number; col: number }[] = [];
      for (const cell of shapeCells) {
        const dirs = [
          { row: cell.row, col: cell.col - 1 },
          { row: cell.row, col: cell.col + 1 },
          { row: cell.row - 1, col: cell.col },
          { row: cell.row + 1, col: cell.col },
        ];
        for (const d of dirs) {
          const key = `${d.row}-${d.col}`;
          if (
            d.row >= 0 && d.row < GRID_SIZE &&
            d.col >= 0 && d.col < GRID_SIZE &&
            !grid[d.row][d.col].filled &&
            !used.has(key)
          ) {
            neighbors.push(d);
          }
        }
      }
      if (neighbors.length === 0) break;
      const next = rng.pick(neighbors);
      shapeCells.push(next);
      used.add(`${next.row}-${next.col}`);
    }

    // Remove used cells from emptyCells pool
    for (const cell of shapeCells) {
      const idx = emptyCells.findIndex(e => e.row === cell.row && e.col === cell.col);
      if (idx >= 0) emptyCells.splice(idx, 1);
    }

    // Convert to shape matrix
    const minR = Math.min(...shapeCells.map(c => c.row));
    const minC = Math.min(...shapeCells.map(c => c.col));
    const maxR = Math.max(...shapeCells.map(c => c.row));
    const maxC = Math.max(...shapeCells.map(c => c.col));
    const h = maxR - minR + 1;
    const w = maxC - minC + 1;
    const shape: boolean[][] = Array.from({ length: h }, () =>
      Array.from({ length: w }, () => false)
    );
    for (const cell of shapeCells) {
      shape[cell.row - minR][cell.col - minC] = true;
    }

    const colorEntry = BLOCK_COLORS[rng.nextInt(0, BLOCK_COLORS.length - 1)];
    blocks.push({
      id: `continue_${b}_${Date.now()}`,
      shape,
      color: colorEntry.color,
      glowColor: colorEntry.glow,
      used: false,
    });
  }

  return blocks;
}

// ─── Total Levels ───
export const TOTAL_LEVELS = 5000;

// ─── Puzzle Progress Storage ───
const PROGRESS_KEY = 'blockmaster_puzzle_level_progress';

export interface PuzzleLevelProgress {
  currentLevel: number;
  completedLevels: number[]; // array of completed level numbers
}

export function loadLevelProgress(): PuzzleLevelProgress {
  try {
    const saved = localStorage.getItem(PROGRESS_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return { currentLevel: 1, completedLevels: [] };
}

export function saveLevelProgress(progress: PuzzleLevelProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch { /* ignore */ }
}

// ── Backward compatibility exports (used by old DailyPuzzle, will be removed) ──
export type PuzzleDifficulty = 'easy' | 'medium' | 'hard';
export interface DailyPuzzleData {
  id: string;
  difficulty: PuzzleDifficulty;
  grid: Cell[][];
  blocks: Block[];
  targetLines: number;
  label: string;
  coinReward: number;
}
export function generateDailyPuzzles(): DailyPuzzleData[] { return []; }
export interface PuzzleProgress {
  date: string;
  completed: Record<string, boolean>;
}
export function loadPuzzleProgress(): PuzzleProgress { return { date: '', completed: {} }; }
export function savePuzzleProgress(_p: PuzzleProgress): void { /* no-op */ }
