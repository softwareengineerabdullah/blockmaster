// ============================================
// BlockMaster - Power-Up System
// ============================================

export type PowerUpType = 'bomb' | 'rainbow' | 'ice' | 'lightning' | 'undo';

export interface PowerUp {
  type: PowerUpType;
  name: string;
  description: string;
  emoji: string;
  cost: number; // coin cost
}

export const POWER_UPS: Record<PowerUpType, PowerUp> = {
  bomb: {
    type: 'bomb',
    name: 'Bomba',
    description: '3x3 alanı temizler',
    emoji: '💣',
    cost: 50,
  },
  rainbow: {
    type: 'rainbow',
    name: 'Gökkuşağı',
    description: 'Bir satır veya sütunu temizler',
    emoji: '🌈',
    cost: 80,
  },
  ice: {
    type: 'ice',
    name: 'Buz',
    description: 'Rastgele bir satırı temizler',
    emoji: '❄️',
    cost: 60,
  },
  lightning: {
    type: 'lightning',
    name: 'Yıldırım',
    description: '1 satır + 1 sütun temizler',
    emoji: '⚡',
    cost: 100,
  },
  undo: {
    type: 'undo',
    name: 'Geri Al',
    description: 'Son hamleyi geri alır',
    emoji: '↩️',
    cost: 30,
  },
};

// ---- Player Data Persistence ----

const PLAYER_KEY = 'blockmaster_player';

export interface PlayerData {
  coins: number;
  totalGames: number;
  totalScore: number;
  totalLinesCleared: number;
  bestScore: number;
  bestCombo: number;
  powerUps: Record<PowerUpType, number>;
  streak: number;
  lastPlayDate: string;
  dailyMissions: DailyMission[];
  lastMissionDate: string;
  wheelSpinsToday: number;
  wheelLastDate: string;
  settings: {
    sound: boolean;
    vibration: boolean;
    language: string;
  };
}

export interface DailyMission {
  id: string;
  description: string;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
  claimed: boolean;
}

function getDefaultPlayer(): PlayerData {
  return {
    coins: 100, // Start with 100 coins
    totalGames: 0,
    totalScore: 0,
    totalLinesCleared: 0,
    bestScore: 0,
    bestCombo: 0,
    powerUps: { bomb: 1, rainbow: 0, ice: 0, lightning: 0, undo: 2 },
    streak: 0,
    lastPlayDate: '',
    dailyMissions: [],
    lastMissionDate: '',
    wheelSpinsToday: 0,
    wheelLastDate: '',
    settings: {
      sound: true,
      vibration: true,
      language: 'tr',
    },
  };
}

export function loadPlayerData(): PlayerData {
  try {
    const saved = localStorage.getItem(PLAYER_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      return { ...getDefaultPlayer(), ...data };
    }
  } catch (_e) { /* ignore */ }
  return getDefaultPlayer();
}

export function savePlayerData(data: PlayerData): void {
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(data));
  } catch (_e) { /* ignore */ }
}

// ---- Daily Missions ----

const MISSION_TEMPLATES = [
  { id: 'clear_lines', desc: '{n} satır temizle', target: [5, 8, 12, 15], reward: [20, 35, 50, 70] },
  { id: 'score_points', desc: '{n} puan kazan', target: [200, 500, 1000, 2000], reward: [20, 40, 60, 100] },
  { id: 'play_games', desc: '{n} oyun oyna', target: [3, 5, 8], reward: [25, 40, 60] },
  { id: 'combo_reach', desc: '{n}x kombo yap', target: [2, 3, 4, 5], reward: [30, 50, 70, 100] },
  { id: 'place_blocks', desc: '{n} blok yerleştir', target: [15, 25, 40], reward: [20, 35, 55] },
];

export function generateDailyMissions(): DailyMission[] {
  const missions: DailyMission[] = [];
  const shuffled = [...MISSION_TEMPLATES].sort(() => Math.random() - 0.5);

  for (let i = 0; i < 3; i++) {
    const template = shuffled[i];
    const diffIndex = Math.floor(Math.random() * template.target.length);
    const target = template.target[diffIndex];
    const reward = template.reward[diffIndex];

    missions.push({
      id: `${template.id}_${Date.now()}_${i}`,
      description: template.desc.replace('{n}', String(target)),
      target,
      progress: 0,
      reward,
      completed: false,
      claimed: false,
    });
  }

  return missions;
}

// ---- Streak System ----

export function updateStreak(player: PlayerData): PlayerData {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  if (player.lastPlayDate === today) {
    return player; // Already played today
  }

  const newPlayer = { ...player, lastPlayDate: today };

  if (player.lastPlayDate === yesterday) {
    newPlayer.streak = player.streak + 1;
  } else if (player.lastPlayDate !== today) {
    newPlayer.streak = 1; // Reset streak
  }

  // Streak rewards
  const streakRewards = [0, 10, 15, 20, 30, 40, 50, 75];
  const reward = streakRewards[Math.min(newPlayer.streak, streakRewards.length - 1)] || 100;
  newPlayer.coins += reward;

  return newPlayer;
}

export function getStreakReward(streak: number): number {
  const rewards = [0, 10, 15, 20, 30, 40, 50, 75];
  return rewards[Math.min(streak, rewards.length - 1)] || 100;
}
