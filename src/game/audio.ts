import { AnimatronicId } from '../types/game';

/**
 * Motor de audio procedural Web Audio API para horror VHS.
 * Incluye: cajita de música desafinada, carrusel distorsionado, ventilador,
 * estática CRT, puertas metálicas, compuerta del ducto, luces/chispazos,
 * respiración de Bruno, ronroneo de Luna, búho Ulises, pasos en el techo,
 * risa infantil distorsionada, teléfono antiguo, campanas 6 AM, jumpscares y 8-bit.
 */
export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private fanGain: GainNode | null = null;
  private fanOsc: OscillatorNode | null = null;
  private staticGain: GainNode | null = null;
  private staticSrc: AudioBufferSourceNode | null = null;
  private purrOsc: OscillatorNode | null = null;
  private purrLfo: OscillatorNode | null = null;
  private purrGain: GainNode | null = null;

  private musicBoxTimer: number | null = null;
  private musicStep = 0;
  private carouselTimer: number | null = null;
  private carouselStep = 0;
  private ambienceActive = false;

  private volume = 0.72;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.5);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public startOfficeAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.ambienceActive) return;
    this.ambienceActive = true;

    // Zumbido del ventilador de escritorio
    const fanOsc = ctx.createOscillator();
    const fanFilter = ctx.createBiquadFilter();
    const fanGain = ctx.createGain();
    fanOsc.type = 'sawtooth';
    fanOsc.frequency.value = 52;
    fanFilter.type = 'lowpass';
    fanFilter.frequency.value = 135;
    fanGain.gain.value = 0.04;
    fanOsc.connect(fanFilter);
    fanFilter.connect(fanGain);
    fanGain.connect(this.masterGain);
    fanOsc.start();
    this.fanOsc = fanOsc;
    this.fanGain = fanGain;

    // Estática continua VHS
    const staticSrc = ctx.createBufferSource();
    staticSrc.buffer = this.noiseBuffer;
    staticSrc.loop = true;
    const staticFilter = ctx.createBiquadFilter();
    staticFilter.type = 'bandpass';
    staticFilter.frequency.value = 2100;
    staticFilter.Q.value = 0.8;
    const staticGain = ctx.createGain();
    staticGain.gain.value = 0.012;
    staticSrc.connect(staticFilter);
    staticFilter.connect(staticGain);
    staticGain.connect(this.masterGain);
    staticSrc.start();
    this.staticSrc = staticSrc;
    this.staticGain = staticGain;

    // Ronroneo grave y distorsionado de Luna (controlado dinámicamente)
    const purrOsc = ctx.createOscillator();
    const purrLfo = ctx.createOscillator();
    const purrLfoGain = ctx.createGain();
    const purrFilter = ctx.createBiquadFilter();
    const purrGain = ctx.createGain();
    purrOsc.type = 'sawtooth';
    purrOsc.frequency.value = 34;
    purrLfo.type = 'sine';
    purrLfo.frequency.value = 13;
    purrLfoGain.gain.value = 0.09;
    purrFilter.type = 'lowpass';
    purrFilter.frequency.value = 110;
    purrGain.gain.value = 0.0;
    purrLfo.connect(purrLfoGain);
    purrLfoGain.connect(purrGain.gain);
    purrOsc.connect(purrFilter);
    purrFilter.connect(purrGain);
    purrGain.connect(this.masterGain);
    purrOsc.start();
    purrLfo.start();
    this.purrOsc = purrOsc;
    this.purrLfo = purrLfo;
    this.purrGain = purrGain;
  }

  public updateAmbience(opts: {
    fanOn: boolean;
    staticLevel: number; // 0..1
    purrLevel: number; // 0..1
  }): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.fanGain) {
      this.fanGain.gain.setTargetAtTime(opts.fanOn ? 0.042 : 0.0, now, 0.25);
    }
    if (this.fanOsc && !opts.fanOn) {
      this.fanOsc.frequency.setTargetAtTime(34, now, 0.5);
    } else if (this.fanOsc && opts.fanOn) {
      this.fanOsc.frequency.setTargetAtTime(52, now, 0.35);
    }
    if (this.staticGain) {
      this.staticGain.gain.setTargetAtTime(0.01 + opts.staticLevel * 0.12, now, 0.08);
    }
    if (this.purrGain) {
      const target = opts.purrLevel > 0.02 ? Math.min(0.2, opts.purrLevel * 0.16) : 0;
      this.purrGain.gain.setTargetAtTime(target, now, 0.2);
    }
  }

  public stopOfficeAmbience(): void {
    this.ambienceActive = false;
    try {
      this.fanOsc?.stop();
    } catch { /* ignore */ }
    try {
      this.staticSrc?.stop();
    } catch { /* ignore */ }
    try {
      this.purrOsc?.stop();
    } catch { /* ignore */ }
    try {
      this.purrLfo?.stop();
    } catch { /* ignore */ }
    this.fanOsc = null;
    this.fanGain = null;
    this.staticSrc = null;
    this.staticGain = null;
    this.purrOsc = null;
    this.purrLfo = null;
    this.purrGain = null;
  }

  /** Cajita de música desafinada para la pantalla de inicio */
  public startMusicBox(): void {
    if (this.musicBoxTimer !== null) return;
    const notes = [523.25, 493.88, 392.0, 466.16, 392.0, 349.23, 329.63, 293.66];
    this.musicStep = 0;
    const playStep = () => {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain && !this.muted) {
        const freq = notes[this.musicStep % notes.length];
        const detune = Math.sin(this.musicStep * 1.7) * 28 - (this.musicStep % 3 === 2 ? 32 : 0);
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detune, now);
        over.type = 'sine';
        over.frequency.setValueAtTime(freq * 2.01, now);
        over.detune.setValueAtTime(detune * 1.4, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.065, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);
        osc.connect(gain);
        over.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        over.start(now);
        osc.stop(now + 1.4);
        over.stop(now + 1.4);
      }
      this.musicStep++;
      const jitter = 680 + (this.musicStep % 4 === 0 ? 340 : 0);
      this.musicBoxTimer = window.setTimeout(playStep, jitter);
    };
    playStep();
  }

  public stopMusicBox(): void {
    if (this.musicBoxTimer !== null) {
      window.clearTimeout(this.musicBoxTimer);
      this.musicBoxTimer = null;
    }
  }

  /** Carrusel distorsionado leve durante la noche */
  public startCarouselLoop(): void {
    if (this.carouselTimer !== null) return;
    const melody = [261.63, 311.13, 293.66, 233.08, 261.63, 207.65, 196.0, 246.94];
    this.carouselStep = 0;
    const step = () => {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain && !this.muted) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(melody[this.carouselStep % melody.length], now);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 45, now);
        filter.type = 'bandpass';
        filter.frequency.value = 540;
        filter.Q.value = 2.2;
        gain.gain.setValueAtTime(0.0005, now);
        gain.gain.linearRampToValueAtTime(0.018, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.9);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.95);
      }
      this.carouselStep++;
      this.carouselTimer = window.setTimeout(step, 980 + Math.floor(Math.random() * 420));
    };
    this.carouselTimer = window.setTimeout(step, 2600);
  }

  public stopCarouselLoop(): void {
    if (this.carouselTimer !== null) {
      window.clearTimeout(this.carouselTimer);
      this.carouselTimer = null;
    }
  }

  public playDoorSlam(closing: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(closing ? 130 : 85, now);
    osc.frequency.exponentialRampToValueAtTime(closing ? 34 : 110, now + 0.22);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);

    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = closing ? 900 : 600;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    n.connect(f);
    f.connect(ng);
    ng.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.22);
  }

  public playVentClamp(closing: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(closing ? 260 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(closing ? 65 : 220, now + 0.16);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playLightBuzz(burnedOut = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    if (burnedOut) {
      // Estallido de foco fundido
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      n.connect(hp);
      hp.connect(ng);
      ng.connect(this.masterGain);
      n.start(now);
      n.stop(now + 0.16);
      return;
    }
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 120;
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playCameraBlip(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.09);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(940, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
    og.gain.setValueAtTime(0.05, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playPhoneRing(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.09;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.value = 1040;
      osc2.frequency.value = 1320;
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.005, t + 0.075);
      osc1.connect(g);
      osc2.connect(g);
      g.connect(this.masterGain);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.08);
      osc2.stop(t + 0.08);
    }
  }

  /** Pulso metálico tipo voz grabada en contestadora antigua */
  public playPhoneVoicePulse(nervous = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(
      nervous ? 165 + Math.random() * 55 : 135 + Math.random() * 25,
      now
    );
    f.type = 'bandpass';
    f.frequency.value = nervous ? 920 : 720;
    f.Q.value = 3.2;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.04, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Bruno: respiración jadeante y uñas arañando el suelo */
  public playBrunoPanting(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.28;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(420, t);
      f.frequency.linearRampToValueAtTime(760, t + 0.12);
      f.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      n.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      n.start(t);
      n.stop(t + 0.26);
    }
    // Rasguño metálico
    const sc = ctx.createOscillator();
    const sg = ctx.createGain();
    sc.type = 'sawtooth';
    sc.frequency.setValueAtTime(1400, now + 0.12);
    sc.frequency.exponentialRampToValueAtTime(340, now + 0.38);
    sg.gain.setValueAtTime(0.03, now + 0.12);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sc.connect(sg);
    sg.connect(this.masterGain);
    sc.start(now + 0.12);
    sc.stop(now + 0.42);
  }

  /** Ulises: "uuu-uuu" lejano y aleteo */
  public playUlisesHoot(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const calls = [0, 0.42];
    calls.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 370 : 340, t);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 315 : 275, t + 0.32);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
    // Aleteo suave en sombras
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 340;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now + 0.05);
    ng.gain.linearRampToValueAtTime(0.12, now + 0.18);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    n.connect(f);
    f.connect(ng);
    ng.connect(this.masterGain);
    n.start(now + 0.05);
    n.stop(now + 0.52);
  }

  /** Pasos metálicos en el techo o pasillos */
  public playMetallicStep(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 78 : 115, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    g.gain.setValueAtTime(heavy ? 0.22 : 0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Risa infantil distorsionada (Noche 4 y Final) */
  public playChildLaughter(distorted = true): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freqs = distorted ? [620, 740, 680, 560, 490] : [784, 880, 987, 880];
    freqs.forEach((f, i) => {
      const t = now + i * (distorted ? 0.18 : 0.13);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = distorted ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      if (distorted) osc.detune.setValueAtTime((i % 2 === 0 ? -1 : 1) * 70, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.86, t + 0.14);
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = distorted ? 1100 : 1600;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(distorted ? 0.08 : 0.06, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  /** Sonido de cacerola/metal en la Cocina (CAM 03 solo audio) */
  public playKitchenClang(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520 + Math.random() * 280, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.25);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /** Jumpscare aterrador distinto para cada animatrónico */
  public playJumpscare(who: AnimatronicId): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Capa de ruido blanco saturado
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.setValueAtTime(who === 'ulises' ? 2400 : 1200, now);
    nf.Q.value = 0.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.5, now);
    ng.gain.exponentialRampToValueAtTime(0.01, now + 1.05);
    n.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    n.start(now);
    n.stop(now + 1.1);

    // Gritos disonantes
    const baseFreqs =
      who === 'bruno'
        ? [170, 311, 640]
        : who === 'luna'
          ? [380, 740, 1280]
          : who === 'ulises'
            ? [520, 932, 1660]
            : [95, 198, 415];

    baseFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * (idx === 1 ? 1.4 : 0.72), now + 0.95);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.1);
    });
  }

  /** Campanas de las 6:00 AM */
  public play6AMBells(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const chimes = [523.25, 440, 392, 523.25, 659.25];
    chimes.forEach((f, i) => {
      const t = now + i * 0.65;
      const osc = ctx.createOscillator();
      const over = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      over.type = 'triangle';
      over.frequency.value = f * 2;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      osc.connect(g);
      over.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      over.start(t);
      osc.stop(t + 1.85);
      over.stop(t + 1.85);
    });
  }

  /** Sonido breve de congelación para El Cuidador */
  public playFreezeGlitch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(60, now);
    osc.frequency.setValueAtTime(1180, now + 0.08);
    osc.frequency.setValueAtTime(48, now + 0.16);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  /** Bleep 8-bit para minijuegos entre noches */
  public play8BitTone(freq: number, duration = 0.09, type: OscillatorType = 'square'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playPowerDown(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.5);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  public dispose(): void {
    this.stopMusicBox();
    this.stopCarouselLoop();
    this.stopOfficeAmbience();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
