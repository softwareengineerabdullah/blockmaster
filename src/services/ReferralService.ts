// ============================================
// BlockMaster - Referral & Share Service
// ============================================

// ─── Referral Code ───
const REFERRAL_KEY = 'blockmaster_referral';

interface ReferralData {
  myCode: string;
  usedCode: string | null;
  inviteCount: number;
  coinsEarned: number;
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function loadReferralData(): ReferralData {
  try {
    const saved = localStorage.getItem(REFERRAL_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  const data: ReferralData = {
    myCode: generateCode(),
    usedCode: null,
    inviteCount: 0,
    coinsEarned: 0,
  };
  saveReferralData(data);
  return data;
}

export function saveReferralData(data: ReferralData): void {
  try {
    localStorage.setItem(REFERRAL_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

export function applyReferralCode(code: string): { success: boolean; message: string } {
  const data = loadReferralData();

  if (data.usedCode) {
    return { success: false, message: 'Zaten bir davet kodu kullandın!' };
  }

  if (code.toUpperCase() === data.myCode) {
    return { success: false, message: 'Kendi kodunu kullanamazsın!' };
  }

  if (code.length !== 6) {
    return { success: false, message: 'Geçersiz kod!' };
  }

  data.usedCode = code.toUpperCase();
  saveReferralData(data);

  return { success: true, message: '50 coin kazandın! 🎉' };
}

// ─── Share Functions ───

export async function shareInvite(referralCode: string): Promise<void> {
  const msg = `🧩 BlockMaster'da beni yen! Davet kodum: ${referralCode}\n\nHemen indir ve oyna! 🎮`;

  try {
    // Try Capacitor Share first
    const { Share } = await import('@capacitor/share');
    await Share.share({
      title: 'BlockMaster',
      text: msg,
      dialogTitle: 'Arkadaşını Davet Et',
    });
  } catch {
    // Fallback to Web Share API
    try {
      if (navigator.share) {
        await navigator.share({ title: 'BlockMaster', text: msg });
      } else {
        await navigator.clipboard.writeText(msg);
      }
    } catch { /* user cancelled */ }
  }
}

export async function shareScore(score: number, bestScore: number): Promise<void> {
  const msg = `🏆 BlockMaster'da ${score.toLocaleString()} puan yaptım!\n🔥 En iyi: ${bestScore.toLocaleString()}\n\nSen kaç yapabilirsin? 🎮`;

  try {
    const { Share } = await import('@capacitor/share');
    await Share.share({
      title: 'BlockMaster Skor',
      text: msg,
      dialogTitle: 'Skoru Paylaş',
    });
  } catch {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'BlockMaster Skor', text: msg });
      } else {
        await navigator.clipboard.writeText(msg);
      }
    } catch { /* user cancelled */ }
  }
}
