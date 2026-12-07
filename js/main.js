// Scene, browser camera, render loop.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { buildPatient } from './patient.js';
import { setupXR } from './xr.js';
import { fickAnglesTo } from './eye-angles.js';

const BG = new THREE.Color(0x2a3038);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = BG;
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.01, 50);
camera.position.set(0, 0.01, 0.5);
scene.add(camera);

scene.add(new THREE.HemisphereLight(0xffffff, 0x50463c, 1.3));
const key = new THREE.DirectionalLight(0xffffff, 1.4);
key.position.set(0.6, 1, 1);
scene.add(key);
camera.add(new THREE.PointLight(0xffffff, 0.5, 0, 0)); // examiner's light -> corneal reflex

// Simple floor for VR only (hidden in browser and passthrough).
const room = new THREE.GridHelper(6, 30, 0x88939f, 0x4a525c);
room.visible = false;
scene.add(room);

const { group: patient, eyes } = buildPatient();
scene.add(patient);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.minDistance = 0.06;
controls.maxDistance = 2;
controls.enableDamping = true;

const xr = setupXR({
  renderer, scene, patient,
  onModeChange: (mode) => {
    scene.background = mode === 'ar' ? null : BG;
    room.visible = mode === 'vr';
    controls.enabled = mode === 'browser';
  },
});

// Phase 1 eye test controls: follow the camera, or set angles by hand.
const ui = { follow: document.getElementById('follow') };
for (const k of ['h', 'v', 't']) {
  ui[k] = document.getElementById(k);
  ui[k].oninput = () => { ui[k].nextElementSibling.textContent = ui[k].value + '°'; };
}

const camPos = new THREE.Vector3(), local = new THREE.Vector3();
function updateEyes() {
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  cam.getWorldPosition(camPos);
  for (const eye of [eyes.right, eyes.left]) {
    if (ui.follow.checked) {
      local.copy(camPos);
      eye.parent.worldToLocal(local).sub(eye.position);
      const a = fickAnglesTo(local.x, local.y, local.z);
      eye.setAngles(a.h, a.v, +ui.t.value);
    } else {
      eye.setAngles(+ui.h.value, +ui.v.value, +ui.t.value);
    }
  }
}

const fpsEl = document.getElementById('fps');
let frames = 0, last = performance.now();
renderer.setAnimationLoop((time, frame) => {
  xr.update(frame);
  if (xr.mode === 'browser') controls.update();
  updateEyes();
  renderer.render(scene, camera);
  frames++;
  const now = performance.now();
  if (now - last >= 1000) {
    const fps = Math.round((frames * 1000) / (now - last));
    fpsEl.textContent = fps + ' fps';
    if (xr.mode !== 'browser') xr.showInfo(fps + ' fps');
    frames = 0; last = now;
  }
});

addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
