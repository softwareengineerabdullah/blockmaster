// ============================================
// BlockMaster - Sound Effects System
// ============================================

class SoundEngine {
  private audioCtx: AudioContext | null = null;
  private enabled = true;
  private vibrationEnabled = true;

  private getCtx(): AudioContext {
    if (!this.audioCtx) {
      this.audioCtx = new AudioContext();
    }
    return this.audioCtx;
  }

  setEnabled(on: boolean) { this.enabled = on; }
  isEnabled() { return this.enabled; }
  setVibration(on: boolean) { this.vibrationEnabled = on; }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.15) {
    if (!this.enabled) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch (_e) {
      // Audio not available
    }
  }

  private vibrate(pattern: number | number[]) {
    if (this.vibrationEnabled && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }

  // Block selected
  select() {
    this.playTone(600, 0.08, 'sine', 0.1);
    this.vibrate(10);
  }

  // Block placed
  place() {
    this.playTone(440, 0.1, 'sine', 0.12);
    this.playTone(660, 0.12, 'sine', 0.1);
    this.vibrate(15);
  }

  // Line cleared
  clear(linesCount: number) {
    const baseFreq = 523;
    for (let i = 0; i < Math.min(linesCount, 4); i++) {
      setTimeout(() => {
        this.playTone(baseFreq + i * 100, 0.2, 'triangle', 0.12);
      }, i * 80);
    }
    this.vibrate(linesCount > 2 ? [20, 30, 20] : 20);
  }

  // Combo sound
  combo(level: number) {
    const baseFreq = 600 + level * 80;
    this.playTone(baseFreq, 0.15, 'square', 0.08);
    setTimeout(() => this.playTone(baseFreq + 200, 0.2, 'square', 0.06), 80);
    this.vibrate([10, 20, 10]);
  }

  // Fever mode activated
  fever() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.2, 'triangle', 0.1), i * 60);
    });
    this.vibrate([30, 40, 30, 40, 30]);
  }

  // Game over
  gameOver() {
    const notes = [400, 350, 300, 250];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.3, 'sawtooth', 0.06), i * 150);
    });
    this.vibrate([50, 100, 50]);
  }

  // Special block used
  special() {
    this.playTone(800, 0.1, 'sine', 0.1);
    this.playTone(1000, 0.15, 'sine', 0.08);
    this.playTone(1200, 0.2, 'sine', 0.06);
    this.vibrate([20, 30, 20, 30]);
  }

  // Button click
  click() {
    this.playTone(500, 0.05, 'sine', 0.08);
    this.vibrate(5);
  }

  // Reward / Wheel spin
  reward() {
    const notes = [523, 659, 784, 880, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.15, 'sine', 0.1), i * 70);
    });
    this.vibrate([15, 20, 15, 20, 15, 20]);
  }

  // Error / invalid placement
  error() {
    this.playTone(200, 0.15, 'square', 0.06);
    this.vibrate(30);
  }
}

export const sounds = new SoundEngine();
