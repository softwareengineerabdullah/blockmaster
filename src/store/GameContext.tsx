// ============================================
// BlockMaster - Enhanced Game State Management
// ============================================

import { createContext, useContext, useReducer, useCallback, useEffect, type ReactNode } from 'react';
import type { GameState, GameAction, Position, Cell } from '../game/types';
import { GRID_SIZE } from '../game/types';
import { getRandomBlocks, countShapeCells } from '../game/blocks';
import {
  createEmptyGrid,
  canPlace,
  placeBlock,
  findCompletedLines,
  clearLines,
  calculateScore,
  canAnyBlockFit,
  spawnIceCells,
  spawnStoneCells,
} from '../game/GameEngine';
import {
  type PlayerData,
  type PowerUpType,
  loadPlayerData,
  savePlayerData,
  generateDailyMissions,
  updateStreak,
} from '../game/powerups';
import { sounds } from '../game/sounds';
import { saveGameScore } from '../components/Leaderboard';
import { checkAchievements } from '../services/AchievementService';

// ---- Extended Game State ----

export interface FullGameState extends GameState {
  player: PlayerData;
  feverMode: boolean;
  feverMultiplier: number;
  showFeverBanner: boolean;
  activePowerUp: PowerUpType | null;
  previousGrid: Cell[][] | null;
  previousScore: number;
  blocksPlaced: number;
  showDailyBonus: boolean;
  showStreakReward: boolean;
  streakReward: number;
  // Action tracking for ActionWords
  lastActionId: number;
  lastLinesCleared: number;
  lastFullClear: boolean;
  lastColorCombo: boolean;
  // First-time onboarding
  isFirstTime: boolean;
  tutorialStep: number; // 0=not started, 1=drag hint, 2=placed first, 3=clear hint, 4=done
}

export type FullGameAction =
  | GameAction
  | { type: 'USE_POWER_UP'; powerUp: PowerUpType; position?: Position }
  | { type: 'SELECT_POWER_UP'; powerUp: PowerUpType | null }
  | { type: 'GRANT_POWER_UP'; powerUp: PowerUpType }
  | { type: 'ADD_COINS'; amount: number }
  | { type: 'DISMISS_FEVER_BANNER' }
  | { type: 'CLAIM_MISSION'; missionIndex: number }
  | { type: 'DISMISS_DAILY_BONUS' }
  | { type: 'DISMISS_STREAK' }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<PlayerData['settings']> }
  | { type: 'SYNC_PLAYER' }
  | { type: 'NAVIGATE'; screen: FullGameState['screen'] }
  | { type: 'TUTORIAL_ADVANCE' };

// ---- Fever Mode Constants ----
const FEVER_COMBO_THRESHOLD = 3;
const FEVER_MULTIPLIER = 3;

// ---- Initial State ----

const FIRST_TIME_KEY = 'blockmaster_first_time_done';
let actionIdCounter = 0;

function createInitialState(): FullGameState {
  const player = loadPlayerData();
  const today = new Date().toDateString();
  const isFirstTime = !localStorage.getItem(FIRST_TIME_KEY);

  // Check daily missions
  if (player.lastMissionDate !== today) {
    player.dailyMissions = generateDailyMissions();
    player.lastMissionDate = today;
  }

  // Check streak
  const updatedPlayer = updateStreak(player);
  const showStreakReward = updatedPlayer.streak !== player.streak && updatedPlayer.streak > 0;
  const streakReward = showStreakReward ? (updatedPlayer.coins - player.coins) : 0;

  savePlayerData(updatedPlayer);

  // First-time: go straight to game. Returning: go to menu.
  const initialScreen = isFirstTime ? 'game' : 'menu';

  return {
    grid: createEmptyGrid(),
    score: 0,
    bestScore: updatedPlayer.bestScore,
    blocks: getRandomBlocks(),
    selectedBlockIndex: null,
    combo: 0,
    gameOver: false,
    screen: initialScreen,
    lastClearedCells: [],
    lastIceBreaks: [],
    totalLinesCleared: 0,
    player: updatedPlayer,
    feverMode: false,
    feverMultiplier: 1,
    showFeverBanner: false,
    activePowerUp: null,
    previousGrid: null,
    previousScore: 0,
    blocksPlaced: 0,
    showDailyBonus: updatedPlayer.lastPlayDate === today && showStreakReward,
    showStreakReward,
    streakReward,
    // Action tracking
    lastActionId: 0,
    lastLinesCleared: 0,
    lastFullClear: false,
    lastColorCombo: false,
    // Onboarding
    isFirstTime,
    tutorialStep: isFirstTime ? 1 : 0, // 1 = show drag hint
  };
}

