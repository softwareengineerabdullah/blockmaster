// ============================================
// BlockMaster - Power-Up Bar (Ad-Powered)
// Custom SVG icons + Rewarded ads for each use
// ============================================

import { useState } from 'react';
import { useGame } from '../store/GameContext';
import type { PowerUpType } from '../game/powerups';
import { AdMobService } from '../services/AdMobService';
import { sounds } from '../game/sounds';
import './PowerUpBar.css';

// ═══ Custom SVG Power-Up Icons ═══

function BombIcon({ size = 32, active = false }: { size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      {/* Fuse spark */}
      <circle cx="33" cy="6" r="3.5" fill={active ? '#FF4500' : '#ff6b35'}>
        <animate attributeName="r" values="3;4.5;3" dur="0.6s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="1;0.5;1" dur="0.6s" repeatCount="indefinite"/>
      </circle>
      <circle cx="35" cy="4" r="2" fill="#FFD700" opacity="0.7">
        <animate attributeName="opacity" values="0.7;0.2;0.7" dur="0.5s" repeatCount="indefinite"/>
      </circle>
      {/* Fuse */}
      <path d="M30 12 Q33 8 33 6" stroke="#888" strokeWidth="2" strokeLinecap="round" fill="none"/>
      {/* Bomb body */}
      <circle cx="24" cy="28" r="15" fill={active ? '#1a1a2e' : '#2a2a3e'}/>
      <circle cx="24" cy="28" r="15" fill="none" stroke={active ? '#ff6b35' : '#555'} strokeWidth="2"/>
      {/* Highlight */}
      <ellipse cx="18" cy="22" rx="5" ry="4" fill="rgba(255,255,255,0.08)" transform="rotate(-20 18 22)"/>
      {/* Explosion lines */}
      <path d="M10 14 L14 18" stroke={active ? '#ff6b35' : '#666'} strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
      <path d="M38 14 L34 18" stroke={active ? '#ff6b35' : '#666'} strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
      <path d="M24 8 L24 13" stroke={active ? '#ff6b35' : '#666'} strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
      {/* 3x3 text */}
      <text x="24" y="32" textAnchor="middle" fill={active ? '#ff6b35' : '#aaa'} fontSize="10" fontWeight="bold" fontFamily="sans-serif">3×3</text>
    </svg>
  );
}

function LightningIcon({ size = 32, active = false }: { size?: number; active?: boolean }) {
  const mainColor = active ? '#FFD700' : '#a78bfa';
  const glowColor = active ? '#FFA500' : '#7c5cfc';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      {/* Glow effect */}
      <defs>
        <filter id="lightning-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      {/* Main bolt */}
      <polygon
        points="28,2 12,24 22,24 16,46 36,20 25,20 31,2"
        fill={mainColor}
        stroke={glowColor}
        strokeWidth="1.5"
        filter={active ? 'url(#lightning-glow)' : undefined}
      />
      {/* Inner highlight */}
      <polygon
        points="27,6 16,23 22,23 18,40 32,22 25.5,22 29,6"
        fill="rgba(255,255,255,0.25)"
      />
      {/* Energy sparks */}
      {active && (
        <>
          <circle cx="10" cy="18" r="1.5" fill={mainColor} opacity="0.6">
            <animate attributeName="opacity" values="0.6;0;0.6" dur="0.8s" repeatCount="indefinite"/>
          </circle>
          <circle cx="38" cy="28" r="1.5" fill={mainColor} opacity="0.6">
            <animate attributeName="opacity" values="0;0.6;0" dur="0.8s" repeatCount="indefinite"/>
          </circle>
        </>
      )}
    </svg>
  );
}

function UndoIcon({ size = 32, active = false }: { size?: number; active?: boolean }) {
  const mainColor = active ? '#4ade80' : '#888';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      {/* Circular arrow */}
      <path
        d="M14 18 A14 14 0 1 1 14 34"
        stroke={mainColor}
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Arrow head */}
      <polygon
        points="8,14 14,18 8,22"
        fill={mainColor}
      />
      {/* Clock-like center dot */}
      <circle cx="26" cy="26" r="3" fill={mainColor} opacity="0.3"/>
      <circle cx="26" cy="26" r="1.5" fill={mainColor} opacity="0.6"/>
      {/* Time indicator lines */}
      <line x1="26" y1="20" x2="26" y2="23" stroke={mainColor} strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
      <line x1="26" y1="26" x2="30" y2="26" stroke={mainColor} strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
    </svg>
  );
}

