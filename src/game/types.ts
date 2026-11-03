// ============================================
// BlockMaster - Game Types & Interfaces
// ============================================

/** Cell types on the grid */
export type CellType = 'normal' | 'ice' | 'stone';

/** A single cell on the grid */
export interface Cell {
  filled: boolean;
  color: string;
  type: CellType;
  hp: number; // ice=2 (needs 2 clears), stone=-1 (indestructible), normal=1
}

/** Position on the grid */
export interface Position {
  row: number;
  col: number;
}

/** A block shape represented as a 2D boolean array */
export type ShapeMatrix = boolean[][];

/** A block that the player can place */
export interface Block {
  id: string;
  shape: ShapeMatrix;
  color: string;
  glowColor: string;
  used: boolean;
}

/** Lines to clear (rows and columns) */
export interface LinesToClear {
  rows: number[];
  cols: number[];
}

/** Result of clearing lines */
export interface ClearResult {
  grid: Cell[][];
  linesCleared: number;
  clearedCells: Position[];
  iceBreaks: Position[]; // cells where ice was cracked but not cleared
}

/** Game screen states */
export type Screen = 'menu' | 'game' | 'gameover' | 'settings' | 'missions' | 'privacy' | 'puzzle' | 'invite' | 'achievements' | 'leaderboard';

/** Complete game state */
export interface GameState {
  grid: Cell[][];
  score: number;
  bestScore: number;
  blocks: Block[];
  selectedBlockIndex: number | null;
  combo: number;
  gameOver: boolean;
  screen: Screen;
  lastClearedCells: Position[];
  lastIceBreaks: Position[];
  totalLinesCleared: number;
}

/** Available game actions */
export type GameAction =
  | { type: 'START_GAME' }
  | { type: 'PLACE_BLOCK'; blockIndex: number; position: Position }
  | { type: 'SELECT_BLOCK'; index: number | null }
  | { type: 'GO_TO_MENU' }
  | { type: 'CLEAR_ANIMATION_DONE' }
  | { type: 'CONTINUE_GAME' };

/** Grid dimensions */
export const GRID_SIZE = 8;

/** Block color palette - vibrant but warm */
export const BLOCK_COLORS = [
  { color: '#00d4ff', glow: 'rgba(0, 212, 255, 0.5)' },    // Sky Blue
  { color: '#ff5ca8', glow: 'rgba(255, 92, 168, 0.5)' },    // Pink
  { color: '#4ade80', glow: 'rgba(74, 222, 128, 0.5)' },    // Green
  { color: '#f97316', glow: 'rgba(249, 115, 22, 0.5)' },    // Orange
  { color: '#a78bfa', glow: 'rgba(167, 139, 250, 0.5)' },   // Purple
  { color: '#facc15', glow: 'rgba(250, 204, 21, 0.5)' },    // Yellow
  { color: '#f43f5e', glow: 'rgba(244, 63, 94, 0.5)' },     // Rose
  { color: '#06b6d4', glow: 'rgba(6, 182, 212, 0.5)' },     // Teal
] as const;
