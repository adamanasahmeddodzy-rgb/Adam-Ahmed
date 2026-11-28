class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  setMuted(mute: boolean) {
    this.muted = mute;
  }

  getMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 0.05, 'triangle', 0.04);
  }

  playClueCollect() {
    this.playTone(587.33, 0.14, 'triangle', 0.07, 0);
    this.playTone(880, 0.24, 'sine', 0.06, 0.08);
  }

  playUvScan() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.22);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.27);
  }

  playContradiction() {
    // Dramatic noir chord + chime
    this.playTone(196, 0.35, 'sawtooth', 0.05, 0);
    this.playTone(293.66, 0.35, 'triangle', 0.06, 0.03);
    this.playTone(587.33, 0.45, 'sine', 0.08, 0.08);
  }

  playPenalty() {
    this.playTone(175, 0.18, 'sawtooth', 0.06, 0);
    this.playTone(138, 0.28, 'triangle', 0.06, 0.1);
  }

  playVictory() {
    this.playTone(440, 0.16, 'triangle', 0.07, 0);
    this.playTone(554.37, 0.16, 'triangle', 0.07, 0.11);
    this.playTone(659.25, 0.22, 'triangle', 0.08, 0.22);
    this.playTone(880, 0.45, 'sine', 0.08, 0.34);
  }

  playDefeat() {
    this.playTone(311.13, 0.22, 'triangle', 0.06, 0);
    this.playTone(277.18, 0.24, 'triangle', 0.06, 0.18);
    this.playTone(220, 0.48, 'sine', 0.07, 0.36);
  }
}

export const soundFX = new SoundManager();
