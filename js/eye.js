// One eyeball: sclera (with a hole at the front), iris disc, clear corneal bulge.
// The returned group rotates about the eye centre. Use eye.setAngles(h, v, t).
import * as THREE from 'three';
import { EYE } from './anatomy.js';
import { anglesToEuler } from './eye-angles.js';
import { makeIrisTexture } from './eye-textures.js';

const { radius: R, limbusRadius: RL, corneaRadius: RC, chamberDepth: ACD, pupilRadius: RP } = EYE;
const LIMBUS_Z = Math.sqrt(R * R - RL * RL);              // limbus plane
const APEX_Z = LIMBUS_Z + RC - Math.sqrt(RC * RC - RL * RL); // corneal apex
const IRIS_Z = APEX_Z - ACD;                               // iris plane
const IRIS_DISC_R = Math.sqrt(R * R - IRIS_Z * IRIS_Z);    // disc fills the globe here

let shared;
function sharedParts(scleraTexture) {
  if (shared) return shared;
  const scleraGeo = new THREE.SphereGeometry(R, 64, 48, 0, Math.PI * 2, Math.asin(RL / R), Math.PI - Math.asin(RL / R));
  scleraGeo.rotateX(Math.PI / 2); // hole now faces +Z (forward)
  const corneaGeo = new THREE.SphereGeometry(RC, 48, 16, 0, Math.PI * 2, 0, Math.asin(RL / RC));
  corneaGeo.rotateX(Math.PI / 2);
  corneaGeo.translate(0, 0, APEX_Z - RC);
  shared = {
    scleraGeo, corneaGeo,
    irisGeo: new THREE.CircleGeometry(IRIS_DISC_R, 96),
    scleraMat: new THREE.MeshStandardMaterial({ map: scleraTexture, roughness: 0.35, side: THREE.DoubleSide }),
    // Black + additive: only the shiny reflection shows, so the cornea looks clear
    // and the light reflex moves as the eye turns.
    corneaMat: new THREE.MeshStandardMaterial({
      color: 0x000000, roughness: 0.12, metalness: 0,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  };
  return shared;
}

export function createEye({ scleraTexture, seed, markClock }) {
  const p = sharedParts(scleraTexture);
  const eye = new THREE.Group();
  eye.rotation.order = 'YXZ';

  const iris = new THREE.Mesh(p.irisGeo, new THREE.MeshStandardMaterial({
    map: makeIrisTexture({ seed, markClock, irisFrac: RL / IRIS_DISC_R, pupilFrac: RP / IRIS_DISC_R }),
    roughness: 0.8,
  }));
  iris.position.z = IRIS_Z;
  const cornea = new THREE.Mesh(p.corneaGeo, p.corneaMat);
  cornea.renderOrder = 2;
  eye.add(new THREE.Mesh(p.scleraGeo, p.scleraMat), iris, cornea);

  eye.setAngles = (h, v, t = 0) => {
    const e = anglesToEuler(h, v, t);
    eye.rotation.set(e.x, e.y, e.z);
  };
  return eye;
}
