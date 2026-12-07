// The examiner's fingertip target: presets at the gaze-test angle, or drag it (browser).
import * as THREE from 'three';
import { GAZE_TEST_DEG } from './oculomotor.js';

const DIST = 0.5;   // metres from the patient's eyes (layout choice, not medical)
const RAD = Math.PI / 180;
const PRESETS = { centre: [0, 0], right: [1, 0], left: [-1, 0], up: [0, 1], down: [0, -1] };

export function createGazeTarget(patient, camera, canvas, controls) {
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.007, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xd83a3a, emissive: 0x501010 }));
  const grab = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  tip.add(grab);           // bigger invisible area, easier to touch on a phone
  tip.visible = false;
  patient.add(tip);

  // Angles in Fick order; patient's right = -X.
  function preset(name) {
    const [ph, pv] = PRESETS[name];
    const h = ph * GAZE_TEST_DEG * RAD, v = pv * GAZE_TEST_DEG * RAD;
    tip.position.set(-Math.sin(h) * Math.cos(v) * DIST, Math.sin(v) * DIST, Math.cos(h) * Math.cos(v) * DIST);
  }

  // Drag: capture on window so the orbit camera does not also move.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
  const hitP = new THREE.Vector3(), n = new THREE.Vector3();
  let dragging = false;
  const toNdc = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  addEventListener('pointerdown', (e) => {
    if (!tip.visible || e.target !== canvas) return;
    toNdc(e);
    if (!ray.intersectObject(grab).length) return;
    e.stopImmediatePropagation();
    dragging = true;
    controls.enabled = false;
    camera.getWorldDirection(n);
    plane.setFromNormalAndCoplanarPoint(n, tip.getWorldPosition(hitP));
  }, true);
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    toNdc(e);
    if (ray.ray.intersectPlane(plane, hitP)) tip.position.copy(patient.worldToLocal(hitP));
  }, true);
  addEventListener('pointerup', () => {
    if (dragging) { dragging = false; controls.enabled = true; }
  }, true);

  return { tip, preset };
}
