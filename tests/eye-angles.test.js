import test from 'node:test';
import assert from 'node:assert/strict';
import { Euler, Vector3 } from '../lib/three.module.js';
import { anglesToEuler, fickAnglesTo } from '../js/eye-angles.js';

const rotate = (vec, a) => {
  const e = anglesToEuler(a.h, a.v, a.t ?? 0);
  return vec.clone().applyEuler(new Euler(e.x, e.y, e.z, 'YXZ'));
};

test('eye aims exactly at a target up and to the patient\'s right', () => {
  const target = new Vector3(-0.2, 0.1, 0.5); // patient's right is -X
  const a = fickAnglesTo(target.x, target.y, target.z);
  assert.ok(a.h > 0, 'h should be positive (patient right)');
  assert.ok(a.v > 0, 'v should be positive (up)');
  assert.ok(rotate(new Vector3(0, 0, 1), a).angleTo(target) < 1e-9);
});

test('positive torsion moves the top of the iris toward the patient\'s right ear', () => {
  const top = rotate(new Vector3(0, 1, 0), { h: 0, v: 0, t: 10 });
  assert.ok(top.x < 0, 'top pole should move to -X (patient right)');
});
