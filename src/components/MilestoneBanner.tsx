// ============================================
// BlockMaster - Score Milestone & Game Tips
// ============================================

import { useState, useEffect, useRef } from 'react';
import { useGame } from '../store/GameContext';
import './MilestoneBanner.css';

// ─── Score Milestones ───
interface Milestone {
  score: number;
  text: string;
  sub: string;
  color: string;
}

const MILESTONES: Milestone[] = [
  { score: 50, text: 'İYİ BAŞLANGIÇ! 👊', sub: 'Devam et!', color: '#4ade80' },
  { score: 150, text: 'HARİKA! 🔥', sub: 'Yolun yarısı!', color: '#facc15' },
  { score: 300, text: 'MÜKEMMELSİN! ⚡', sub: 'Durma!', color: '#00d4ff' },
  { score: 500, text: 'EFSANE! 💎', sub: 'Buz hücreleri geliyor!', color: '#a78bfa' },
  { score: 750, text: 'İNANILMAZ! 🌟', sub: 'Rekor yolunda!', color: '#ff5ca8' },
  { score: 1000, text: 'SÜPER STAR! ⭐', sub: '1000 puan!', color: '#f97316' },
  { score: 1500, text: 'CANAVAR! 🐉', sub: 'Durdurulamıyorsun!', color: '#f43f5e' },
  { score: 2000, text: 'EFSANE! 👑', sub: '2000+ puan!', color: '#facc15' },
  { score: 3000, text: 'TANRISAL! 🏆', sub: 'İnanılmaz!', color: '#00d4ff' },
  { score: 5000, text: 'DÜNYA REKORU! 🌍', sub: 'Efsanesin!', color: '#a78bfa' },
];

export default function MilestoneBanner() {
  const { state } = useGame();
  const { score } = state;
  const [banner, setBanner] = useState<Milestone | null>(null);
  const shownMilestones = useRef(new Set<number>());

  useEffect(() => {
    for (const m of MILESTONES) {
      if (score >= m.score && !shownMilestones.current.has(m.score)) {
        shownMilestones.current.add(m.score);
        setBanner(m);
        const timer = setTimeout(() => setBanner(null), 2000);
        return () => clearTimeout(timer);
      }
    }
  }, [score]);

  if (!banner) return null;

  return (
    <div className="milestone-overlay">
      <div className="milestone-banner" style={{ '--m-color': banner.color } as React.CSSProperties}>
        <div className="milestone-text">{banner.text}</div>
        <div className="milestone-sub">{banner.sub}</div>
      </div>
    </div>
  );
}

// ─── Contextual Game Tips ───
const TIP_KEY = 'blockmaster_tips_shown';

interface Tip {
  id: string;
  trigger: (state: ReturnType<typeof useGame>['state']) => boolean;
  text: string;
}

const TIPS: Tip[] = [
  {
    id: 'first_clear',
    trigger: (s) => s.totalLinesCleared === 1,
    text: '🎉 İlk satırını temizledin! Satır ve sütunları tamamen doldurarak temizle.',
  },
  {
    id: 'combo_explain',
    trigger: (s) => s.combo === 2,
    text: '🔥 Kombo! Arka arkaya satır temizlersen kombo yaparsın, daha çok puan!',
  },
  {
    id: 'fever_explain',
    trigger: (s) => s.feverMode && s.showFeverBanner,
    text: '⚡ FEVER MODU! 3+ kombo = 3x puan çarpanı! Devam et!',
  },
  {
    id: 'ice_explain',
    trigger: (s) => {
      for (const row of s.grid) {
        for (const cell of row) {
          if (cell.type === 'ice' && !cell.filled) return true;
        }
      }
      return false;
    },
    text: '🧊 Buz hücresi! Bu hücreleri temizlemek için 2 kez satır/sütun tamamla.',
  },
  {
    id: 'stone_explain',
    trigger: (s) => {
      for (const row of s.grid) {
        for (const cell of row) {
          if (cell.type === 'stone') return true;
        }
      }
      return false;
    },
    text: '🪨 Taş engel! Üzerine blok koyamazsın. Etrafından stratejik oyna.',
  },
];

export function GameTips() {
  const { state } = useGame();
  const [tip, setTip] = useState<string | null>(null);
  const shownTips = useRef<Set<string>>(new Set());

  // Load shown tips from storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(TIP_KEY);
      if (saved) shownTips.current = new Set(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    for (const t of TIPS) {
      if (shownTips.current.has(t.id)) continue;
      if (t.trigger(state)) {
        shownTips.current.add(t.id);
        try {
          localStorage.setItem(TIP_KEY, JSON.stringify([...shownTips.current]));
        } catch { /* ignore */ }
        setTip(t.text);
        const timer = setTimeout(() => setTip(null), 3500);
        return () => clearTimeout(timer);
      }
    }
  }, [state]);

  if (!tip) return null;

  return (
    <div className="game-tip">
      <div className="game-tip-text">{tip}</div>
    </div>
  );
}
