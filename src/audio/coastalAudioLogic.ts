import { WORLD_CONSTANTS } from '../game/worldLogic';

export interface SeagullCallSpec {
  baseFreqHz: number;
  peakFreqHz: number;
  endFreqHz: number;
  durationSec: number;
  pan: number;
  echoDelaySec: number;
  gain: number;
}

export interface WaveCrashSpec {
  swellSec: number;
  recedeSec: number;
  peakCutoffHz: number;
  pan: number;
  gain: number;
}

/**
 * Computes coastal audio intensity [0.25 .. 1.0] from the player's Z position.
 * Lower hillside street gets a gentle distant ocean bed; Zone B promenade gets full surf & gulls.
 */
export function computeCoastalProximity(worldZ: number): number {
  const startZ = WORLD_CONSTANTS.SLOPE_START_Z; // 26
  const coastZ = WORLD_CONSTANTS.SLOPE_END_Z - 6; // -22
  const t = (startZ - worldZ) / (startZ - coastZ);
  const clamped = Math.max(0, Math.min(1, t));
  return Number((0.25 + clamped * 0.75).toFixed(4));
}

export function buildWaveCrashSpec(rand: () => number, proximity: number): WaveCrashSpec {
  const prox = Math.max(0.1, Math.min(1, proximity));
  const swellSec = 0.85 + rand() * 0.55;
  const recedeSec = 2.1 + rand() * 1.1;
  const peakCutoffHz = 950 + rand() * 650 * prox;
  const pan = (rand() * 2 - 1) * 0.55;
  const gain = (0.14 + rand() * 0.1) * (0.45 + 0.55 * prox);
  return {
    swellSec,
    recedeSec,
    peakCutoffHz,
    pan,
    gain,
  };
}

export function buildSeagullCallBurst(rand: () => number, proximity: number): SeagullCallSpec[] {
  const prox = Math.max(0.1, Math.min(1, proximity));
  const count = rand() > 0.45 ? 2 : 1;
  const basePan = (rand() * 2 - 1) * 0.72;
  const basePitch = 1480 + rand() * 520;
  const calls: SeagullCallSpec[] = [];

  for (let i = 0; i < count; i++) {
    const pitch = basePitch * (1 - i * 0.06 + (rand() - 0.5) * 0.04);
    calls.push({
      baseFreqHz: pitch,
      peakFreqHz: pitch * (1.22 + rand() * 0.08),
      endFreqHz: pitch * (0.64 + rand() * 0.07),
      durationSec: 0.34 + rand() * 0.14,
      pan: Math.max(-0.85, Math.min(0.85, basePan + (rand() - 0.5) * 0.12)),
      echoDelaySec: 0.21 + rand() * 0.07,
      gain: (0.022 + rand() * 0.014) * (0.35 + 0.65 * prox),
    });
  }

  return calls;
}
