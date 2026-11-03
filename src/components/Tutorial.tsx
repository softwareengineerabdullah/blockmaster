// ============================================
// BlockMaster - Tutorial Overlay
// ============================================

import { useState, useEffect } from 'react';
import './Tutorial.css';

const TUTORIAL_KEY = 'blockmaster_tutorial_done';

interface TutorialStep {
  title: string;
  text: string;
  icon: string;
}

const STEPS: TutorialStep[] = [
  {
    title: 'Hoş geldin! 🎮',
    text: 'Blokları grid\'e yerleştirerek satır ve sütunları tamamla.',
    icon: '🧩',
  },
  {
    title: 'Sürükle & Bırak',
    text: 'Alttaki blokların birine dokun ve parmağını grid\'e sürükle. Parmağını kaldırınca blok yerleşir.',
    icon: '👆',
  },
  {
    title: 'Satır Temizle ✨',
    text: 'Bir satır veya sütun tamamen dolduğunda otomatik temizlenir ve puan kazanırsın!',
    icon: '💥',
  },
  {
    title: 'Renk Kombosu 🌈',
    text: 'Aynı renkte 4+ bloğu yan yana getirirsen özel bir patlama olur ve bonus puan kazanırsın!',
    icon: '🎯',
  },
  {
    title: 'Buz Hücreleri 🧊',
    text: 'Oyun ilerledikçe buz hücreleri çıkar. Bunları temizlemek için 2 kez satır/sütun tamamlaman gerekir.',
    icon: '❄️',
  },
  {
    title: 'Taş Engeller 🪨',
    text: 'Taş bloklar yıkılmaz! Üzerlerine blok koyamazsın. Onların etrafında strateji kur.',
    icon: '🧱',
  },
];

export default function Tutorial() {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const done = localStorage.getItem(TUTORIAL_KEY);
    if (!done) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      localStorage.setItem(TUTORIAL_KEY, 'true');
      setVisible(false);
    } else {
      setStep(s => s + 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem(TUTORIAL_KEY, 'true');
    setVisible(false);
  };

  return (
    <div className="tutorial-overlay" onClick={handleNext}>
      <div className="tutorial-card" onClick={(e) => e.stopPropagation()}>
        <div className="tutorial-icon">{current.icon}</div>
        <h3 className="tutorial-title">{current.title}</h3>
        <p className="tutorial-text">{current.text}</p>

        <div className="tutorial-dots">
          {STEPS.map((_, i) => (
            <div key={i} className={`tutorial-dot ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`} />
          ))}
        </div>

        <div className="tutorial-actions">
          {!isLast && (
            <button className="tutorial-skip" onClick={handleSkip}>Atla</button>
          )}
          <button className="tutorial-next" onClick={handleNext}>
            {isLast ? 'Başla! 🚀' : 'İleri →'}
          </button>
        </div>
      </div>
    </div>
  );
}
