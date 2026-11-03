// ============================================
// BlockMaster - Daily Login Streak Service
// 7-day calendar with escalating rewards
// ============================================

const STREAK_KEY = 'blockmaster_daily_streak';

export interface StreakData {
  lastClaimDate: string;    // YYYY-MM-DD
  currentDay: number;       // 1-7
  totalClaimed: number;
}

// Rewards for each day of the streak
export const STREAK_REWARDS = [
  { day: 1, coins: 10, label: '10 🪙' },
  { day: 2, coins: 15, label: '15 🪙' },
  { day: 3, coins: 20, label: '20 🪙' },
  { day: 4, coins: 30, label: '30 🪙' },
  { day: 5, coins: 40, label: '40 🪙' },
  { day: 6, coins: 50, label: '50 🪙' },
  { day: 7, coins: 100, label: '100 🪙 👑' },
];

function getToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function loadStreak(): StreakData {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { lastClaimDate: '', currentDay: 0, totalClaimed: 0 };
}

export function saveStreak(data: StreakData): void {
  localStorage.setItem(STREAK_KEY, JSON.stringify(data));
}

/** Check if user can claim today's reward */
export function canClaimToday(): boolean {
  const streak = loadStreak();
  return streak.lastClaimDate !== getToday();
}

/** Claim today's reward. Returns coins earned (or 0 if already claimed) */
export function claimDailyReward(multiplier: number = 1): { coins: number; newDay: number } {
  const streak = loadStreak();

  if (streak.lastClaimDate === getToday()) {
    return { coins: 0, newDay: streak.currentDay };
  }

  // Check if streak continues (claimed yesterday) or resets
  let newDay: number;
  if (streak.lastClaimDate === getYesterday() && streak.currentDay < 7) {
    newDay = streak.currentDay + 1;
  } else if (streak.currentDay >= 7) {
    newDay = 1; // Reset after day 7
  } else if (streak.lastClaimDate === '') {
    newDay = 1; // First time
  } else {
    newDay = 1; // Streak broken — reset
  }

  const reward = STREAK_REWARDS[newDay - 1];
  const coins = Math.floor(reward.coins * multiplier);

  saveStreak({
    lastClaimDate: getToday(),
    currentDay: newDay,
    totalClaimed: streak.totalClaimed + 1,
  });

  return { coins, newDay };
}
