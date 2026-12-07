import test from 'node:test';
import assert from 'node:assert/strict';
import { createFaceDeform } from '../js/face-deform.js';

const D = Math.PI / 180, EX = 0.0315, R = 0.0135;
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
// Point on the lid sphere of an eye at elevation el (deg), straight ahead.
const lidPt = (side, el) => [side * EX, R * Math.sin(el * D), R * Math.cos(el * D)];

test('face at rest: no lid change and no yaw leaves every vertex in place', () => {
  const pos = new Float32Array([...lidPt(1, 18), 0.01, 0.1, 0.05, 0, -0.2, 0]);
  const f = createFaceDeform({ pos, yawW: new Float32Array([1, 1, 0]), lidU: new Float32Array([1, 0, 0]), eyeX: EX, pivot: { x: 0, y: 0, z: -0.08 } });
  f.apply({});
  for (let i = 0; i < pos.length; i++) near(f.pos[i], pos[i]);
});

test('lid weight 1 turns about its own eye centre: blink to -29 deg keeps the lid radius', () => {
  const pos = new Float32Array([...lidPt(-1, 18), ...lidPt(1, 18)]);
  const f = createFaceDeform({ pos, lidU: new Float32Array([1, 1]), eyeX: EX, pivot: { x: 0, y: 0, z: 0 } });
  f.apply({ upR: -47, upL: 0 });                  // right lid closes, left stays
  const [x, y, z] = f.pos.slice(0, 3);
  near(x, -EX); near(Math.hypot(y, z), R); near(Math.atan2(y, z) / D, -29, 1e-4);
  near(Math.atan2(f.pos[4], f.pos[5]) / D, 18, 1e-4);
});

test('half lid weight moves half as far; lower-lid weight uses the lower angle', () => {
  const pos = new Float32Array([...lidPt(1, 30), ...lidPt(1, -29)]);
  const f = createFaceDeform({ pos, lidU: new Float32Array([0.5, 0]), lidL: new Float32Array([0, 1]), eyeX: EX, pivot: { x: 0, y: 0, z: 0 } });
  f.apply({ upL: 20, loL: -4 });
  near(Math.atan2(f.pos[1], f.pos[2]) / D, 40, 1e-4);
  near(Math.atan2(f.pos[4], f.pos[5]) / D, -33, 1e-4);
});

test('head yaw: weight 1 turns like the rigid head (nose to patient right = -X), 0 stays, 0.5 half', () => {
  const pv = { x: 0, y: -0.02, z: -0.085 };
  const pos = new Float32Array([0, 0, 0.1, 0, -0.15, 0, 0, -0.1, 0.05]);
  const f = createFaceDeform({ pos, nrm: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), yawW: new Float32Array([1, 0, 0.5]), eyeX: EX, pivot: pv });
  f.apply({ yaw: 20 });
  const r = 0.1 + 0.085;
  near(f.pos[0], -r * Math.sin(20 * D)); near(f.pos[2], pv.z + r * Math.cos(20 * D));
  near(f.nrm[0], -Math.sin(20 * D)); near(Math.hypot(f.nrm[0], f.nrm[1], f.nrm[2]), 1);
  near(f.pos[3], 0); near(f.pos[5], 0);
  near(Math.atan2(-f.pos[6], f.pos[8] - pv.z) / D, 10, 1e-4);
});

test('lid vertex also turns with the head; yaw-only vertices update only when yaw changes', () => {
  const pos = new Float32Array([...lidPt(1, 18), 0, 0, 0.1]);
  const f = createFaceDeform({ pos, yawW: new Float32Array([1, 1]), lidU: new Float32Array([1, 0]), eyeX: EX, pivot: { x: 0, y: 0, z: 0 } });
  assert.equal(f.apply({ yaw: 10, upL: -10 }), true);
  near(f.pos[1], R * Math.sin(8 * D));            // lid at 18 - 10 = 8 deg; yaw keeps the height
  near(Math.hypot(f.pos[0], f.pos[1], f.pos[2]), Math.hypot(...lidPt(1, 18)));
  const hair = createFaceDeform({ pos: new Float32Array([0, 0.1, 0]), yawW: new Float32Array([1]), eyeX: EX, pivot: { x: 0, y: 0, z: 0 } });
  assert.equal(hair.apply({ yaw: 5 }), true);
  assert.equal(hair.apply({ yaw: 5 }), false);
});

test('moved lid vertices get normals rebuilt from their triangles (copies at seams share one)', () => {
  // Two triangles of a square facing +Z in front of the left eye; vertex 3 is a seam copy of vertex 0.
  const z = 0.0135, pos = new Float32Array([EX, 0, z, EX + 0.004, 0, z, EX, 0.004, z, EX, 0, z, EX + 0.004, 0.004, z]);
  const index = new Uint16Array([0, 1, 2, 3, 4, 2]);
  const nrm = new Float32Array(15).fill(0).map((v, i) => (i % 3 === 2 ? 1 : 0));
  const f = createFaceDeform({ pos, nrm, lidU: new Float32Array([1, 1, 1, 1, 1]), eyeX: EX, pivot: { x: 0, y: 0, z: 0 }, index });
  f.apply({ upL: -90 });                         // square turns 90 deg down: it now faces -Y
  for (const v of [0, 3]) { near(f.nrm[3 * v], 0); near(f.nrm[3 * v + 1], -1); near(f.nrm[3 * v + 2], 0); }
});
