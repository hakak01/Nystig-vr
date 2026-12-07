// Enter VR / Enter Passthrough / Exit XR, patient placement, controller rays.
import * as THREE from 'three';
import { createXRPanel } from './xr-panel.js';

const PLACE_DIST = 0.7; // metres in front of the examiner (layout choice, not medical)
const $ = (id) => document.getElementById(id);

export function setupXR({ renderer, scene, patient, onModeChange, onPanel }) {
  const state = { mode: 'browser', place: false };
  const btn = { vr: $('btn-vr'), ar: $('btn-ar'), exit: $('btn-exit'), replace: $('btn-replace') };
  const status = $('status');

  const panel = createXRPanel();
  panel.mesh.position.set(0.3, -0.1, 0.22);  // beside the patient, toward the examiner
  panel.mesh.rotation.y = -0.5;
  patient.add(panel.mesh);

  async function check(mode, b, name) {
    const ok = !!navigator.xr && await navigator.xr.isSessionSupported(mode).catch(() => false);
    b.disabled = !ok;
    if (!ok) b.title = `${name} is not available on this device/browser`;
  }
  // Phone AR: a tap on an HTML button should not also count as an XR "select".
  $('overlay').addEventListener('beforexrselect', (e) => e.preventDefault());
  if (!window.isSecureContext) status.textContent = 'XR needs an https address';
  check('immersive-vr', btn.vr, 'VR');
  check('immersive-ar', btn.ar, 'Passthrough');

  function setUI() {
    const xr = state.mode !== 'browser';
    btn.exit.disabled = !xr;
    btn.replace.hidden = !xr;
    panel.mesh.visible = xr;
    onModeChange(state.mode);
  }

  async function start(mode) {
    const opts = { optionalFeatures: ['local-floor'] };
    if (mode === 'immersive-ar') {
      opts.optionalFeatures.push('dom-overlay');   // phone AR: keep HTML buttons
      opts.domOverlay = { root: $('overlay') };
    }
    let session;
    try {
      session = await navigator.xr.requestSession(mode, opts);
      const floor = !session.enabledFeatures || session.enabledFeatures.includes('local-floor');
      renderer.xr.setReferenceSpaceType(floor ? 'local-floor' : 'local');
      await renderer.xr.setSession(session);
    } catch (e) {
      status.textContent = 'Could not start XR: ' + e.message;
      session?.end().catch(() => {});
      return;
    }
    session.addEventListener('end', () => {
      state.mode = 'browser';
      patient.position.set(0, 0, 0);
      patient.rotation.set(0, 0, 0);
      setUI();
    });
    state.mode = mode === 'immersive-ar' ? 'ar' : 'vr';
    state.place = true;
    setUI();
  }

  const exit = () => renderer.xr.getSession()?.end();
  btn.vr.onclick = () => start('immersive-vr');
  btn.ar.onclick = () => start('immersive-ar');
  btn.exit.onclick = exit;
  btn.replace.onclick = () => { state.place = true; };

  // Controller rays + trigger ("select") on the floating panel.
  // Right trigger held away from the panel = fingertip gaze target (SPEC §5).
  const ray = new THREE.Raycaster();
  let finger = null;
  const tipGeo = new THREE.SphereGeometry(0.007, 16, 12);
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xd83a3a, emissive: 0x501010 });
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]);
  for (let i = 0; i < 2; i++) {
    const ctrl = renderer.xr.getController(i);
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff }));
    line.scale.z = 1.5;
    ctrl.add(line);
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.z = -0.06;
    tip.visible = false;
    ctrl.add(tip);
    ctrl.addEventListener('connected', (e) => { ctrl.userData.hand = e.data.handedness; });
    ctrl.addEventListener('disconnected', () => { tip.visible = false; if (finger === tip) finger = null; });
    const panelHit = () => {
      ray.setFromXRController(ctrl);
      return panel.mesh.visible ? ray.intersectObject(panel.mesh)[0] : undefined;
    };
    ctrl.addEventListener('selectstart', () => {
      if (ctrl.userData.hand !== 'right' || panelHit()) return;
      tip.visible = true; finger = tip;
    });
    ctrl.addEventListener('selectend', () => { tip.visible = false; if (finger === tip) finger = null; });
    ctrl.addEventListener('select', () => {
      const hit = panelHit();
      if (!hit) return;
      const id = panel.pick(hit.uv);
      if (id === 'exit') exit();
      else if (id === 'replace') state.place = true;
      else if (id) onPanel?.(id);
    });
    scene.add(ctrl);
  }

  // Put the patient face-to-face with the examiner, at the examiner's eye height.
  const q = new THREE.Quaternion(), fwd = new THREE.Vector3();
  function update(frame) {
    if (!state.place || !frame) return;
    const pose = frame.getViewerPose(renderer.xr.getReferenceSpace());
    if (!pose) return;
    const { position: p, orientation: o } = pose.transform;
    fwd.set(0, 0, -1).applyQuaternion(q.set(o.x, o.y, o.z, o.w));
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1);
    fwd.normalize();
    patient.position.set(p.x + fwd.x * PLACE_DIST, p.y, p.z + fwd.z * PLACE_DIST);
    patient.rotation.set(0, Math.atan2(-fwd.x, -fwd.z), 0);
    state.place = false;
  }

  return {
    update,
    showInfo: (text) => panel.draw(text),
    setLabels: (l) => panel.setLabels(l),
    // World position of the fingertip while the right trigger is held, else null.
    fingertip: (out) => (finger ? finger.getWorldPosition(out) : null),
    get mode() { return state.mode; },
  };
}
