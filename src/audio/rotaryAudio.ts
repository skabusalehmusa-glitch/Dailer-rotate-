import { RingtoneId } from '../types';

/**
 * Procedural Web Audio synthesizer reproducing authentic 1930s-1950s
 * rotary telephone acoustics:
 *  - Forward ratchet pawl click while dragging clockwise
 *  - Governor-controlled mechanical pulse ticks during spring return
 *  - Brass striker double-gong bell ringtones
 *  - North American dual-tone ringback / dial tone / DTMF tones
 */
class RotaryAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ringInterval: number | null = null;
  private ringbackInterval: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.08);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.014));
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  /** Subtle mechanical brass ratchet click when pulling the wheel forward */
  public playWindClick(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650 + Math.random() * 350, now);
    filter.Q.setValueAtTime(4.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    // Subtle Bakelite body resonance
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(240 + Math.random() * 40, now);
    body.frequency.exponentialRampToValueAtTime(110, now + 0.02);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.11 * volume, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    body.connect(bodyGain);
    bodyGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.03);
    body.start(now);
    body.stop(now + 0.03);
  }

  /** Crisp governor-paced contact pulse tick while dial springs back */
  public playReturnPulse(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2150 + Math.random() * 250, now);
    filter.Q.setValueAtTime(5.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.38 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(640 + Math.random() * 55, now);
    ping.frequency.exponentialRampToValueAtTime(290, now + 0.025);

    const pingGain = ctx.createGain();
    pingGain.gain.setValueAtTime(0.12 * volume, now);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    ping.connect(pingGain);
    pingGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.035);
    ping.start(now);
    ping.stop(now + 0.032);
  }

  /** Heavy metallic finger-stop clack */
  public playStopHit(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.04);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Authentic mechanical home-return thud when wheel settles at rest */
  public playHomeClunk(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.065);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Dual-Tone Multi-Frequency (DTMF) for active call brass keypad */
  public playDTMF(digit: string, volume: number) {
    if (volume <= 0.01) return;
    const map: Record<string, [number, number]> = {
      '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
      '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
      '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
      '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
    };
    const freqs = map[digit];
    if (!freqs) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  /** Strike a single metallic brass bell harmonic */
  private strikeBell(freq: number, volume: number, duration = 0.28, offset = 0) {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;
    const now = ctx.currentTime + offset;

    // Fundamental + inharmonic bell overtones
    const partials = [
      { ratio: 1.0, amp: 0.24 },
      { ratio: 2.01, amp: 0.14 },
      { ratio: 2.74, amp: 0.07 },
    ];
    partials.forEach(({ ratio, amp }) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(amp * volume, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    });
  }

  /** Plays one burst of the selected vintage ringtone */
  public previewRingtone(ringtone: RingtoneId, volume: number) {
    if (volume <= 0.01) return;
    if (ringtone === 'double-brass-bell') {
      for (let i = 0; i < 8; i++) {
        this.strikeBell(i % 2 === 0 ? 1480 : 1244, volume * 0.72, 0.22, i * 0.068);
      }
    } else if (ringtone === 'parlor-chime') {
      this.strikeBell(784, volume * 0.85, 0.65, 0);
      this.strikeBell(988, volume * 0.8, 0.7, 0.28);
      this.strikeBell(659, volume * 0.8, 0.9, 0.56);
    } else if (ringtone === 'london-exchange') {
      for (let i = 0; i < 5; i++) {
        this.strikeBell(i % 2 === 0 ? 1568 : 1397, volume * 0.7, 0.18, i * 0.055);
      }
      for (let i = 0; i < 5; i++) {
        this.strikeBell(i % 2 === 0 ? 1568 : 1397, volume * 0.7, 0.18, 0.52 + i * 0.055);
      }
    } else if (ringtone === 'continental-tremolo') {
      for (let i = 0; i < 10; i++) {
        this.strikeBell(1175, volume * 0.68, 0.24, i * 0.085);
      }
    } else {
      this.strikeBell(880, volume * 0.55, 1.1, 0);
    }
  }

  public startRinging(ringtone: RingtoneId, volume: number) {
    this.stopRinging();
    this.previewRingtone(ringtone, volume);
    this.ringInterval = window.setInterval(() => {
      this.previewRingtone(ringtone, volume);
    }, 2600);
  }

  public stopRinging() {
    if (this.ringInterval !== null) {
      window.clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
  }

  public startRingback(volume: number) {
    this.stopRingback();
    const playTone = () => {
      const ctx = this.ensureContext();
      if (!ctx || volume <= 0.01) return;
      const now = ctx.currentTime;
      [440, 480].forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.06 * volume, now);
        gain.gain.setValueAtTime(0.06 * volume, now + 1.15);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.3);
      });
    };
    playTone();
    this.ringbackInterval = window.setInterval(playTone, 3200);
  }

  public stopRingback() {
    if (this.ringbackInterval !== null) {
      window.clearInterval(this.ringbackInterval);
      this.ringbackInterval = null;
    }
  }
}

export const rotaryAudio = new RotaryAudioEngine();
