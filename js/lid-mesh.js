// PLACEHOLDER upper lid: a thin skin shell over one eye that turns about the eye's
// left-right axis. Replaced by the face model's own lids. Sizes are display choices.
import * as THREE from 'three';
import { EYE } from './anatomy.js';

export const LID_R = EYE.radius + 0.00135; // clear of the corneal apex (~13.1 mm), under the skin (13.8 mm)
const SPAN = 1.35;                         // shell reaches ±1.35 rad sideways from the mid-line
const TALL = 1.9;                          // shell height above the margin (rad)

// Grid on a sphere of radius r: a = sideways angle, e = elevation about the x axis (0 = margin).
function shell(r, e1, rows) {
  const cols = 32, pos = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const e = (e1 * i) / rows;
    for (let j = 0; j <= cols; j++) {
      const a = -SPAN + (2 * SPAN * j) / cols;
      pos.push(r * Math.sin(a), r * Math.cos(a) * Math.sin(e), r * Math.cos(a) * Math.cos(e));
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const p = i * (cols + 1) + j, q = p + cols + 1;
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const LASH = new THREE.MeshStandardMaterial({ color: 0x24160f, roughness: 0.9, side: THREE.DoubleSide });
let geos;

// Returns a group placed at the eye centre; lid.setAngle(deg) puts the margin at that elevation.
export function createLid(skin) {
  geos ??= { skin: shell(LID_R, TALL, 18), lash: shell(LID_R + 0.0002, 0.06, 1) };
  const lid = new THREE.Group();
  lid.add(new THREE.Mesh(geos.skin, skin), new THREE.Mesh(geos.lash, LASH));
  lid.setAngle = (deg) => { lid.rotation.x = (-deg * Math.PI) / 180; };
  return lid;
}
