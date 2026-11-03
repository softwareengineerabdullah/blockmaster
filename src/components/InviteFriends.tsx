// ============================================
// BlockMaster - Invite Friends Screen
// ============================================

import { useState } from 'react';
import { useGame } from '../store/GameContext';
import { loadReferralData, applyReferralCode, shareInvite } from '../services/ReferralService';
import { sounds } from '../game/sounds';
import './InviteFriends.css';

export default function InviteFriends() {
  const { goToMenu, addCoins } = useGame();
  const [referral] = useState(() => loadReferralData());
  const [inputCode, setInputCode] = useState('');
  const [message, setMessage] = useState<{ text: string; success: boolean } | null>(null);

  const handleApplyCode = () => {
    if (!inputCode.trim()) return;
    sounds.click();
    const result = applyReferralCode(inputCode.trim());
    setMessage({ text: result.message, success: result.success });
    if (result.success) {
      addCoins(50);
      sounds.reward();
    }
    setInputCode('');
  };

  const handleShare = () => {
    sounds.click();
    shareInvite(referral.myCode);
  };

  return (
    <div className="invite-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => { sounds.click(); goToMenu(); }}>←</button>
        <h2 className="page-title">🎁 Arkadaşını Davet Et</h2>
      </div>

      {/* Own referral code */}
      <div className="invite-section">
        <div className="section-title">Senin Davet Kodun</div>
        <div className="referral-code-card">
          <div className="referral-code">{referral.myCode}</div>
          <div className="referral-code-sub">Bu kodu arkadaşlarınla paylaş!</div>
        </div>

        <button className="invite-share-btn" onClick={handleShare}>
          📤 Paylaş
        </button>

        <div className="invite-reward-info">
          Her başarılı davet = <span className="highlight">+50 🪙</span> ikimize de!
        </div>
      </div>

      {/* Stats */}
      <div className="invite-section">
        <div className="invite-stats">
          <div className="invite-stat">
            <div className="invite-stat-value">{referral.inviteCount}</div>
            <div className="invite-stat-label">Davet Edilen</div>
          </div>
          <div className="invite-stat">
            <div className="invite-stat-value">{referral.coinsEarned} 🪙</div>
            <div className="invite-stat-label">Kazanılan</div>
          </div>
        </div>
      </div>

      {/* Enter code */}
      <div className="invite-section">
        <div className="section-title">Davet Kodu Gir</div>
        {!referral.usedCode ? (
          <div className="invite-input-row">
            <input
              type="text"
              className="invite-input"
              placeholder="6 haneli kod"
              maxLength={6}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            />
            <button className="invite-apply-btn" onClick={handleApplyCode}>
              Uygula
            </button>
          </div>
        ) : (
          <div className="invite-used-code">
            ✅ Kod kullanıldı: <strong>{referral.usedCode}</strong>
          </div>
        )}

        {message && (
          <div className={`invite-message ${message.success ? 'success' : 'error'}`}>
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
}
