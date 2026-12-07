import test from 'node:test';
import assert from 'node:assert/strict';
import { LID, BLINK, upperLid, upperRest, lowerLid, blinkClosure, createLids } from '../js/lids.js';
import { JITTER, createJitter } from '../js/jitter.js';
import { makeRng } from '../js/rng.js';

const R = 0.0135, mm = (deg) => R * Math.sin((deg * Math.PI) / 180) * 1000;

test('lids in primary gaze: MRD1 4.15 mm, fissure 10.6 mm (SPEC §8)', () => {
  assert.ok(Math.abs(mm(upperRest(R)) - 4.15) < 1e-6);
  assert.ok(Math.abs(mm(upperRest(R)) - mm(lowerLid(R)) - 10.6) < 1e-6);
});

test('upper lid follows vertical gaze 1:1, plus 1 mm extra drop in down gaze', () => {
  assert.ok(Math.abs(upperLid(20, R) - (upperRest(R) + 20)) < 1e-9);
  const extra = upperRest(R) - 30 - upperLid(-30, R);          // degrees
  assert.ok(Math.abs((extra * Math.PI) / 180 * R * 1000 - 1.0) < 1e-6);
  assert.ok(upperLid(-15, R) > upperLid(-30, R));
});

test('lid lags the eye by 5 ms', () => {
  const lids = createLids(() => 0.999);                        // no blink for a long time
  const dt = 0.001;
  for (let i = 0; i < 20; i++) lids.step(dt, 0, 0, R);
  let out;
  for (let i = 1; i <= 8; i++) {
    out = lids.step(dt, 10, 10, R);
    if (i === 4) assert.ok(out.right < upperRest(R) + 1, 'not moved at 4 ms');
  }
  assert.ok(Math.abs(out.right - upperLid(10, R)) < 1e-9, 'moved by 8 ms');
  assert.ok(LID.delay === 0.005);
});

test('blink: closes fully in 100 ms, open again at 320 ms', () => {
  assert.equal(blinkClosure(BLINK.close), 1);
  assert.ok(blinkClosure(0.05) > 0 && blinkClosure(0.05) < 1);
  assert.ok(blinkClosure(0.2) > 0 && blinkClosure(0.2) < 1);
  assert.equal(blinkClosure(BLINK.close + BLINK.open), 0);
});

test('blinks: ~17 per minute, all complete, upper lid reaches the lower lid', () => {
  const lids = createLids(makeRng(5)), dt = 1 / 60;
  let blinks = 0, was = false, minLid = Infinity;
  for (let i = 0; i < 60 * 60 * 10; i++) {                     // 10 minutes
    const o = lids.step(dt, 0, 0, R);
    const shut = o.closure > 0.99;
    if (shut && !was) blinks++;
    was = shut; minLid = Math.min(minLid, o.right);
  }
  assert.ok(Math.abs(blinks / 10 - 17) < 2.5, `rate ${blinks / 10}/min`);
  assert.ok(minLid <= lowerLid(R));
});

test('jitter: ~1 microsaccade/s, 0.1–0.3°, stays within 0.3° of the aim', () => {
  const j = createJitter(makeRng(9)), dt = 0.002;
  let prev = { h: 0, v: 0, n: 0 }, start = null, maxOff = 0;
  const sizes = [];
  for (let i = 0; i < 300 / dt; i++) {                         // 5 minutes
    const o = j.step(dt);
    if (o.n !== prev.n) {                                      // a new jump starts: close the last one
      if (start) sizes.push(Math.hypot(prev.h - start.h, prev.v - start.v));
      start = prev;
    }
    prev = o;
    maxOff = Math.max(maxOff, Math.hypot(o.h, o.v));
  }
  const count = prev.n;
  assert.ok(Math.abs(count / 300 - JITTER.perSec) < 0.15, `rate ${count / 300}/s`);
  for (const s of sizes) assert.ok(s > 0.1 - 1e-6 && s < 0.3 + 1e-6, `size ${s}`);
  assert.ok(maxOff <= 0.3 + 1e-6);
});
