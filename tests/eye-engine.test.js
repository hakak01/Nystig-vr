import test from 'node:test';
import assert from 'node:assert/strict';
import { createEyeEngine } from '../js/eye-engine.js';
import { peakVelocity, duration } from '../js/saccade.js';
import { engineAt, run, slowVel, quick, DT } from './sim.js';

const BASE = { latency: 0.2, beatDeg: 2, preferredEye: 'right' };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

test('fixation: saccade starts after the latency and follows the main sequence', () => {
  const e = engineAt(BASE);
  e.setTarget({ h: 10, v: 0 }, undefined, { jump: true });
  const s = run(e, 0.6);
  const at = (t) => s.find((x) => x.t - s[0].t + DT >= t - 1e-9).G.h;
  assert.ok(Math.abs(at(0.19)) < 0.01, 'no movement before the latency');
  assert.ok(near(at(0.2 + duration(10) + 0.01), 10, 0.05), 'lands on target');
  let peak = 0;
  for (let i = 1; i < s.length; i++) peak = Math.max(peak, (s[i].G.h - s[i - 1].G.h) / DT);
  assert.ok(near(peak / peakVelocity(10), 1, 0.03), `peak ${peak}`);
});

test('smooth pursuit: eye speed = 0.9 × target speed, with catch-up saccades', () => {
  const e = engineAt(BASE, -20);
  const s = run(e, 2, (eng, t) => eng.setTarget({ h: -20 + 20 * t, v: 0 }));
  assert.ok(near(slowVel(s.slice(250)), 18, 0.5), `pursuit ${slowVel(s.slice(250))}`);
  assert.ok(e.events.some((x) => x.kind === 'refix'), 'catch-up saccade');
});

test('eyes stay inside the movement range (Lee 2019)', () => {
  for (const [h, v] of [[60, 0], [-60, 0], [0, 40], [0, -60]]) {
    const e = engineAt(BASE, h, v);
    const { right, left } = e.eyes();
    for (const eye of [right, left]) {
      assert.ok(eye.h <= 44 && eye.h >= -44 && eye.v <= 28 && eye.v >= -47, JSON.stringify(eye));
    }
  }
});

// Right vestibular neuritis: slow phase to the right, quick phases to the left.
const NEURITIS = { ...BASE, spont: { h: 8, v: 0, t: 4 }, fixFactor: 0.4, alexander: 0.1, noReverse: true };

test('neuritis (right): beats left in every gaze position, with and without fixation', () => {
  for (const frenzel of [false, true]) {
    for (const g of [-30, 0, 30]) {
      const e = engineAt(NEURITIS, g, 0, { frenzel });
      run(e, 10);
      const q = quick(e);
      assert.ok(q.length > 0, `beats at ${g}°, frenzel ${frenzel}`);
      assert.ok(q.every((x) => x.h < 0), `all quick phases leftward at ${g}°`);
    }
  }
});

test("neuritis: Alexander's law and stronger without fixation; torsion not suppressed", () => {
  const spv = (g, frenzel) => slowVel(run(engineAt(NEURITIS, g, 0, { frenzel }), 5));
  assert.ok(spv(-30, false) > spv(0, false) && spv(0, false) > spv(30, false), 'higher looking left');
  assert.ok(spv(0, true) > 2 * spv(0, false), 'rises without fixation');
  const tor = (frenzel) => slowVel(run(engineAt(NEURITIS, 0, 0, { frenzel }), 5), 't');
  assert.ok(tor(false) > 0 && near(tor(false), tor(true), 0.2), 'torsion same with fixation');
});

test('neuritis: weak nystagmus fades toward the slow phase but never reverses', () => {
  const weak = { ...NEURITIS, spont: { h: 3, v: 0, t: 1.5 }, alexander: 0.15 };
  const e = engineAt(weak, 35, 0, { frenzel: true });
  run(e, 10);
  assert.ok(quick(e).every((x) => x.h <= 0));
});

test('central gaze-evoked nystagmus: direction changes with gaze, fixation has no effect', () => {
  const GEN = { ...BASE, genTau: 3 };
  for (const [g, dir] of [[30, 1], [-30, -1]]) {
    const e = engineAt(GEN, g);
    run(e, 5);
    assert.ok(quick(e).length > 0 && quick(e).every((x) => Math.sign(x.h) === dir), `beats ${dir} at ${g}°`);
  }
  const centre = engineAt(GEN, 0);
  run(centre, 5);
  assert.equal(quick(centre).length, 0, 'no nystagmus looking straight ahead');
  const a = slowVel(run(engineAt(GEN, 30), 5)), b = slowVel(run(engineAt(GEN, 30, 0, { frenzel: true }), 5));
  assert.ok(near(a, b, 0.05 * Math.abs(a)), `fixation ${a} vs ${b}`);
});

test('healthy: no nystagmus at 30°, small end-point beats only at extreme gaze', () => {
  const H = { ...BASE, beatDeg: 0.75, endPoint: { onset: 38, spv: 0.75 } };
  const e30 = engineAt(H, 30);
  run(e30, 10);
  assert.equal(quick(e30).length, 0);
  const e44 = engineAt(H, 44);
  run(e44, 10);
  const q = quick(e44);
  assert.ok(q.length >= 6 && q.length <= 14, `~1 Hz, got ${q.length} in 10 s`);
  assert.ok(q.every((x) => x.h > 0 && near(x.size, 0.75, 0.1)), 'small beats toward gaze');
});

test('skew + alternate cover test: the newly uncovered eye re-fixates vertically', () => {
  const e = engineAt({ ...BASE, skew: 2 });   // right eye 2° higher, right eye fixing
  assert.ok(near(e.eyes().right.v, 0, 0.01) && near(e.eyes().left.v, -2, 0.01));
  e.setViewing({ cover: 'right' });            // left eye must take up fixation
  run(e, 1);
  let r = e.events.filter((x) => x.kind === 'refix');
  assert.ok(r.length === 1 && near(r[0].v, 2, 0.01), 'left eye moves up 2°');
  assert.ok(near(e.eyes().left.v, 0, 0.05) && near(e.eyes().right.v, 2, 0.05));
  e.events.length = 0;
  e.setViewing({ cover: 'left' });             // right eye uncovered, sits 2° high
  run(e, 1);
  r = e.events.filter((x) => x.kind === 'refix');
  assert.ok(r.length === 1 && near(r[0].v, -2, 0.01), 'right eye moves down 2°');
  assert.ok(near(e.eyes().right.v, 0, 0.05));
});

test('no skew: cover test shows no movement', () => {
  const e = engineAt(BASE);
  e.setViewing({ cover: 'right' });
  run(e, 1);
  e.setViewing({ cover: 'left' });
  run(e, 1);
  assert.equal(e.events.length, 0);
});
