/**
 * Lightweight procedural Web Audio synthesizer for Chronicle Clepsydra.
 * Zero external assets required; unlocks automatically on first user gesture.
 */
export class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  playJump(): void {
    this.tone(240, 420, 0.11, 'triangle', 0.08);
  }

  playSealCollect(): void {
    this.tone(587.33, 587.33, 0.16, 'sine', 0.1, 0);
    this.tone(880, 880, 0.24, 'sine', 0.09, 0.06);
  }

  playRingClick(): void {
    this.tone(320, 180, 0.045, 'square', 0.04);
  }

  playRingAlign(): void {
    this.tone(440, 440, 0.35, 'sine', 0.09, 0);
    this.tone(554.37, 554.37, 0.38, 'sine', 0.08, 0.05);
    this.tone(659.25, 659.25, 0.45, 'sine', 0.09, 0.1);
  }

  playHurt(): void {
    this.tone(160, 72, 0.22, 'sawtooth', 0.09);
  }

  playUnsealed(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, n, 0.32, 'triangle', 0.09, i * 0.09));
  }

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (this.muted) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
