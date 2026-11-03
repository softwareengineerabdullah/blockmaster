// ============================================
// BlockMaster - Privacy Policy Screen
// ============================================

import { useGame } from '../store/GameContext';
import { sounds } from '../game/sounds';

export default function PrivacyPolicy() {
  const { goToMenu } = useGame();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100dvh',
      background: '#06060f',
      color: 'rgba(255,255,255,0.8)',
      overflow: 'auto',
      WebkitOverflowScrolling: 'touch',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        padding: '12px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        flexShrink: 0,
      }}>
        <button
          onClick={() => { sounds.click(); goToMenu(); }}
          style={{
            background: 'none',
            border: 'none',
            color: 'rgba(255,255,255,0.6)',
            fontSize: '1.2rem',
            cursor: 'pointer',
            padding: '4px 8px',
          }}
        >←</button>
        <h2 style={{
          margin: 0,
          fontSize: '1rem',
          fontWeight: 700,
          color: 'rgba(255,255,255,0.9)',
          marginLeft: '8px',
        }}>Gizlilik Politikası</h2>
      </div>

      <div style={{
        padding: '20px 16px',
        fontSize: '0.8rem',
        lineHeight: 1.6,
        color: 'rgba(255,255,255,0.6)',
        paddingBottom: 'env(safe-area-inset-bottom, 20px)',
      }}>
        <p><strong style={{ color: 'rgba(255,255,255,0.9)' }}>BlockMaster — Gizlilik Politikası</strong></p>
        <p>Son güncelleme: Mart 2026</p>

        <p><strong>Toplanan Veriler</strong></p>
        <p>
          BlockMaster ("Uygulama") kullanıcıların kişisel bilgilerini toplamaz.
          Oyun ilerlemeniz (skor, coin, ayarlar) yalnızca cihazınızda yerel olarak
          (localStorage) saklanır ve sunucularımıza gönderilmez.
        </p>

        <p><strong>Reklam Hizmetleri</strong></p>
        <p>
          Uygulama, Google AdMob reklam hizmeti kullanır. AdMob, reklam kişiselleştirme
          amacıyla cihaz tanımlayıcıları ve kullanım verisi toplayabilir. Bu veriler
          Google'ın gizlilik politikasına tabidir:
          <br />
          <a href="https://policies.google.com/privacy" style={{ color: '#00d4ff' }}>
            https://policies.google.com/privacy
          </a>
        </p>

        <p><strong>Çocukların Gizliliği</strong></p>
        <p>
          Uygulama 13 yaş altı çocuklardan bilerek kişisel bilgi toplamaz.
        </p>

        <p><strong>Değişiklikler</strong></p>
        <p>
          Bu gizlilik politikası zaman zaman güncellenebilir. Güncellemeler
          uygulama içinde yayınlanacaktır.
        </p>

        <p><strong>İletişim</strong></p>
        <p>
          Sorularınız için: <span style={{ color: '#00d4ff' }}>tolakstudio@gmail.com</span>
        </p>

        <p style={{ marginTop: '20px', fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)' }}>
          TOLAK STUDIO © 2026
        </p>
      </div>
    </div>
  );
}
