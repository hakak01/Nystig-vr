import test from 'node:test';
import assert from 'node:assert/strict';
import { impulseMove, practiceScript, checkImpulse } from '../js/head-motion.js';

test('practice impulse: peak speed and acceleration as set', () => {
  const m = impulseMove(0, 15, 180);
  let vMax = 0, aMax = 0, vPrev = 0;
  const dt = 1e-4;
  for (let t = dt; t <= m.dur; t += dt) {
    const v = (m.at(t) - m.at(t - dt)) / dt;
    vMax = Math.max(vMax, v); aMax = Math.max(aMax, Math.abs(v - vPrev) / dt); vPrev = v;
  }
  assert.ok(Math.abs(vMax - 180) < 1, `peak ${vMax}`);
  assert.ok(Math.abs(aMax - m.peakAcc) / m.peakAcc < 0.02 && m.peakAcc < 4000, `acc ${aMax} ${m.peakAcc}`);
});

test('practice script: impulse, hold, slow return to the centre', () => {
  const s = practiceScript(0, -1, 15, 180);
  assert.equal(s.at(0), 0);
  assert.ok(Math.abs(s.at(0.5) + 15) < 1e-9, 'held at 15° to the left');
  assert.ok(Math.abs(s.at(s.dur)) < 1e-9, 'back at the centre');
});

test('impulse check: slow, big, same direction, same timing', () => {
  const ok = { dir: 'right', peakVel: 180, amp: 15, t0: 0 };
  assert.deepEqual(checkImpulse(ok), []);
  assert.match(checkImpulse({ ...ok, peakVel: 80 }).join(), /too slow/);
  assert.match(checkImpulse({ ...ok, amp: 25 }).join(), /too big/);
  const prev = [{ ...ok, t0: 0 }, { ...ok, t0: 2 }];
  const w = checkImpulse({ ...ok, t0: 4 }, prev).join();
  assert.match(w, /direction/); assert.match(w, /timing/);
  assert.deepEqual(checkImpulse({ ...ok, dir: 'left', t0: 5 }, prev), []);
});
