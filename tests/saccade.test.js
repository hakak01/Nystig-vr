import test from 'node:test';
import assert from 'node:assert/strict';
import { peakVelocity, duration, profile } from '../js/saccade.js';

test('main sequence matches SPEC §8 formula', () => {
  assert.ok(Math.abs(peakVelocity(10) - 500 * (1 - Math.exp(-10 / 14))) < 1e-9);
  assert.ok(peakVelocity(30) > peakVelocity(10));
});

test('saccade shape: peak speed of the S-curve equals the main-sequence peak', () => {
  for (const amp of [2, 10, 30]) {
    const d = duration(amp);
    let peak = 0;
    for (let s = 0; s < 1; s += 0.001) peak = Math.max(peak, (profile(s + 0.001) - profile(s)) * amp / (0.001 * d));
    assert.ok(Math.abs(peak / peakVelocity(amp) - 1) < 0.02, `amp ${amp}: ${peak}`);
  }
  assert.equal(profile(0), 0);
  assert.equal(profile(1), 1);
});
