// The patient: placeholder head + our own eyes.
// Patient frame: origin midway between the eye centres, facing +Z, patient's right = -X.
import * as THREE from 'three';
import { IPD } from './anatomy.js';
import { buildHead } from './head.js';
import { createEye } from './eye.js';
import { makeScleraTexture } from './eye-textures.js';

export function buildPatient() {
  const group = new THREE.Group();
  const right = new THREE.Vector3(-IPD / 2, 0, 0);
  const left = new THREE.Vector3(IPD / 2, 0, 0);
  group.add(buildHead([right, left]));

  const sclera = makeScleraTexture();
  // Iris naevus at different clock positions (examiner's view) in each eye.
  const eyes = {
    right: createEye({ scleraTexture: sclera, seed: 11, markClock: 2 }),
    left: createEye({ scleraTexture: sclera, seed: 29, markClock: 7 }),
  };
  eyes.right.position.copy(right);
  eyes.left.position.copy(left);
  group.add(eyes.right, eyes.left);
  return { group, eyes };
}