function RainbowIcon({ size = 32, active = false }: { size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      {/* Rainbow arcs */}
      <path d="M6 38 A18 18 0 0 1 42 38" stroke={active ? '#ef4444' : '#555'} strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M10 38 A14 14 0 0 1 38 38" stroke={active ? '#f97316' : '#444'} strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M14 38 A10 10 0 0 1 34 38" stroke={active ? '#facc15' : '#3a3a3a'} strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M18 38 A6 6 0 0 1 30 38" stroke={active ? '#4ade80' : '#333'} strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M22 38 A2 2 0 0 1 26 38" stroke={active ? '#60a5fa' : '#2a2a2a'} strokeWidth="3" fill="none" strokeLinecap="round"/>
      {/* Sparkles when active */}
      {active && (
        <>
          <circle cx="8" cy="30" r="1.5" fill="#FFD700">
            <animate attributeName="opacity" values="1;0.3;1" dur="0.7s" repeatCount="indefinite"/>
          </circle>
          <circle cx="40" cy="30" r="1.5" fill="#FFD700">
            <animate attributeName="opacity" values="0.3;1;0.3" dur="0.7s" repeatCount="indefinite"/>
          </circle>
        </>
      )}
    </svg>
  );
}

// ═══ Power-Up Button ═══

const POWER_UP_CONFIG: { type: PowerUpType; name: string; desc: string }[] = [
  { type: 'bomb', name: 'Bomba', desc: '3×3 alanı temizler' },
  { type: 'rainbow', name: 'Gökkuşağı', desc: 'Satır temizler' },
  { type: 'lightning', name: 'Yıldırım', desc: 'Satır + sütun temizler' },
  { type: 'undo', name: 'Geri Al', desc: 'Son hamleyi geri alır' },
];

function PowerUpIcon({ type, size = 30, active = false }: { type: PowerUpType; size?: number; active?: boolean }) {
  switch (type) {
    case 'bomb': return <BombIcon size={size} active={active} />;
    case 'lightning': return <LightningIcon size={size} active={active} />;
    case 'undo': return <UndoIcon size={size} active={active} />;
    case 'rainbow': return <RainbowIcon size={size} active={active} />;
    default: return null;
  }
}

// ═══ Main Component ═══

export default function PowerUpBar() {
  const { state, selectPowerUp, grantPowerUp } = useGame();
  const { activePowerUp } = state;
  const [loadingPowerUp, setLoadingPowerUp] = useState<PowerUpType | null>(null);

  const handlePowerUpClick = async (type: PowerUpType) => {
    if (loadingPowerUp) return;

    // If already active, deselect
    if (activePowerUp === type) {
      selectPowerUp(null);
      return;
    }

    // If player has the power-up in inventory, use it directly
    const count = state.player.powerUps[type] || 0;
    if (count > 0) {
      sounds.select();
      selectPowerUp(type);
      return;
    }

    // Otherwise, watch a rewarded ad to earn one
    setLoadingPowerUp(type);
    const adService = AdMobService.getInstance();
    const adShown = await adService.showRewardedAd();

    if (adShown) {
      sounds.reward();
      grantPowerUp(type);
      selectPowerUp(type);
    }
    setLoadingPowerUp(null);
  };

  // Removed 'ice' since it's redundant with rainbow
  const visiblePowerUps = POWER_UP_CONFIG.filter(pu => pu.type !== 'ice');

  return (
    <div className="powerup-bar-v2">
      {visiblePowerUps.map(pu => {
        const count = state.player.powerUps[pu.type] || 0;
        const isActive = activePowerUp === pu.type;
        const isLoading = loadingPowerUp === pu.type;

        return (
          <button
            key={pu.type}
            className={`pu-btn-v2 ${isActive ? 'active' : ''} ${isLoading ? 'loading' : ''}`}
            onClick={() => handlePowerUpClick(pu.type)}
            disabled={isLoading}
            title={`${pu.name}: ${pu.desc}`}
          >
            <div className="pu-icon-wrap">
              <PowerUpIcon type={pu.type} size={28} active={isActive} />
              {count > 0 && <span className="pu-count-badge">{count}</span>}
              {count === 0 && !isLoading && (
                <span className="pu-ad-badge">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                    <polygon points="8,4 20,12 8,20" fill="#FFD700"/>
                  </svg>
                </span>
              )}
              {isLoading && <span className="pu-loading-badge">⏳</span>}
            </div>
            <span className="pu-name-v2">{pu.name}</span>
          </button>
        );
      })}
    </div>
  );
}

