// Web Audio API 8-bit Retro Synthesizer — zero external audio files required

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(620, 880, 0.06, 'square', 0.06);
  }

  public playInsertCoin() {
    this.playTone(987.77, 987.77, 0.08, 'square', 0.08, 0);
    this.playTone(1318.51, 1318.51, 0.28, 'square', 0.08, 0.08);
  }

  public playLaser() {
    this.playTone(920, 210, 0.11, 'sawtooth', 0.055);
  }

  public playExplosion() {
    const ctx = this.getContext();
    if (!ctx) return;
    const duration = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playCatch() {
    this.playTone(523.25, 523.25, 0.06, 'triangle', 0.09, 0);
    this.playTone(659.25, 659.25, 0.06, 'triangle', 0.09, 0.05);
    this.playTone(783.99, 783.99, 0.12, 'triangle', 0.09, 0.1);
  }

  public playHurt() {
    this.playTone(220, 95, 0.18, 'sawtooth', 0.07);
  }

  public playFlip() {
    this.playTone(440, 620, 0.05, 'triangle', 0.07);
  }

  public playMatch() {
    this.playTone(587.33, 587.33, 0.08, 'square', 0.06, 0);
    this.playTone(880, 880, 0.16, 'square', 0.06, 0.08);
  }

  public playRotate() {
    this.playTone(480, 560, 0.045, 'square', 0.045);
  }

  public playDrop() {
    this.playTone(190, 90, 0.07, 'triangle', 0.08);
  }

  public playLineClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.09, 'square', 0.065, idx * 0.05);
    });
  }

  public playHeart() {
    this.playTone(698.46, 880, 0.09, 'triangle', 0.07);
  }

  /** Expressive Puspin cat "Meow!" with variant pitches */
  public playMeow(variant = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const baseFreqs = [520, 610, 460, 680];
    const base = baseFreqs[variant % baseFreqs.length];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    harm.type = 'sine';

    // Classic meow pitch contour: quick rise to peak then soft downward tail
    osc.frequency.setValueAtTime(base * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.34);

    harm.frequency.setValueAtTime(base * 1.7, now);
    harm.frequency.exponentialRampToValueAtTime(base * 2.9, now + 0.09);
    harm.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.34);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.1);
    filter.frequency.exponentialRampToValueAtTime(750, now + 0.34);
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(filter);
    harm.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.38);
    harm.stop(now + 0.38);
  }

  /** Secret 10-Pet Cat Easter Egg celebratory meow chorus */
  public playPurrEasterEgg() {
    this.playMeow(0);
    setTimeout(() => this.playMeow(1), 160);
    setTimeout(() => this.playMeow(3), 320);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.12, 'triangle', 0.08, 0.45 + idx * 0.07);
    });
  }

  /** Distinct bird sounds: 0 = cockatiel melodic whistle, 1 = blue lovebird chirp, 2 = tropical parrot squawk-chirp */
  public playBirdChirp(variant = 0) {
    if (variant === 0) {
      // Cockatiel whistle ("wheee-wooo-whee!")
      this.playTone(1580, 2240, 0.11, 'sine', 0.085, 0);
      this.playTone(2240, 1480, 0.12, 'sine', 0.08, 0.12);
      this.playTone(1750, 2480, 0.14, 'sine', 0.085, 0.26);
    } else if (variant === 1) {
      // Blue parrot rapid sweet double-chirp
      this.playTone(1850, 2700, 0.06, 'triangle', 0.075, 0);
      this.playTone(2050, 2950, 0.07, 'triangle', 0.075, 0.09);
      this.playTone(2300, 3100, 0.08, 'sine', 0.07, 0.19);
    } else {
      // Green tropical parrot playful squawk + whistle
      this.playTone(720, 1180, 0.08, 'sawtooth', 0.055, 0);
      this.playTone(1450, 920, 0.1, 'sawtooth', 0.05, 0.09);
      this.playTone(1900, 2550, 0.09, 'sine', 0.075, 0.21);
    }
  }

  /** Playful MLBB Nana high-pitched chibi voice-chime + Molina sparkle */
  public playNanaVoice(variant = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    // 3-syllable cheerful chibi anime cadence + fairy sparkle tail
    const phrases = [
      [880, 1174.66, 1318.51, 1567.98], // "He-he! Mo-li-na!"
      [987.77, 1318.51, 1174.66, 1760], // "Na-na's rea-dy!"
    ];
    const seq = phrases[variant % phrases.length];

    seq.forEach((freq, idx) => {
      const delay = idx * 0.085;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.94, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.06);

      // Gentle chibi vibrato
      mod.type = 'sine';
      mod.frequency.setValueAtTime(14, now);
      modGain.gain.setValueAtTime(18, now);
      mod.connect(modGain);
      modGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      mod.start(now);
      osc.stop(now + 0.12);
      mod.stop(now + 0.12);
    });

    // Magic sparkle chime
    this.playTone(2093, 2637, 0.11, 'triangle', 0.045, 0.32);
  }

  public playVictory() {
    const melody = [
      { f: 523.25, d: 0.1, t: 0 },
      { f: 659.25, d: 0.1, t: 0.1 },
      { f: 783.99, d: 0.1, t: 0.2 },
      { f: 1046.5, d: 0.18, t: 0.3 },
      { f: 783.99, d: 0.1, t: 0.48 },
      { f: 1046.5, d: 0.38, t: 0.6 },
    ];
    melody.forEach((m) => this.playTone(m.f, m.f, m.d, 'square', 0.065, m.t));
  }

  public playFirework() {
    this.playTone(320, 1180, 0.14, 'triangle', 0.05, 0);
    this.playTone(1046.5, 1318.5, 0.12, 'sine', 0.06, 0.13);
  }
}

export const sound = new RetroSoundEngine();
