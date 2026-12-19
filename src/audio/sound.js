/**
 * Sintetizador de efeitos sonoros educativos com Web Audio API (zero arquivos externos).
 */
class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, startOffset, duration, type = 'sine', volume = 0.12, slideTo = null) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSignOpen() {
    this._tone(523.25, 0, 0.14, 'triangle', 0.1);
    this._tone(659.25, 0.08, 0.18, 'triangle', 0.1);
  }

  playChallengeOpen() {
    this._tone(440, 0, 0.12, 'sine', 0.1);
    this._tone(554.37, 0.09, 0.12, 'sine', 0.1);
    this._tone(659.25, 0.18, 0.2, 'sine', 0.11);
  }

  playCorrect() {
    this._tone(523.25, 0, 0.12, 'triangle', 0.13);
    this._tone(659.25, 0.1, 0.12, 'triangle', 0.13);
    this._tone(783.99, 0.2, 0.14, 'triangle', 0.14);
    this._tone(1046.5, 0.32, 0.32, 'sine', 0.15);
  }

  playWrong() {
    this._tone(330, 0, 0.16, 'sine', 0.09, 280);
    this._tone(277.18, 0.15, 0.24, 'sine', 0.09, 246.94);
  }

  playTrackStart() {
    this._tone(587.33, 0, 0.1, 'square', 0.06);
    this._tone(880, 0.11, 0.22, 'triangle', 0.11);
  }

  playTrackFinish() {
    this._tone(587.33, 0, 0.1, 'triangle', 0.12);
    this._tone(739.99, 0.09, 0.1, 'triangle', 0.12);
    this._tone(880, 0.18, 0.14, 'triangle', 0.13);
    this._tone(1174.66, 0.3, 0.35, 'sine', 0.14);
  }

  playJump() {
    this._tone(280, 0, 0.14, 'sine', 0.08, 520);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.54, 0.68];
    notes.forEach((n, i) => this._tone(n, times[i], 0.28, 'triangle', 0.14));
  }
}

export const sound = new SoundManager();
