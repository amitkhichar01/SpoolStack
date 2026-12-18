class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPick(): void {
    this.tone(360, 0.07, 'triangle', 0.07, 0, 520);
  }

  playDrop(): void {
    this.tone(240, 0.09, 'triangle', 0.1, 0, 140);
    this.tone(520, 0.04, 'sine', 0.04, 0.015, 320);
  }

  playError(): void {
    this.tone(170, 0.12, 'sawtooth', 0.05, 0, 130);
  }

  playColumnComplete(): void {
    this.tone(523.25, 0.14, 'sine', 0.08, 0);
    this.tone(659.25, 0.16, 'sine', 0.08, 0.07);
    this.tone(783.99, 0.22, 'sine', 0.09, 0.14);
  }

  playTick(): void {
    this.tone(880, 0.035, 'sine', 0.035, 0);
  }

  playWin(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.26, 'triangle', 0.1, idx * 0.09);
    });
  }

  playLose(): void {
    this.tone(310, 0.2, 'sawtooth', 0.06, 0, 220);
    this.tone(220, 0.35, 'sawtooth', 0.06, 0.18, 130);
  }
}

export const sfx = new SoundEffects();