// ---- Reducer ----

function gameReducer(state: FullGameState, action: FullGameAction): FullGameState {
  switch (action.type) {
    case 'START_GAME': {
      const newState = {
        ...state,
        grid: createEmptyGrid(),
        score: 0,
        blocks: getRandomBlocks(),
        selectedBlockIndex: null,
        combo: 0,
        gameOver: false,
        screen: 'game' as const,
        lastClearedCells: [],
        lastIceBreaks: [],
        totalLinesCleared: 0,
        feverMode: false,
        feverMultiplier: 1,
        showFeverBanner: false,
        activePowerUp: null,
        previousGrid: null,
        previousScore: 0,
        blocksPlaced: 0,
        lastActionId: 0,
        lastLinesCleared: 0,
        lastFullClear: false,
        lastColorCombo: false,
        isFirstTime: false,
        tutorialStep: 0,
      };

      // Update player stats
      const player = { ...state.player, totalGames: state.player.totalGames + 1 };
      savePlayerData(player);
      return { ...newState, player };
    }

    case 'SELECT_BLOCK': {
      return { ...state, selectedBlockIndex: action.index, activePowerUp: null };
    }

    case 'PLACE_BLOCK': {
      const { blockIndex, position } = action;
      const block = state.blocks[blockIndex];
      if (!block || block.used) return state;
      if (!canPlace(state.grid, block, position)) return state;

      // Save previous state for undo
      const previousGrid = state.grid.map(row => row.map(cell => ({ ...cell })));
      const previousScore = state.score;

      // Place block
      let newGrid = placeBlock(state.grid, block, position);
      const newBlocks = state.blocks.map((b, i) => i === blockIndex ? { ...b, used: true } : b);

      // Check completed lines
      const completedLines = findCompletedLines(newGrid);
      const totalLines = completedLines.rows.length + completedLines.cols.length;

      let clearedCells: Position[] = [];
      let lastIceBreaks: Position[] = [];
      let linesCleared = 0;
      const newCombo = totalLines > 0 ? state.combo + 1 : 0;

      if (totalLines > 0) {
        const result = clearLines(newGrid, completedLines);
        newGrid = result.grid;
        linesCleared = result.linesCleared;
        clearedCells = result.clearedCells;
        lastIceBreaks = result.iceBreaks;
        sounds.clear(linesCleared);
      } else {
        sounds.place();
      }

      // (Color combos removed — confusing for users)

      // Fever Mode check
      let feverMode = state.feverMode;
      let feverMultiplier = state.feverMultiplier;
      let showFeverBanner = false;

      if (newCombo >= FEVER_COMBO_THRESHOLD && !feverMode) {
        feverMode = true;
        feverMultiplier = FEVER_MULTIPLIER;
        showFeverBanner = true;
        sounds.fever();
      } else if (newCombo === 0) {
        feverMode = false;
        feverMultiplier = 1;
      }

      if (newCombo > 0 && linesCleared > 0) {
        sounds.combo(newCombo);
      }

      // Calculate score
      const blockCells = countShapeCells(block.shape);
      let scoreGain = calculateScore(blockCells, linesCleared, newCombo);
      if (feverMode) scoreGain = Math.floor(scoreGain * feverMultiplier);
      const newScore = state.score + scoreGain;

      // Full clear check — is grid completely empty?
      const isFullClear = newGrid.every(row => row.every(cell => !cell.filled));

      // Spawn special cells at score milestones (but not on first-time tutorial)
      if (!state.isFirstTime) {
        const oldMilestone = Math.floor(state.score / 500);
        const newMilestone = Math.floor(newScore / 500);
        if (newMilestone > oldMilestone) {
          // Every 500 points: spawn 1-2 ice cells
          newGrid = spawnIceCells(newGrid, 1 + Math.floor(Math.random() * 2));
          // Every 1200 points: spawn 1 stone cell
          if (newScore >= 1200 && Math.floor(newScore / 1200) > Math.floor(state.score / 1200)) {
            newGrid = spawnStoneCells(newGrid, 1);
          }
        }
      }

      const newBestScore = Math.max(state.bestScore, newScore);
      const blocksPlaced = state.blocksPlaced + 1;

      const allUsed = newBlocks.every(b => b.used);
      const finalBlocks = allUsed ? getRandomBlocks() : newBlocks;

      const gameOver = !canAnyBlockFit(newGrid, finalBlocks);
      if (gameOver) sounds.gameOver();

      // Update player data
      const player = { ...state.player };
      player.bestScore = newBestScore;
      player.totalScore += scoreGain;
      player.totalLinesCleared += linesCleared;
      player.bestCombo = Math.max(player.bestCombo, newCombo);

      if (player.dailyMissions) {
        player.dailyMissions = player.dailyMissions.map(m => {
          const updated = { ...m };
          if (m.completed) return updated;
          if (m.id.startsWith('clear_lines')) updated.progress = Math.min(m.target, m.progress + linesCleared);
          else if (m.id.startsWith('score_points')) updated.progress = Math.min(m.target, m.progress + scoreGain);
          else if (m.id.startsWith('combo_reach')) updated.progress = Math.max(m.progress, newCombo);
          else if (m.id.startsWith('place_blocks')) updated.progress = Math.min(m.target, m.progress + 1);
          if (updated.progress >= m.target) updated.completed = true;
          return updated;
        });
      }

      if (gameOver) {
        player.coins += Math.floor(newScore / 100); // Low base reward — ads give more
        // Save score to leaderboard history
        saveGameScore(newScore, state.totalLinesCleared + linesCleared);
        // Check achievements
        checkAchievements({
          totalGames: player.totalGames,
          bestScore: player.bestScore,
          totalLinesCleared: player.totalLinesCleared,
          bestCombo: player.bestCombo,
          streak: player.streak,
          coins: player.coins,
        });
        if (player.dailyMissions) {
          player.dailyMissions = player.dailyMissions.map(m => {
            if (m.id.startsWith('play_games') && !m.completed) {
              const updated = { ...m, progress: m.progress + 1 };
              if (updated.progress >= m.target) updated.completed = true;
              return updated;
            }
            return m;
          });
        }
      }

      savePlayerData(player);

      // Advance tutorial based on what happened
      let tutorialStep = state.tutorialStep;
      if (state.isFirstTime) {
        if (tutorialStep === 1) {
          // Just placed first block
          tutorialStep = 2;
        }
        if (tutorialStep === 2 && linesCleared > 0) {
          // Cleared first line!
          tutorialStep = 3;
        }
        if (tutorialStep === 3 && newCombo >= 2) {
          // Made first combo
          tutorialStep = 4; // tutorial done
          localStorage.setItem(FIRST_TIME_KEY, 'true');
        }
      }

      return {
        ...state,
        grid: newGrid,
        score: newScore,
        bestScore: newBestScore,
        blocks: finalBlocks,
        selectedBlockIndex: null,
        combo: newCombo,
        gameOver,
        screen: gameOver ? 'gameover' : 'game',
        lastClearedCells: clearedCells,
        lastIceBreaks,
        totalLinesCleared: state.totalLinesCleared + linesCleared,
        player,
        feverMode,
        feverMultiplier,
        showFeverBanner,
        previousGrid,
        previousScore,
        blocksPlaced,
        // Action tracking for ActionWords
        lastActionId: linesCleared > 0 ? ++actionIdCounter : state.lastActionId,
        lastLinesCleared: linesCleared,
        lastFullClear: isFullClear && linesCleared > 0,
        lastColorCombo: false,
        // Tutorial
        tutorialStep,
      };
    }

    case 'CLEAR_ANIMATION_DONE':
      return { ...state, lastClearedCells: [], lastIceBreaks: [] };

    case 'GO_TO_MENU':
      return { ...state, screen: 'menu' };

    case 'DISMISS_FEVER_BANNER':
      return { ...state, showFeverBanner: false };

    case 'SELECT_POWER_UP':
      return { ...state, activePowerUp: action.powerUp, selectedBlockIndex: null };

    case 'USE_POWER_UP': {
      const { powerUp, position } = action;
      if (!state.player.powerUps[powerUp] || state.player.powerUps[powerUp] <= 0) return state;

      const player = { ...state.player };
      player.powerUps = { ...player.powerUps };
      player.powerUps[powerUp]--;

      let newGrid = state.grid.map(row => row.map(cell => ({ ...cell })));
      const clearedCells: Position[] = [];
      const pos = position || { row: 0, col: 0 };

      sounds.special();

      switch (powerUp) {
        case 'bomb': {
          // Clear 3x3 area centered on position
          for (let r = pos.row - 1; r <= pos.row + 1; r++) {
            for (let c = pos.col - 1; c <= pos.col + 1; c++) {
              if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE && newGrid[r][c].filled) {
                newGrid[r][c] = { filled: false, color: '', type: 'normal' as const, hp: 0 };
                clearedCells.push({ row: r, col: c });
              }
            }
          }
          break;
        }
        case 'rainbow': {
          // Clear entire row
          for (let c = 0; c < GRID_SIZE; c++) {
            if (newGrid[pos.row][c].filled) {
              newGrid[pos.row][c] = { filled: false, color: '', type: 'normal' as const, hp: 0 };
              clearedCells.push({ row: pos.row, col: c });
            }
          }
          break;
        }
        case 'ice': {
          // Clear random row
          const filledRows = [];
          for (let r = 0; r < GRID_SIZE; r++) {
            if (newGrid[r].some(cell => cell.filled)) filledRows.push(r);
          }
          if (filledRows.length > 0) {
            const targetRow = filledRows[Math.floor(Math.random() * filledRows.length)];
            for (let c = 0; c < GRID_SIZE; c++) {
              if (newGrid[targetRow][c].filled) {
                newGrid[targetRow][c] = { filled: false, color: '', type: 'normal' as const, hp: 0 };
                clearedCells.push({ row: targetRow, col: c });
              }
            }
          }
          break;
        }
        case 'lightning': {
          // Clear one row + one column
          for (let c = 0; c < GRID_SIZE; c++) {
            if (newGrid[pos.row][c].filled) {
              newGrid[pos.row][c] = { filled: false, color: '', type: 'normal' as const, hp: 0 };
              clearedCells.push({ row: pos.row, col: c });
            }
          }
          for (let r = 0; r < GRID_SIZE; r++) {
            if (newGrid[r][pos.col].filled && !clearedCells.some(p => p.row === r && p.col === pos.col)) {
              newGrid[r][pos.col] = { filled: false, color: '', type: 'normal' as const, hp: 0 };
              clearedCells.push({ row: r, col: pos.col });
            }
          }
          break;
        }
        case 'undo': {
          if (state.previousGrid) {
            newGrid = state.previousGrid;
            savePlayerData(player);
            return {
              ...state,
              grid: newGrid,
              score: state.previousScore,
              player,
              activePowerUp: null,
              gameOver: false,
              screen: 'game',
              lastClearedCells: [],
            };
          }
          break;
        }
      }

      const score = state.score + clearedCells.length * 2;
      savePlayerData(player);

      // After using power-up, check if game can continue
      const allUsed = state.blocks.every(b => b.used);
      const finalBlocks = allUsed ? getRandomBlocks() : state.blocks;
      const gameOver = !canAnyBlockFit(newGrid, finalBlocks);

      return {
        ...state,
        grid: newGrid,
        score,
        player,
        activePowerUp: null,
        lastClearedCells: clearedCells,
        blocks: finalBlocks,
        gameOver,
        screen: gameOver ? 'gameover' : 'game',
      };
    }

    case 'GRANT_POWER_UP': {
      const player = { ...state.player };
      player.powerUps = { ...player.powerUps };
      player.powerUps[action.powerUp]++;
      savePlayerData(player);
      return { ...state, player };
    }

    case 'ADD_COINS': {
      const player = { ...state.player, coins: state.player.coins + action.amount };
      savePlayerData(player);
      return { ...state, player };
    }

    case 'CLAIM_MISSION': {
      const player = { ...state.player };
      player.dailyMissions = player.dailyMissions.map((m, i) => {
        if (i === action.missionIndex && m.completed && !m.claimed) {
          player.coins += m.reward;
          return { ...m, claimed: true };
        }
        return m;
      });
      savePlayerData(player);
      sounds.reward();
      return { ...state, player };
    }

    case 'DISMISS_DAILY_BONUS':
      return { ...state, showDailyBonus: false };

    case 'DISMISS_STREAK':
      return { ...state, showStreakReward: false };

    case 'UPDATE_SETTINGS': {
      const player = { ...state.player };
      player.settings = { ...player.settings, ...action.settings };
      savePlayerData(player);
      if (action.settings.sound !== undefined) sounds.setEnabled(action.settings.sound);
      return { ...state, player };
    }


    case 'SYNC_PLAYER':
      return { ...state, player: loadPlayerData() };

    case 'NAVIGATE':
      return { ...state, screen: action.screen };

    case 'TUTORIAL_ADVANCE': {
      const nextStep = Math.min(state.tutorialStep + 1, 4);
      if (nextStep >= 4) {
        localStorage.setItem(FIRST_TIME_KEY, 'true');
      }
      return { ...state, tutorialStep: nextStep, isFirstTime: nextStep < 4 };
    }

    default:
      return state;
  }
}

