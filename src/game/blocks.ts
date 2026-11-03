// ============================================
// BlockMaster - Block Shape Definitions
// ============================================

import { type Block, type ShapeMatrix, BLOCK_COLORS } from './types';

/** All available block shapes */
export const BLOCK_SHAPES: ShapeMatrix[] = [
  // === Single & Small ===
  // 1x1 Dot
  [[true]],

  // 1x2 Horizontal
  [[true, true]],

  // 1x3 Horizontal
  [[true, true, true]],

  // 1x4 Horizontal
  [[true, true, true, true]],

  // 1x5 Horizontal
  [[true, true, true, true, true]],

  // 2x1 Vertical
  [[true], [true]],

  // 3x1 Vertical
  [[true], [true], [true]],

  // 4x1 Vertical
  [[true], [true], [true], [true]],

  // 5x1 Vertical
  [[true], [true], [true], [true], [true]],

  // === 2x2 ===
  // Square
  [
    [true, true],
    [true, true],
  ],

  // === L Shapes ===
  // L Bottom-Right
  [
    [true, false],
    [true, true],
  ],

  // L Bottom-Left
  [
    [false, true],
    [true, true],
  ],

  // L Top-Right
  [
    [true, true],
    [true, false],
  ],

  // L Top-Left
  [
    [true, true],
    [false, true],
  ],

  // === Big L Shapes ===
  // Big L Right
  [
    [true, false],
    [true, false],
    [true, true],
  ],

  // Big L Left
  [
    [false, true],
    [false, true],
    [true, true],
  ],

  // Big L Inverted Right
  [
    [true, true],
    [true, false],
    [true, false],
  ],

  // Big L Inverted Left
  [
    [true, true],
    [false, true],
    [false, true],
  ],

  // === T Shapes ===
  // T Down
  [
    [true, true, true],
    [false, true, false],
  ],

  // T Up
  [
    [false, true, false],
    [true, true, true],
  ],

  // T Right
  [
    [true, false],
    [true, true],
    [true, false],
  ],

  // T Left
  [
    [false, true],
    [true, true],
    [false, true],
  ],

  // === S/Z Shapes ===
  // S Shape
  [
    [false, true],
    [true, true],
    [true, false],
  ],

  // Z Shape
  [
    [true, false],
    [true, true],
    [false, true],
  ],

  // S Horizontal
  [
    [false, true, true],
    [true, true, false],
  ],

  // Z Horizontal
  [
    [true, true, false],
    [false, true, true],
  ],

  // === 3x3 ===
  // 3x3 Square
  [
    [true, true, true],
    [true, true, true],
    [true, true, true],
  ],

  // Cross / Plus
  [
    [false, true, false],
    [true, true, true],
    [false, true, false],
  ],
];

let blockIdCounter = 0;

/** Create a single random block */
function createRandomBlock(): Block {
  const shapeIndex = Math.floor(Math.random() * BLOCK_SHAPES.length);
  const colorIndex = Math.floor(Math.random() * BLOCK_COLORS.length);
  const palette = BLOCK_COLORS[colorIndex];

  return {
    id: `block_${++blockIdCounter}`,
    shape: BLOCK_SHAPES[shapeIndex],
    color: palette.color,
    glowColor: palette.glow,
    used: false,
  };
}

/** Get a set of 3 random blocks for the player */
export function getRandomBlocks(): Block[] {
  return [createRandomBlock(), createRandomBlock(), createRandomBlock()];
}

/** Get the width of a shape */
export function getShapeWidth(shape: ShapeMatrix): number {
  return shape[0]?.length ?? 0;
}

/** Get the height of a shape */
export function getShapeHeight(shape: ShapeMatrix): number {
  return shape.length;
}

/** Get all filled cell positions within a shape */
export function getShapeCells(shape: ShapeMatrix): { row: number; col: number }[] {
  const cells: { row: number; col: number }[] = [];
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        cells.push({ row: r, col: c });
      }
    }
  }
  return cells;
}

/** Count filled cells in a shape */
export function countShapeCells(shape: ShapeMatrix): number {
  let count = 0;
  for (const row of shape) {
    for (const cell of row) {
      if (cell) count++;
    }
  }
  return count;
}
