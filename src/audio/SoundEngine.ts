import {
  buildSeagullCallBurst,
  buildWaveCrashSpec,
  type SeagullCallSpec,
} from './coastalAudioLogic';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private coastalBus: GainNode | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private isPaused = false;
  private coastalProximity = 0.35;

  private chordTimer: number | null = null;
  private waveTimer: number | null = null;
  private seagullTimer: number | null = null;
  private oceanNode: AudioBufferSourceNode | null = null;
  private oceanLfo: OscillatorNode | null = null;
  private chordIndex = 0;

  // Warm cozy anime city-pop / lo-fi maj7 chord progression
  private readonly chords: number[][] = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 349.23], // G7sus4
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);

      this.coastalBus = this.ctx.createGain();
      this.coastalBus.gain.value = 0.45 + this.coastalProximity * 0.55;
      this.coastalBus.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.pinkNoiseBuffer && this.pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseBuffer;
    }
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.16;
    }
    this.pinkNoiseBuffer = buffer;
    return buffer;
  }

  public setCoastalProximity(proximity: number): void {
    this.coastalProximity = Math.max(0.2, Math.min(1, proximity));
    if (this.ctx && this.coastalBus) {
      this.coastalBus.gain.setTargetAtTime(
        0.4 + this.coastalProximity * 0.6,
        this.ctx.currentTime,
        0.35
      );
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    const active = this.isPlaying && !this.isPaused;
    this.masterGain.gain.setTargetAtTime(active ? 0.35 : 0.0, now, 0.15);
    if (active) {
      this.startAllLoops(this.ctx);
    } else {
      this.stopLoops();
    }
  }

  public setAmbientEnabled(enabled: boolean): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    this.isPlaying = enabled;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    const active = enabled && !this.isPaused;
    this.masterGain.gain.setTargetAtTime(active ? 0.35 : 0.0, now, 0.25);

    if (active) {
      this.startAllLoops(ctx);
    } else {
      this.stopLoops();
    }
    return this.isPlaying;
  }

  private startAllLoops(ctx: AudioContext): void {
    this.startOceanSurf(ctx);
    this.startChordLoop(ctx);
    this.scheduleNextWaveCrash(ctx, 900);
    this.scheduleNextSeagull(ctx, 1800);
  }

  private startOceanSurf(ctx: AudioContext): void {
    if (this.oceanNode || !this.coastalBus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.getPinkNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 165;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.22;

    src.connect(filter);
    filter.connect(surfGain);
    surfGain.connect(this.coastalBus);
    src.start();

    this.oceanNode = src;
    this.oceanLfo = lfo;
  }

  private scheduleNextWaveCrash(ctx: AudioContext, delayOverrideMs?: number): void {
    if (this.waveTimer !== null) return;
    const delay =
      delayOverrideMs ?? 4200 + Math.random() * 2600;
    this.waveTimer = window.setTimeout(() => {
      this.waveTimer = null;
      if (!this.isPlaying || this.isPaused) return;
      this.triggerWaveCrash(ctx);
      this.scheduleNextWaveCrash(ctx);
    }, delay);
  }

  private triggerWaveCrash(ctx: AudioContext): void {
    if (!this.coastalBus) return;
    const spec = buildWaveCrashSpec(Math.random, this.coastalProximity);
    const now = ctx.currentTime;
    const totalDur = spec.swellSec + spec.recedeSec;

    // 1. Swelling & breaking surf wash
    const src = ctx.createBufferSource();
    src.buffer = this.getPinkNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.25;
    filter.frequency.setValueAtTime(210, now);
    filter.frequency.exponentialRampToValueAtTime(spec.peakCutoffHz, now + spec.swellSec);
    filter.frequency.exponentialRampToValueAtTime(190, now + totalDur);

    const washGain = ctx.createGain();
    washGain.gain.setValueAtTime(0.0001, now);
    washGain.gain.linearRampToValueAtTime(spec.gain, now + spec.swellSec * 0.92);
    washGain.gain.exponentialRampToValueAtTime(spec.gain * 0.45, now + spec.swellSec + 0.45);
    washGain.gain.exponentialRampToValueAtTime(0.0004, now + totalDur);

    const panner = this.createPanner(ctx, spec.pan);
    src.connect(filter);
    filter.connect(washGain);
    washGain.connect(panner);
    panner.connect(this.coastalBus);

    // Random offset into buffer so consecutive waves have fresh texture
    src.start(now, Math.random() * 2.0);
    src.stop(now + totalDur + 0.05);

    // 2. Soft sub-bass coastal shore thump at wave crest
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    const crestTime = now + spec.swellSec * 0.85;
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(58, crestTime);
    subOsc.frequency.exponentialRampToValueAtTime(36, crestTime + 0.7);
    subGain.gain.setValueAtTime(0.0001, crestTime);
    subGain.gain.linearRampToValueAtTime(spec.gain * 0.28, crestTime + 0.14);
    subGain.gain.exponentialRampToValueAtTime(0.0004, crestTime + 0.8);
    subOsc.connect(subGain);
    subGain.connect(panner);
    subOsc.start(crestTime);
    subOsc.stop(crestTime + 0.85);
  }

  private scheduleNextSeagull(ctx: AudioContext, delayOverrideMs?: number): void {
    if (this.seagullTimer !== null) return;
    const delay =
      delayOverrideMs ?? 5600 + Math.random() * 5400;
    this.seagullTimer = window.setTimeout(() => {
      this.seagullTimer = null;
      if (!this.isPlaying || this.isPaused) return;
      this.triggerSeagullBurst(ctx);
      this.scheduleNextSeagull(ctx);
    }, delay);
  }

  private triggerSeagullBurst(ctx: AudioContext): void {
    if (!this.coastalBus) return;
    const calls = buildSeagullCallBurst(Math.random, this.coastalProximity);
    const baseTime = ctx.currentTime;

    calls.forEach((call, index) => {
      const start = baseTime + index * 0.48;
      this.playSingleSeagullCry(ctx, call, start, 1.0);
      // Soft distant harbor echo tap
      this.playSingleSeagullCry(ctx, call, start + call.echoDelaySec, 0.26);
    });
  }

  private playSingleSeagullCry(
    ctx: AudioContext,
    call: SeagullCallSpec,
    startTime: number,
    echoScale: number
  ): void {
    if (!this.coastalBus) return;
    const endTime = startTime + call.durationSec;
    const peakTime = startTime + call.durationSec * 0.28;

    const carrier = ctx.createOscillator();
    carrier.type = 'triangle';
    carrier.frequency.setValueAtTime(call.baseFreqHz, startTime);
    carrier.frequency.exponentialRampToValueAtTime(call.peakFreqHz, peakTime);
    carrier.frequency.exponentialRampToValueAtTime(call.endFreqHz, endTime);

    // Subtle syrinx flutter vibrato
    const vibrato = ctx.createOscillator();
    const vibratoGain = ctx.createGain();
    vibrato.frequency.value = 26;
    vibratoGain.gain.value = call.baseFreqHz * 0.025;
    vibrato.connect(vibratoGain);
    vibratoGain.connect(carrier.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(
      echoScale < 1 ? call.baseFreqHz * 0.85 : call.peakFreqHz,
      startTime
    );
    bp.Q.value = echoScale < 1 ? 1.8 : 2.6;

    const env = ctx.createGain();
    const peakGain = call.gain * echoScale;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.05);
    env.gain.setValueAtTime(peakGain * 0.85, peakTime);
    env.gain.exponentialRampToValueAtTime(0.0002, endTime);

    const panner = this.createPanner(
      ctx,
      echoScale < 1 ? -call.pan * 0.5 : call.pan
    );

    carrier.connect(bp);
    bp.connect(env);
    env.connect(panner);
    panner.connect(this.coastalBus);

    carrier.start(startTime);
    vibrato.start(startTime);
    carrier.stop(endTime + 0.03);
    vibrato.stop(endTime + 0.03);
  }

  private createPanner(ctx: AudioContext, pan: number): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      return p;
    }
    return ctx.createGain();
  }

  private startChordLoop(ctx: AudioContext): void {
    if (this.chordTimer !== null) return;
    const playNext = () => {
      if (!this.isPlaying || this.isPaused || !this.masterGain) return;
      const chord = this.chords[this.chordIndex % this.chords.length];
      this.chordIndex++;
      const now = ctx.currentTime;

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);

        g.gain.setValueAtTime(0.0001, now + idx * 0.05);
        g.gain.linearRampToValueAtTime(0.055, now + idx * 0.05 + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 3.1);

        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + idx * 0.05);
        osc.stop(now + 3.2);
      });
    };

    playNext();
    this.chordTimer = window.setInterval(playNext, 3200);
  }

  private stopLoops(): void {
    if (this.chordTimer !== null) {
      clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.waveTimer !== null) {
      clearTimeout(this.waveTimer);
      this.waveTimer = null;
    }
    if (this.seagullTimer !== null) {
      clearTimeout(this.seagullTimer);
      this.seagullTimer = null;
    }
    if (this.oceanNode) {
      try {
        this.oceanNode.stop();
        this.oceanNode.disconnect();
      } catch {
        // already stopped
      }
      this.oceanNode = null;
    }
    if (this.oceanLfo) {
      try {
        this.oceanLfo.stop();
        this.oceanLfo.disconnect();
      } catch {
        // already stopped
      }
      this.oceanLfo = null;
    }
  }

  public playTypeBlip(): void {
    if (!this.isPlaying || this.isPaused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660 + Math.random() * 110, now);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playTalkChime(): void {
    if (!this.isPlaying || this.isPaused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.09, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  public playQuestComplete(): void {
    if (!this.isPlaying || this.isPaused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.11, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.4);
    });
  }

  public playJump(): void {
    if (!this.isPlaying || this.isPaused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.12);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playCollectible(step = 0): void {
    if (!this.isPlaying || this.isPaused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const scale = [659.25, 783.99, 880.0, 987.77, 1046.5];
    const base = scale[Math.abs(step) % scale.length];
    [base, base * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      g.gain.setValueAtTime(0.085, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.05 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.3);
    });
  }

  public playShrineBell(): void {
    if (!this.isPlaying || this.isPaused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [587.33, 880.0, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(i === 0 ? 0.12 : 0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 1.35 - i * 0.25);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.4);
    });
  }

  public playCutsceneChime(): void {
    if (!this.isPlaying || this.isPaused) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [440.0, 554.37, 659.25, 880.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      g.gain.setValueAtTime(0.075, now + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.0006, now + i * 0.11 + 0.65);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.7);
    });
  }

  public dispose(): void {
    this.isPlaying = false;
    this.stopLoops();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.coastalBus = null;
    this.pinkNoiseBuffer = null;
  }
}

export const soundEngine = new SoundEngine();