// ---- Context ----

interface GameContextType {
  state: FullGameState;
  dispatch: React.Dispatch<FullGameAction>;
  startGame: () => void;
  selectBlock: (index: number | null) => void;
  placeBlockAction: (blockIndex: number, position: Position) => void;
  goToMenu: () => void;
  navigate: (screen: FullGameState['screen']) => void;
  applyPowerUp: (powerUp: PowerUpType, position?: Position) => void;
  selectPowerUp: (powerUp: PowerUpType | null) => void;
  grantPowerUp: (powerUp: PowerUpType) => void;
  addCoins: (amount: number) => void;
  claimMission: (index: number) => void;
  updateSettings: (settings: Partial<PlayerData['settings']>) => void;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);

  // Sync sound settings on mount
   
  useEffect(() => {
    sounds.setEnabled(state.player.settings.sound);
  }, []);

  const startGame = useCallback(() => { sounds.click(); dispatch({ type: 'START_GAME' }); }, []);
  const selectBlock = useCallback((index: number | null) => { if (index !== null) sounds.select(); dispatch({ type: 'SELECT_BLOCK', index }); }, []);
  const placeBlockAction = useCallback((blockIndex: number, position: Position) => dispatch({ type: 'PLACE_BLOCK', blockIndex, position }), []);
  const goToMenu = useCallback(() => { sounds.click(); dispatch({ type: 'GO_TO_MENU' }); }, []);
  const navigate = useCallback((screen: FullGameState['screen']) => { sounds.click(); dispatch({ type: 'NAVIGATE', screen }); }, []);
  const applyPowerUp = useCallback((powerUp: PowerUpType, position?: Position) => dispatch({ type: 'USE_POWER_UP', powerUp, position }), []);
  const selectPowerUp = useCallback((powerUp: PowerUpType | null) => { sounds.select(); dispatch({ type: 'SELECT_POWER_UP', powerUp }); }, []);
  const grantPowerUp = useCallback((powerUp: PowerUpType) => dispatch({ type: 'GRANT_POWER_UP', powerUp }), []);
  const addCoins = useCallback((amount: number) => dispatch({ type: 'ADD_COINS', amount }), []);
  const claimMission = useCallback((index: number) => dispatch({ type: 'CLAIM_MISSION', missionIndex: index }), []);
  const updateSettings = useCallback((settings: Partial<PlayerData['settings']>) => dispatch({ type: 'UPDATE_SETTINGS', settings }), []);

  return (
    <GameContext.Provider value={{
      state, dispatch, startGame, selectBlock, placeBlockAction, goToMenu, navigate,
      applyPowerUp, selectPowerUp, grantPowerUp, addCoins, claimMission, updateSettings,
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextType {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
