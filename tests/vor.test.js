// Head impulse test: VOR gain per side, catch-up saccades, impulse measurement (SPEC §6, §8, §10).
import test from 'node:test';
import assert from 'node:assert/strict';
import { impulseMove, smoothMove } from '../js/head-motion.js';
import { makeProfile } from '../js/eye-profiles.js';
import { makeRng } from '../js/rng.js';
import { engineAt, turnHead, DT } from './sim.js';

const BASE = { latency: 0.2, beatDeg: 2, preferredEye: 'right' };
const HEALTHY = { ...BASE, vor: { normal: 1 } };
const rightVN = (lesion = 0.3, extra = {}) => ({
  ...BASE, spont: { h: 8, v: 0, t: 4 }, fixFactor: 0.4, alexander: 0.1, noReverse: true,
  vor: { normal: 1, lesion, side: 'right', ...extra },
});

// One impulse from the centre (dir +1 = patient's right), then 0.6 s more.
function impulse(params, dir, amp = 15, vel = 180) {
  const e = engineAt(params);
  const m = impulseMove(0, dir * amp, vel);
  const samples = turnHead(e, m.dur + 0.6, (t) => m.at(t));
  return { e, imp: e.impulses.at(-1), samples, m };
}
const catchUps = (imp) => imp.saccades.filter((s) => s.kind !== 'quick');

test('healthy: gain ≈ 1 both ways, eyes stay on target, no catch-up saccades', () => {
  for (const dir of [1, -1]) {
    const { e, imp } = impulse(HEALTHY, dir);
    assert.equal(imp.dir, dir > 0 ? 'right' : 'left');
    assert.ok(Math.abs(imp.gain - 1) < 0.05, `gain ${imp.gain}`);
    assert.ok(Math.abs(imp.amp - 15) < 0.5 && Math.abs(imp.peakVel - 180) < 5, `${imp.amp} ${imp.peakVel}`);
    assert.equal(catchUps(imp).length, 0);
    assert.ok(Math.abs(e.state.G.h + 15 * dir) < 0.3, 'eye on the world-fixed target');
  }
});

test('VOR starts 12 ms after the head (Della Santina 2002)', () => {
  const { samples } = impulse(HEALTHY, 1);
  const first = samples.findIndex((s) => Math.abs(s.G.h) > 1e-6);
  assert.ok(Math.abs(first * DT - 0.012) <= DT, `delay ${first * DT}`);
});

test('right neuritis: low gain + overt saccade on rightward impulses only', () => {
  const r = impulse(rightVN(), 1).imp;
  assert.ok(r.gain < 0.7 && Math.abs(r.gain - 0.3) < 0.1, `right gain ${r.gain}`);
  const overt = catchUps(r)[0];
  assert.ok(overt && overt.kind === 'refix' && !overt.during && overt.t > r.t1, 'overt, after the head stops');
  assert.ok(overt.h < 0 && Math.abs(overt.size - 0.7 * 15) < 2, `leftward, size ${overt.size}`);
  assert.ok(overt.t > 0.18 && overt.t < 0.38, `timing ${overt.t} (Anson 2016: 303 ± 75 ms)`);

  const l = impulse(rightVN(), -1).imp;
  assert.ok(Math.abs(l.gain - 1) < 0.08, `left gain ${l.gain}`);
  assert.equal(catchUps(l).filter((s) => s.size > 1).length, 0);
});

test('lower gain -> bigger and earlier overt saccade (Anson 2016)', () => {
  const a = catchUps(impulse(rightVN(0.3), 1).imp)[0];
  const b = catchUps(impulse(rightVN(0.6), 1).imp)[0];
  assert.ok(a.size > b.size + 3 && a.t <= b.t, `${a.size}/${a.t} vs ${b.size}/${b.t}`);
});

test('lesion gain falls with faster impulses; slow head turns look normal (Weber 2008)', () => {
  const slow = impulse(rightVN(), 1, 15, 100).imp.gain;
  const fast = impulse(rightVN(), 1, 15, 250).imp.gain;
  assert.ok(slow > fast + 0.15, `100°/s ${slow} vs 250°/s ${fast}`);
  const e = engineAt(rightVN());
  const m = smoothMove(0, 15, 1.5);
  turnHead(e, 2, (t) => m.at(t));
  assert.equal(e.events.filter((x) => x.kind === 'refix' && x.size > 1).length, 0, 'no big catch-up saccade');
});

test('covert saccades: during the turn, 40-130 ms after onset, lesion side only', () => {
  const on = (rand) => rightVN(0.3, { covert: true });
  const { imp } = impulse({ ...on(), rand: () => 0 }, 1);
  const c = catchUps(imp)[0];
  assert.ok(c.kind === 'covert' && c.during && c.t >= 0.04 && c.t <= 0.13 + DT, `${c.kind} ${c.t}`);
  assert.equal(catchUps(impulse({ ...on(), rand: () => 0.99 }, 1).imp)[0].kind, 'refix', '30%: none');
  assert.equal(catchUps(impulse({ ...on(), rand: () => 0 }, -1).imp).length, 0, 'healthy side');
});

test('profiles: VOR gains sampled inside SPEC §8 ranges', () => {
  const rng = makeRng(7);
  for (let i = 0; i < 50; i++) {
    const n = makeProfile('neuritis', rng, { covert: true }).vor;
    assert.ok(n.normal >= 0.9 && n.normal <= 1.05 && n.lesion >= 0.2 && n.lesion <= 0.6 && n.covert);
    const h = makeProfile('healthy', rng, { covert: true }).vor;
    assert.ok(h.lesion === null && !h.covert);
    assert.equal(makeProfile('gen', rng).vor.lesion, null, 'central: normal impulse');
  }
});
