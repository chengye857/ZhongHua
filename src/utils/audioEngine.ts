/**
 * Procedural Spatial Chinese Soundscape Engine (Web Audio API)
 * Default muted; starts cleanly upon user toggle in the HUD.
 * Synthesizes pentatonic guqin harmonics, atmospheric air, stamp thud foley,
 * and live AnalyserNode opera melodies for real-time ink-wash waveform reactivity.
 */

const PENTATONIC_HZ = [196.0, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

export class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private operaAnalyser: AnalyserNode | null = null;
  private operaFreqBuf: Uint8Array<ArrayBuffer> | null = null;
  private operaStopTimer: number | null = null;
  private activeOperaGain: GainNode | null = null;
  private activeOperaOscs: OscillatorNode[] = [];
  private enabled = false;
  private currentAct = 1;
  private chimeTimer: number | null = null;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.droneFilter = this.ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 340;
      this.droneFilter.Q.value = 1.4;

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.14;

      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc1.type = 'sine';
      this.droneOsc1.frequency.value = 98.0;

      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = 'triangle';
      this.droneOsc2.frequency.value = 146.83;

      this.droneOsc1.connect(this.droneFilter);
      this.droneOsc2.connect(this.droneFilter);
      this.droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);

      this.operaAnalyser = this.ctx.createAnalyser();
      this.operaAnalyser.fftSize = 128;
      this.operaAnalyser.smoothingTimeConstant = 0.78;
      this.operaAnalyser.connect(this.ctx.destination);
      this.operaFreqBuf = new Uint8Array(
        new ArrayBuffer(this.operaAnalyser.frequencyBinCount),
      );

      this.droneOsc1.start();
      this.droneOsc2.start();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  public enable(): void {
    if (this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.enabled = true;
    const now = ctx.currentTime;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.setTargetAtTime(0.32, now, 0.45);
    this.setAct(this.currentAct);
    this.scheduleNextPluck();
  }

  public disable(): void {
    this.enabled = false;
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  public setAct(act: number): void {
    this.currentAct = act;
    if (!this.enabled || !this.ctx || !this.droneOsc1 || !this.droneOsc2 || !this.droneFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    const profiles: Record<number, { f1: number; f2: number; cutoff: number }> = {
      1: { f1: 98.0, f2: 146.83, cutoff: 260 },
      2: { f1: 110.0, f2: 164.81, cutoff: 360 },
      3: { f1: 130.81, f2: 196.0, cutoff: 520 },
      4: { f1: 87.31, f2: 130.81, cutoff: 290 },
      5: { f1: 73.42, f2: 146.83, cutoff: 420 },
    };
    const p = profiles[act] ?? profiles[1];
    this.droneOsc1.frequency.setTargetAtTime(p.f1, now, 0.8);
    this.droneOsc2.frequency.setTargetAtTime(p.f2, now, 0.8);
    this.droneFilter.frequency.setTargetAtTime(p.cutoff, now, 0.8);
  }

  public playGuqinNote(freq?: number, gainPeak = 0.09): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const noteHz = freq ?? PENTATONIC_HZ[Math.floor(Math.random() * PENTATONIC_HZ.length)];

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(noteHz, now);
    osc.frequency.exponentialRampToValueAtTime(noteHz * 1.004, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(noteHz, now + 0.45);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(noteHz * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 2.6);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);

    osc.connect(filter);
    harmonic.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 3.2);
    harmonic.stop(now + 3.2);
  }

  public playWoodClick(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.11);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /**
   * Tactile stone-on-paper cinnabar seal stamp thud ("嗒").
   * Always audible on direct user stamp interaction even when ambient drone is off.
   */
  public playStampThud(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const stampBus = ctx.createGain();
    stampBus.gain.value = 0.42;
    stampBus.connect(ctx.destination);

    // Low woody desk resonance
    const lowOsc = ctx.createOscillator();
    const lowEnv = ctx.createGain();
    lowOsc.type = 'sine';
    lowOsc.frequency.setValueAtTime(135, now);
    lowOsc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    lowEnv.gain.setValueAtTime(0.001, now);
    lowEnv.gain.linearRampToValueAtTime(0.32, now + 0.01);
    lowEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    lowOsc.connect(lowEnv);
    lowEnv.connect(stampBus);
    lowOsc.start(now);
    lowOsc.stop(now + 0.24);

    // Crisp stone-seal click transient
    const clickOsc = ctx.createOscillator();
    const clickEnv = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(920, now);
    clickOsc.frequency.exponentialRampToValueAtTime(260, now + 0.045);
    clickEnv.gain.setValueAtTime(0.001, now);
    clickEnv.gain.linearRampToValueAtTime(0.16, now + 0.004);
    clickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    clickOsc.connect(clickEnv);
    clickEnv.connect(stampBus);
    clickOsc.start(now);
    clickOsc.stop(now + 0.07);
  }

  public playTempleBell(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [220, 329.63, 440, 659.25].forEach((hz, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      const amp = 0.08 / (idx + 1);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amp, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.4 - idx * 0.4);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 3.5);
    });
  }

  public stopOperaPhrase(): void {
    if (this.operaStopTimer !== null) {
      window.clearTimeout(this.operaStopTimer);
      this.operaStopTimer = null;
    }
    if (this.ctx && this.activeOperaGain) {
      const now = this.ctx.currentTime;
      this.activeOperaGain.gain.cancelScheduledValues(now);
      this.activeOperaGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }
    const oscs = this.activeOperaOscs;
    this.activeOperaOscs = [];
    this.activeOperaGain = null;
    oscs.forEach((osc) => {
      try {
        osc.stop(this.ctx ? this.ctx.currentTime + 0.08 : 0);
      } catch {
        // Ignore already-stopped oscillators
      }
    });
    if (this.enabled && this.ctx && this.droneGain) {
      this.droneGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.35);
    }
  }

  /**
   * Play an expressive traditional opera phrase routed through operaAnalyser
   * so LiyuanLab's Canvas ink-wash particles pulse directly with live FFT audio.
   */
  public playOperaPhrase(notes: number[], tempoSec = 0.42, timbre: OscillatorType = 'triangle'): void {
    this.stopOperaPhrase();
    const ctx = this.ensureContext();
    if (!ctx || !this.operaAnalyser) return;

    // Duck background ambient drone briefly during opera excerpt
    if (this.enabled && this.droneGain) {
      this.droneGain.gain.setTargetAtTime(0.03, ctx.currentTime, 0.25);
    }

    const phraseGain = ctx.createGain();
    phraseGain.gain.value = 0.16;
    phraseGain.connect(this.operaAnalyser);
    this.activeOperaGain = phraseGain;
    const spawnedOscs: OscillatorNode[] = [];

    const start = ctx.currentTime + 0.05;
    notes.forEach((hz, idx) => {
      const t0 = start + idx * tempoSec;
      const dur = tempoSec * 0.92;

      const osc = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const env = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = timbre;
      osc.frequency.setValueAtTime(hz, t0);
      // Traditional opera vocal slide & gentle vibrato
      osc.frequency.exponentialRampToValueAtTime(hz * 1.018, t0 + dur * 0.35);
      osc.frequency.exponentialRampToValueAtTime(hz, t0 + dur * 0.85);

      vib.frequency.value = 5.4;
      vibGain.gain.value = hz * 0.012;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.value = Math.min(2400, hz * 2.2);
      filter.Q.value = 1.6;

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(0.45, t0 + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(phraseGain);

      osc.start(t0);
      vib.start(t0);
      osc.stop(t0 + dur + 0.05);
      vib.stop(t0 + dur + 0.05);
      spawnedOscs.push(osc, vib);

      // Subtle clapper / bangu wooden beat on even beats
      if (idx % 2 === 0) {
        const beat = ctx.createOscillator();
        const beatEnv = ctx.createGain();
        beat.type = 'sine';
        beat.frequency.setValueAtTime(640, t0);
        beat.frequency.exponentialRampToValueAtTime(190, t0 + 0.05);
        beatEnv.gain.setValueAtTime(0.001, t0);
        beatEnv.gain.linearRampToValueAtTime(0.18, t0 + 0.005);
        beatEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
        beat.connect(beatEnv);
        beatEnv.connect(phraseGain);
        beat.start(t0);
        beat.stop(t0 + 0.08);
        spawnedOscs.push(beat);
      }
    });

    this.activeOperaOscs = spawnedOscs;

    this.operaStopTimer = window.setTimeout(() => {
      this.activeOperaOscs = [];
      this.activeOperaGain = null;
      if (this.enabled && this.ctx && this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.5);
      }
    }, notes.length * tempoSec * 1000 + 300);
  }

  public getOperaSpectrumEnergy(): { bass: number; treble: number } {
    if (!this.operaAnalyser || !this.operaFreqBuf) {
      return { bass: 0, treble: 0 };
    }
    this.operaAnalyser.getByteFrequencyData(this.operaFreqBuf);
    let bassSum = 0;
    let trebleSum = 0;
    const mid = Math.floor(this.operaFreqBuf.length / 3);
    for (let i = 0; i < mid; i++) bassSum += this.operaFreqBuf[i];
    for (let i = mid; i < this.operaFreqBuf.length; i++) trebleSum += this.operaFreqBuf[i];
    return {
      bass: bassSum / (mid * 255),
      treble: trebleSum / ((this.operaFreqBuf.length - mid) * 255),
    };
  }

  private scheduleNextPluck(): void {
    if (!this.enabled) return;
    const delayMs = 2800 + Math.random() * 3400;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.enabled) return;
      const pool =
        this.currentAct === 3
          ? [329.63, 392.0, 440.0, 523.25]
          : this.currentAct === 5
            ? [196.0, 220.0, 293.66, 392.0]
            : PENTATONIC_HZ;
      const hz = pool[Math.floor(Math.random() * pool.length)];
      this.playGuqinNote(hz, this.currentAct === 3 ? 0.085 : 0.06);
      this.scheduleNextPluck();
    }, delayMs);
  }

  public dispose(): void {
    this.disable();
    if (this.operaStopTimer !== null) {
      window.clearTimeout(this.operaStopTimer);
      this.operaStopTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
