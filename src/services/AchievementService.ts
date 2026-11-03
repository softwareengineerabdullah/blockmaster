// ============================================
// BlockMaster - Achievement Service
// ============================================

export interface Achievement {
  id: string;
  name: string;
  description: string;
  emoji: string;
  target: number;
  reward: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_game', name: 'İlk Adım', description: 'İlk oyununu oyna', emoji: '🎮', target: 1, reward: 10 },
  { id: 'games_10', name: 'Hobi', description: '10 oyun oyna', emoji: '🔥', target: 10, reward: 30 },
  { id: 'games_50', name: 'Tutkun', description: '50 oyun oyna', emoji: '💯', target: 50, reward: 80 },
  { id: 'games_100', name: 'Efsane Oyuncu', description: '100 oyun oyna', emoji: '🏆', target: 100, reward: 150 },
  { id: 'score_500', name: 'Yükselen Yıldız', description: '500 puan yap', emoji: '⭐', target: 500, reward: 25 },
  { id: 'score_2000', name: 'Master', description: '2000 puan yap', emoji: '🌟', target: 2000, reward: 60 },
  { id: 'score_5000', name: 'Efsane', description: '5000 puan yap', emoji: '💫', target: 5000, reward: 120 },
  { id: 'lines_100', name: 'Temizlikçi', description: '100 satır temizle', emoji: '✨', target: 100, reward: 30 },
  { id: 'lines_500', name: 'Satır Ustası', description: '500 satır temizle', emoji: '💎', target: 500, reward: 80 },
  { id: 'lines_1000', name: 'Hat Kıran', description: '1000 satır temizle', emoji: '🏅', target: 1000, reward: 150 },
  { id: 'combo_3', name: 'Komboci', description: '3x kombo yap', emoji: '🔥', target: 3, reward: 20 },
  { id: 'combo_5', name: 'Kombo Ustası', description: '5x kombo yap', emoji: '🌈', target: 5, reward: 50 },
  { id: 'streak_7', name: 'Haftalık', description: '7 gün üst üste oyna', emoji: '📅', target: 7, reward: 50 },
  { id: 'streak_30', name: 'Aylık', description: '30 gün üst üste oyna', emoji: '🗓️', target: 30, reward: 200 },
  { id: 'coins_1000', name: 'Zengin', description: '1000 coin topla', emoji: '🪙', target: 1000, reward: 50 },
];

// ─── Progress Tracking ───
const ACH_KEY = 'blockmaster_achievements';

export interface AchievementProgress {
  unlocked: Record<string, boolean>;
  claimed: Record<string, boolean>;
}

export function loadAchievements(): AchievementProgress {
  try {
    const saved = localStorage.getItem(ACH_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return { unlocked: {}, claimed: {} };
}

export function saveAchievements(data: AchievementProgress): void {
  try {
    localStorage.setItem(ACH_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

// Check progress against player stats
export function checkAchievements(stats: {
  totalGames: number;
  bestScore: number;
  totalLinesCleared: number;
  bestCombo: number;
  streak: number;
  coins: number;
}): string[] {
  const progress = loadAchievements();
  const newlyUnlocked: string[] = [];

  const checks: Record<string, number> = {
    first_game: stats.totalGames,
    games_10: stats.totalGames,
    games_50: stats.totalGames,
    games_100: stats.totalGames,
    score_500: stats.bestScore,
    score_2000: stats.bestScore,
    score_5000: stats.bestScore,
    lines_100: stats.totalLinesCleared,
    lines_500: stats.totalLinesCleared,
    lines_1000: stats.totalLinesCleared,
    combo_3: stats.bestCombo,
    combo_5: stats.bestCombo,
    streak_7: stats.streak,
    streak_30: stats.streak,
    coins_1000: stats.coins,
  };

  for (const ach of ACHIEVEMENTS) {
    if (progress.unlocked[ach.id]) continue;
    const current = checks[ach.id] ?? 0;
    if (current >= ach.target) {
      progress.unlocked[ach.id] = true;
      newlyUnlocked.push(ach.id);
    }
  }

  if (newlyUnlocked.length > 0) {
    saveAchievements(progress);
  }

  return newlyUnlocked;
}

export function getProgress(achId: string, stats: {
  totalGames: number;
  bestScore: number;
  totalLinesCleared: number;
  bestCombo: number;
  streak: number;
  coins: number;
}): number {
  const checks: Record<string, number> = {
    first_game: stats.totalGames,
    games_10: stats.totalGames,
    games_50: stats.totalGames,
    games_100: stats.totalGames,
    score_500: stats.bestScore,
    score_2000: stats.bestScore,
    score_5000: stats.bestScore,
    lines_100: stats.totalLinesCleared,
    lines_500: stats.totalLinesCleared,
    lines_1000: stats.totalLinesCleared,
    combo_3: stats.bestCombo,
    combo_5: stats.bestCombo,
    streak_7: stats.streak,
    streak_30: stats.streak,
    coins_1000: stats.coins,
  };
  return checks[achId] ?? 0;
}
