import { RingtoneId } from '../types';

/**
 * Procedural Web Audio synthesizer reproducing authentic 1930s-1950s
 * rotary telephone mechanical acoustics:
 *  - Subtle finger drag friction grain while pulling the wheel clockwise
 *  - Ratchet pawl wind clicks at mechanical detents
 *  - Heavy metallic finger-stop clack
 *  - Continuous centrifugal-governor spring-return whir + crisp pulse ticks
 *  - Weighted Bakelite receiver pickup (hook switch up + brief warm line click)
 *  - Weighted Bakelite receiver hang-up (twin-spring cradle clunk)
 *  - Brass striker double-gong bell ringtones & North American DTMF tones
 */
class RotaryAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private longNoiseBuffer: AudioBuffer | null = null;
  private ringInterval: number | null = null;
  private ringbackInterval: number | null = null;

  // Active governor whir nodes during spring return
  private whirSource: AudioBufferSourceNode | null = null;
  private whirGain: GainNode | null = null;
  private whirFilter: BiquadFilterNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      const sr = this.ctx.sampleRate;
      const shortLen = Math.floor(sr * 0.08);
      const shortBuf = this.ctx.createBuffer(1, shortLen, sr);
      const sd = shortBuf.getChannelData(0);
      for (let i = 0; i < shortLen; i++) {
        sd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.013));
      }
      this.noiseBuffer = shortBuf;

      // Seamless looped noise texture for subtle mechanical governor whir
      const longLen = Math.floor(sr * 1.2);
      const longBuf = this.ctx.createBuffer(1, longLen, sr);
      const ld = longBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < longLen; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.08 * white) / 1.08;
        ld[i] = last * 2.2;
      }
      this.longNoiseBuffer = longBuf;
    }
    return this.ctx;
  }

  /** Subtle friction brush sound as finger moves the brass wheel clockwise */
  public playFingerMove(angularSpeedNorm: number, volume: number) {
    if (volume <= 0.01 || angularSpeedNorm <= 0.02) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(780 + Math.min(900, angularSpeedNorm * 650), now);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    const peak = Math.min(0.11, 0.03 + angularSpeedNorm * 0.08) * volume;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.046);
  }

  /** Crisp brass ratchet pawl click while pulling clockwise past a tooth */
  public playWindClick(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1580 + Math.random() * 280, now);
    filter.Q.setValueAtTime(4.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    // Warm Bakelite housing tap resonance
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220 + Math.random() * 35, now);
    body.frequency.exponentialRampToValueAtTime(98, now + 0.022);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.13 * volume, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    body.connect(bodyGain);
    bodyGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.028);
    body.start(now);
    body.stop(now + 0.028);
  }

  /** Start continuous spring-governor whir while the wheel returns counterclockwise */
  public startSpringWhir(volume: number, dialSpeed: number) {
    this.stopSpringWhir();
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.longNoiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.longNoiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520 + dialSpeed * 160, now);
    filter.Q.setValueAtTime(2.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * volume, now + 0.04);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    this.whirSource = src;
    this.whirFilter = filter;
    this.whirGain = gain;
  }

  /** Modulate spring whir pitch subtly with governor angular speed */
  public updateSpringWhir(speedNorm: number, volume: number) {
    if (!this.ctx || !this.whirGain || !this.whirFilter) return;
    const now = this.ctx.currentTime;
    this.whirFilter.frequency.setTargetAtTime(420 + speedNorm * 460, now, 0.04);
    this.whirGain.gain.setTargetAtTime(Math.max(0.001, 0.14 * volume * speedNorm), now, 0.04);
  }

  public stopSpringWhir() {
    if (this.ctx && this.whirGain) {
      const now = this.ctx.currentTime;
      this.whirGain.gain.cancelScheduledValues(now);
      this.whirGain.gain.setTargetAtTime(0.0001, now, 0.025);
    }
    const oldSrc = this.whirSource;
    this.whirSource = null;
    this.whirGain = null;
    this.whirFilter = null;
    if (oldSrc) {
      window.setTimeout(() => {
        try {
          oldSrc.stop();
          oldSrc.disconnect();
        } catch {
          // already stopped
        }
      }, 90);
    }
  }

  /** Crisp Western Electric-style impulse pulse tick during spring return */
  public playReturnPulse(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2250 + Math.random() * 200, now);
    filter.Q.setValueAtTime(6.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    // Metallic leaf-spring ping
    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(690 + Math.random() * 50, now);
    ping.frequency.exponentialRampToValueAtTime(260, now + 0.022);

    const pingGain = ctx.createGain();
    pingGain.gain.setValueAtTime(0.14 * volume, now);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    // Subtle secondary contact bounce 12ms later
    const bounce = ctx.createOscillator();
    bounce.type = 'triangle';
    bounce.frequency.setValueAtTime(1420, now + 0.012);
    bounce.frequency.exponentialRampToValueAtTime(480, now + 0.026);

    const bounceGain = ctx.createGain();
    bounceGain.gain.setValueAtTime(0.001, now);
    bounceGain.gain.setValueAtTime(0.06 * volume, now + 0.012);
    bounceGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    ping.connect(pingGain);
    pingGain.connect(ctx.destination);

    bounce.connect(bounceGain);
    bounceGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.032);
    ping.start(now);
    ping.stop(now + 0.03);
    bounce.start(now);
    bounce.stop(now + 0.032);
  }

  /** Heavy metallic finger-stop clack when a hole hits the brass claw */
  public playStopHit(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(210, now);
    thud.frequency.exponentialRampToValueAtTime(68, now + 0.048);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.36 * volume, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

    const clink = ctx.createBufferSource();
    clink.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3100, now);
    filter.Q.setValueAtTime(7, now);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.2 * volume, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    clink.connect(filter);
    filter.connect(cGain);
    cGain.connect(ctx.destination);

    thud.start(now);
    thud.stop(now + 0.06);
    clink.start(now);
    clink.stop(now + 0.03);
  }

  /** Authentic mechanical home-return thud when wheel settles at rest */
  public playHomeClunk(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.072);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.34 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.078);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Weighted Bakelite receiver lifted off brass cradle hooks */
  public playReceiverPickup(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // 1. Hollow Bakelite lift thump
    const lift = ctx.createOscillator();
    lift.type = 'triangle';
    lift.frequency.setValueAtTime(165, now);
    lift.frequency.exponentialRampToValueAtTime(92, now + 0.055);
    const lGain = ctx.createGain();
    lGain.gain.setValueAtTime(0.26 * volume, now);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    lift.connect(lGain);
    lGain.connect(ctx.destination);
    lift.start(now);
    lift.stop(now + 0.065);

    // 2. Dual brass cradle hook-switch springs popping up slightly staggered
    [0.035, 0.068].forEach((offset, idx) => {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer!;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(idx === 0 ? 1850 : 2450, now + offset);
      f.Q.setValueAtTime(5.2, now + offset);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22 * volume, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.025);
      n.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      n.start(now + offset);
      n.stop(now + offset + 0.03);
    });

    // 3. Subtle warm brief dial-tone bloom (350 + 440 Hz)
    [350, 440].forEach((freq) => {
      const tone = ctx.createOscillator();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(freq, now + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.11);
      g.gain.linearRampToValueAtTime(0.035 * volume, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
      tone.connect(g);
      g.connect(ctx.destination);
      tone.start(now + 0.11);
      tone.stop(now + 0.45);
    });
  }

  /** Heavy Bakelite handset dropped back onto cradle prongs */
  public playReceiverHangup(volume: number) {
    if (volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // First impact + slight rebound clunk
    [
      { t: 0, f: 145, amp: 0.42, dur: 0.075 },
      { t: 0.095, f: 195, amp: 0.2, dur: 0.045 },
    ].forEach(({ t, f, amp, dur }) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);
      osc.frequency.exponentialRampToValueAtTime(42, now + t + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(amp * volume, now + t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + dur + 0.01);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + dur + 0.02);

      // Sharp phenolic click transient
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer!;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(t === 0 ? 1180 : 1920, now + t);
      flt.Q.setValueAtTime(3.4, now + t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime((t === 0 ? 0.34 : 0.18) * volume, now + t);
      ng.gain.exponentialRampToValueAtTime(0.001, now + t + 0.028);
      n.connect(flt);
      flt.connect(ng);
      ng.connect(ctx.destination);
      n.start(now + t);
      n.stop(now + t + 0.032);
    });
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

  private strikeBell(freq: number, volume: number, duration = 0.28, offset = 0) {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;
    const now = ctx.currentTime + offset;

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
        gain.gain.setValueAtTime(0.055 * volume, now);
        gain.gain.setValueAtTime(0.055 * volume, now + 1.15);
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
