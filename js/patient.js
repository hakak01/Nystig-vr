// The patient: placeholder head + our own eyes. The head turns on the neck (Phase 3).
// Patient frame: origin midway between the eye centres, facing +Z, patient's right = -X.
import * as THREE from 'three';
import { IPD } from './anatomy.js';
import { buildHead } from './head.js';
import { createEye } from './eye.js';
import { makeScleraTexture } from './eye-textures.js';
import { createLid, LID_R } from './lid-mesh.js';

export function buildPatient() {
  const group = new THREE.Group();
  const right = new THREE.Vector3(-IPD / 2, 0, 0);
  const left = new THREE.Vector3(IPD / 2, 0, 0);
  const { head, body, pivot, skin } = buildHead([right, left]);
  // headNode sits on the yaw axis and turns; `inner` puts the patient frame back in place.
  const headNode = new THREE.Group();
  headNode.position.copy(pivot);
  const inner = new THREE.Group();
  inner.position.copy(pivot).negate();
  headNode.add(inner);
  inner.add(head);
  group.add(body, headNode);

  const sclera = makeScleraTexture();
  // Iris naevus at different clock positions (examiner's view) in each eye.
  const eyes = {
    right: createEye({ scleraTexture: sclera, seed: 11, markClock: 2 }),
    left: createEye({ scleraTexture: sclera, seed: 29, markClock: 7 }),
  };
  eyes.right.position.copy(right);
  eyes.left.position.copy(left);
  inner.add(eyes.right, eyes.left);
  // Upper lids (placeholder): margin angle in degrees, see lids.js.
  const lids = { right: createLid(skin), left: createLid(skin) };
  lids.right.position.copy(right);
  lids.left.position.copy(left);
  inner.add(lids.right, lids.left);
  const setLids = (r, l) => { lids.right.setAngle(r); lids.left.setAngle(l); };

  // Occluder card for the cover test, held just in front of the covered eye.
  const cardGeo = new THREE.PlaneGeometry(0.045, 0.055);
  const cardMat = new THREE.MeshStandardMaterial({ color: 0x30343a, side: THREE.DoubleSide });
  const cards = { right: new THREE.Mesh(cardGeo, cardMat), left: new THREE.Mesh(cardGeo, cardMat) };
  for (const k of ['right', 'left']) {
    cards[k].position.set(eyes[k].position.x, 0, 0.045);
    cards[k].visible = false;
    inner.add(cards[k]);
  }
  const setCover = (c) => { cards.right.visible = c === 'right'; cards.left.visible = c === 'left'; };
  // yaw in degrees, + = head turned to the patient's right (nose toward -X).
  const setYaw = (deg) => { headNode.rotation.y = (-deg * Math.PI) / 180; };
  return { group, eyes, setCover, headNode, pivot, setYaw, setLids, lidRadius: LID_R };
}
