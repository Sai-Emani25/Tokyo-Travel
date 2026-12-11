import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeagullCallBurst,
  buildWaveCrashSpec,
  computeCoastalProximity,
} from './coastalAudioLogic';

test('coastal proximity rises smoothly from hillside street to coastal overlook', () => {
  const lowStreet = computeCoastalProximity(26);
  const midStreet = computeCoastalProximity(2);
  const promenade = computeCoastalProximity(-26);

  assert.equal(lowStreet, 0.25);
  assert.ok(midStreet > lowStreet && midStreet < promenade);
  assert.equal(promenade, 1);
});

test('buildWaveCrashSpec produces valid stereo envelope and cutoff sweeps', () => {
  let seed = 0.25;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const near = buildWaveCrashSpec(rand, 1.0);
  const far = buildWaveCrashSpec(rand, 0.25);

  assert.ok(near.swellSec >= 0.85 && near.recedeSec >= 2.1);
  assert.ok(near.peakCutoffHz > 950);
  assert.ok(near.pan >= -0.6 && near.pan <= 0.6);
  assert.ok(near.gain > far.gain);
});

test('buildSeagullCallBurst generates 1-2 distant gull cries with rising-falling pitch contour', () => {
  let i = 0;
  const seq = [0.7, 0.3, 0.5, 0.4, 0.8, 0.2, 0.6, 0.5, 0.3, 0.4, 0.7, 0.2];
  const rand = () => seq[i++ % seq.length];
  const burst = buildSeagullCallBurst(rand, 0.9);

  assert.ok(burst.length === 1 || burst.length === 2);
  for (const call of burst) {
    assert.ok(call.peakFreqHz > call.baseFreqHz);
    assert.ok(call.endFreqHz < call.baseFreqHz);
    assert.ok(call.pan >= -0.85 && call.pan <= 0.85);
    assert.ok(call.gain > 0);
  }
});
