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

  // Occluder card for the cover test, held just in front of the covered eye.
  const cardGeo = new THREE.PlaneGeometry(0.045, 0.055);
  const cardMat = new THREE.MeshStandardMaterial({ color: 0x30343a, side: THREE.DoubleSide });
  const cards = { right: new THREE.Mesh(cardGeo, cardMat), left: new THREE.Mesh(cardGeo, cardMat) };
  for (const k of ['right', 'left']) {
    cards[k].position.set(eyes[k].position.x, 0, 0.045);
    cards[k].visible = false;
    group.add(cards[k]);
  }
  const setCover = (c) => { cards.right.visible = c === 'right'; cards.left.visible = c === 'left'; };
  return { group, eyes, setCover };
}
