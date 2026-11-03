// ============================================
// BlockMaster - Full Screen Settings Page
// ============================================

import { useGame } from '../store/GameContext';
import { sounds } from '../game/sounds';
import './Settings.css';

export default function Settings() {
  const { state, updateSettings, goToMenu, navigate } = useGame();
  const { player } = state;
  const { settings } = player;

  return (
    <div className="settings-page">
      <div className="page-header">
        <button className="back-btn" onClick={() => { sounds.click(); goToMenu(); }}>
          ←
        </button>
        <h2 className="page-title">⚙️ Ayarlar</h2>
      </div>

      {/* Preferences */}
      <div className="settings-section">
        <div className="section-title">Tercihler</div>

        <div className="setting-row">
          <div className="setting-left">
            <div className="setting-icon">🔊</div>
            <div className="setting-text">
              <div className="setting-name">Ses Efektleri</div>
              <div className="setting-desc">Oyun içi sesler</div>
            </div>
          </div>
          <button
            className={`toggle-switch ${settings.sound ? 'on' : ''}`}
            onClick={() => updateSettings({ sound: !settings.sound })}
          />
        </div>

        <div className="setting-row">
          <div className="setting-left">
            <div className="setting-icon">📳</div>
            <div className="setting-text">
              <div className="setting-name">Titreşim</div>
              <div className="setting-desc">Dokunsal geri bildirim</div>
            </div>
          </div>
          <button
            className={`toggle-switch ${settings.vibration ? 'on' : ''}`}
            onClick={() => updateSettings({ vibration: !settings.vibration })}
          />
        </div>
      </div>

      {/* Statistics */}
      <div className="settings-section">
        <div className="section-title">İstatistikler</div>

        <div className="stats-grid-full">
          <div className="stat-card">
            <div className="stat-icon">🎮</div>
            <div className="stat-number">{player.totalGames}</div>
            <div className="stat-name">Toplam Oyun</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🏆</div>
            <div className="stat-number">{player.bestScore.toLocaleString()}</div>
            <div className="stat-name">En İyi Skor</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✨</div>
            <div className="stat-number">{player.totalLinesCleared}</div>
            <div className="stat-name">Satır Temizlenen</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⚡</div>
            <div className="stat-number">×{player.bestCombo}</div>
            <div className="stat-name">En İyi Kombo</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🔥</div>
            <div className="stat-number">{player.streak}</div>
            <div className="stat-name">Gün Streak</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🪙</div>
            <div className="stat-number">{player.coins}</div>
            <div className="stat-name">Toplam Coin</div>
          </div>
        </div>
      </div>

      {/* More Options */}
      <div className="settings-section">
        <div className="section-title">Diğer</div>

        <div className="setting-row" onClick={() => navigate('privacy')} style={{ cursor: 'pointer' }}>
          <div className="setting-left">
            <div className="setting-icon">📜</div>
            <div className="setting-text">
              <div className="setting-name">Gizlilik Politikası</div>
              <div className="setting-desc">Veri kullanım bilgileri</div>
            </div>
          </div>
          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '1.2rem' }}>→</span>
        </div>

        <div className="setting-row" onClick={() => {
          localStorage.removeItem('blockmaster_tutorial_done');
          localStorage.removeItem('blockmaster_tips_shown');
          sounds.click();
          alert('Tutorial sıfırlandı! Bir sonraki oyunda tekrar gösterilecek.');
        }} style={{ cursor: 'pointer' }}>
          <div className="setting-left">
            <div className="setting-icon">📚</div>
            <div className="setting-text">
              <div className="setting-name">Öğreticiyi Sıfırla</div>
              <div className="setting-desc">Oyun içi ipuçlarını tekrar göster</div>
            </div>
          </div>
        </div>
      </div>

      {/* App Info */}
      <div className="settings-section" style={{ textAlign: 'center', paddingTop: '16px' }}>
        <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.25)', letterSpacing: '1px' }}>
          BLOCKMASTER v1.0.0
        </div>
        <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.15)', marginTop: '4px' }}>
          TOLAK STUDIO © 2026
        </div>
      </div>
    </div>
  );
}
