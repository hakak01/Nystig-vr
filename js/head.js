// PLACEHOLDER head, neck and shoulders. Thrown away in Phase 4 (real face model).
// All sizes here are visual only, not medical numbers.
import * as THREE from 'three';
import { EYE } from './anatomy.js';
import { lowerLid } from './lids.js';

const SKIN = new THREE.MeshStandardMaterial({ color: 0xd2a084, roughness: 0.6, side: THREE.DoubleSide });
const HALF = { x: 0.078, y: 0.112, z: 0.098 }; // head half-width, half-height, half-depth
const N = 2 / 0.85;                             // "squircle" power: flatter face than a sphere
const LID = EYE.radius + 0.0018;                // skin shell over the eyeball (outside the moving lid)
// Eye opening half-angles (radians). Lower edge = lower lid from SPEC §8 (MRD1 + fissure);
// the top is high enough for the moving upper lid (lid-mesh.js) in full up gaze.
const SLIT = { side: 1.1, up: 0.85, down: (-lowerLid(LID) * Math.PI) / 180 };
const EYE_DEPTH = 0.0125;                       // eye centre behind the face surface

// Front surface depth of the head shape at (x, y), measured from the head centre.
const surfaceZ = (x, y) => HALF.z * Math.pow(1 - Math.abs(x / HALF.x) ** N - Math.abs(y / HALF.y) ** N, 1 / N);

// Angles from 0..total, with segments `factor` times smaller inside the dense ranges.
function spacing(n, total, dense, factor, start = 0) {
  const steps = 4000, cum = [0];
  for (let i = 1; i <= steps; i++) {
    const a = start + (total * (i - 0.5)) / steps;
    cum.push(cum[i - 1] + (dense.some(([lo, hi]) => a >= lo && a <= hi) ? factor : 1));
  }
  const out = [];
  for (let k = 0, i = 0; k <= n; k++) {
    const target = (cum[steps] * k) / n;
    while (i < steps && cum[i + 1] < target) i++;
    out.push(start + (total * i) / steps);
  }
  return out;
}

// Unit sphere as a lat-long grid, finer around the eyes. Seam at the back.
function eyeDenseSphere() {
  const D = Math.PI / 180;
  const thetas = spacing(90, Math.PI, [[80 * D, 96 * D]], 6);
  const phis = spacing(160, 2 * Math.PI, [[-42 * D, 42 * D]], 5, -Math.PI);
  const pos = [], idx = [], cols = phis.length;
  for (const t of thetas) for (const f of phis) pos.push(Math.sin(t) * Math.sin(f), Math.cos(t), Math.sin(t) * Math.cos(f));
  for (let i = 0; i < thetas.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j, b = a + cols, c = b + 1, d = a + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

// Map a unit-sphere geometry onto the flattened head shape.
function squircle(geo, half, centre) {
  const pos = geo.attributes.position;
  const sp = (v, h) => Math.sign(v) * Math.abs(v) ** (2 / N) * h;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, sp(pos.getX(i), half[0]) + centre.x, sp(pos.getY(i), half[1]) + centre.y, sp(pos.getZ(i), half[2]) + centre.z);
  }
  return geo;
}

// Wrap the skin over each eye and cut the eye opening.
function carveSockets(geo, eyes) {
  const pos = geo.attributes.position, inside = new Uint8Array(pos.count);
  const p = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    for (const e of eyes) {
      d.subVectors(p, e);
      const dist = d.length();
      if (dist > LID + 0.015) continue;
      let f = 2;
      if (d.z > 0 && dist < LID + 0.008) {
        const ax = Math.atan2(d.x, d.z), ay = Math.atan2(d.y, d.z);
        f = (ax / SLIT.side) ** 2 + (ay / (ay > 0 ? SLIT.up : SLIT.down)) ** 2;
        if (f < 1) { // inside the opening: move the point to the lid margin
          const k = 1 / Math.sqrt(Math.max(f, 1e-6));
          d.set(Math.tan(ax * k), Math.tan(ay * k), 1).normalize().multiplyScalar(LID);
          inside[i] = 1;
        }
      }
      if (f >= 1) { if (dist >= LID) continue; d.multiplyScalar(LID / dist); }
      p.addVectors(e, d);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
  }
  const idx = geo.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (!(inside[idx[i]] && inside[idx[i + 1]] && inside[idx[i + 2]])) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  geo.computeVertexNormals();
}

// eyeCentres: Vector3 positions in the patient frame (origin = between the eyes).
// Returns { head, body, pivot }: head turns about `pivot`; body (neck, shoulders) stays still.
export function buildHead(eyeCentres) {
  const group = new THREE.Group();
  const ex = Math.abs(eyeCentres[0].x);
  const centre = new THREE.Vector3(0, -0.005, -(surfaceZ(ex, 0.005) - EYE_DEPTH));

  const geo = squircle(eyeDenseSphere(), [HALF.x, HALF.y, HALF.z], centre);
  carveSockets(geo, eyeCentres);
  group.add(new THREE.Mesh(geo, SKIN));

  const add = (geom, mat, x, y, z, s = [1, 1, 1], rx = 0) => {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, y, z); m.scale.set(...s); m.rotation.x = rx;
    group.add(m); return m;
  };
  const ball = new THREE.SphereGeometry(1, 32, 24);
  const front = (y) => centre.z + surfaceZ(0, y - centre.y);
  add(new THREE.ConeGeometry(0.012, 0.042, 24), SKIN, 0, -0.028, front(-0.028) - 0.004, [0.8, 1, 1.1], -0.42); // nose
  add(ball, new THREE.MeshStandardMaterial({ color: 0xb06a5e, roughness: 0.5 }), 0, -0.072, front(-0.072) - 0.002, [0.022, 0.006, 0.007]); // lips
  for (const s of [-1, 1]) add(ball, SKIN, s * (HALF.x + 0.002), -0.012, centre.z + 0.004, [0.011, 0.03, 0.019]); // ears

  const hairGeo = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-0.45);
  squircle(hairGeo, [HALF.x + 0.004, HALF.y + 0.006, HALF.z + 0.005], centre).computeVertexNormals();
  add(hairGeo, new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.9 }), 0, 0, 0);

  // Neck and shoulders do not turn with the head.
  const head = group;
  const body = new THREE.Group();
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.14, 32), SKIN);
  neck.position.set(0, -0.15, centre.z - 0.01);
  const gown = new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ color: 0x7c9cbe, roughness: 0.8 }));
  gown.position.set(0, -0.27, centre.z - 0.02); gown.scale.set(0.2, 0.09, 0.11);
  body.add(neck, gown);
  // Head yaw axis: vertical line through the midpoint between the ear canals (Medendorp 1998).
  const pivot = new THREE.Vector3(0, -0.012, centre.z + 0.004);
  return { head, body, pivot, skin: SKIN };
}
