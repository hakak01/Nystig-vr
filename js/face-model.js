// Loads the MakeHuman face model (assets/head/head.glb, built by tools/build_head.py) and moves it:
// lids and head turn via face-deform.js. Our own eyes (eye.js) sit in its sockets.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createFaceDeform } from './face-deform.js';
import { IPD } from './anatomy.js';

export function loadFace(url = './assets/head/head.glb') {
  return new GLTFLoader().loadAsync(url).then((gltf) => {
    const group = gltf.scene;
    let extras = null;
    group.traverse((o) => { if (o.userData?.earMid) extras = o.userData; });
    if (!extras) throw new Error('face model: missing earMid / lidRest');
    // Head-turn axis: vertical line midway between the ear canals (SPEC §8, Medendorp 1998).
    const pivot = new THREE.Vector3(...extras.earMid);
    const rest = { up: extras.lidRest[0], lo: extras.lidRest[1] };
    const parts = [];
    group.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, at = (n) => g.attributes[n]?.array ?? null;
      const d = createFaceDeform({ pos: at('position'), nrm: at('normal'), yawW: at('_yaw'),
        lidU: at('_lidu'), lidL: at('_lidl'), eyeX: IPD / 2, pivot, out: { pos: at('position'), nrm: at('normal') }, index: g.index?.array });
      o.frustumCulled = false;                    // vertices move; the stored bounds would be stale
      const m = o.material;
      m.metalness = 0;
      if (/short/i.test(o.name)) { m.transparent = false; m.depthWrite = true; m.alphaTest = 0.4; }
      else if (/eyebrow|eyelash/i.test(o.name)) { m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; o.renderOrder = 1; }
      parts.push({ g, d });
    });
    let yaw = 0;
    function update(lidR, lidL) {
      for (const { g, d } of parts) {
        if (!d.apply({ yaw, upR: lidR - rest.up, upL: lidL - rest.up })) continue;
        g.attributes.position.needsUpdate = true;
        if (g.attributes.normal) g.attributes.normal.needsUpdate = true;
      }
    }
    return { group, pivot, rest, setYaw: (deg) => { yaw = deg; }, update };
  });
}
