// Scene, browser camera, render loop.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { buildPatient } from './patient.js';
import { setupXR } from './xr.js';
import { fickAnglesTo } from './eye-angles.js';
import { createExam } from './exam-state.js';
import { createGazeTarget } from './gaze-target.js';
import { setupExamPanel } from './exam-panel.js';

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

const { group: patient, eyes, setCover } = buildPatient();
scene.add(patient);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.minDistance = 0.06;
controls.maxDistance = 2;
controls.enableDamping = true;

const exam = createExam();
const target = createGazeTarget(patient, camera, renderer.domElement, controls);

const xr = setupXR({
  renderer, scene, patient,
  onModeChange: (mode) => {
    scene.background = mode === 'ar' ? null : BG;
    room.visible = mode === 'vr';
    controls.enabled = mode === 'browser';
  },
  onPanel: (id) => {
    if (id === 'frenzel') exam.setViewing({ frenzel: !exam.s.frenzel });
    if (id === 'cover') exam.cycleCover();
    if (id === 'kind') exam.cycleKind();
    if (id === 'new') exam.newPatient();
  },
});

const SHORT = { healthy: 'Healthy', neuritis: 'Neuritis', gen: 'Central GEN' };
exam.onChange((s) => {
  setCover(s.cover);
  target.tip.visible = s.look !== 'examiner';
  if (s.look !== 'examiner') target.preset(s.look);
  xr.setLabels({
    exit: 'Exit XR', replace: 'Re-place',
    frenzel: 'Frenzel: ' + (s.frenzel ? 'ON' : 'off'),
    cover: 'Cover: ' + { none: 'none', right: 'pt R', left: 'pt L' }[s.cover],
    kind: SHORT[s.kind], new: 'New patient',
  });
});
setupExamPanel(exam);
exam.newPatient();

// Each frame: where should each eye aim? Then step the eye engine.
const aim = new THREE.Vector3(), local = new THREE.Vector3();
function eyeTarget(eye) {
  local.copy(aim);
  eye.parent.worldToLocal(local).sub(eye.position);
  return fickAnglesTo(local.x, local.y, local.z);
}
function updateEyes(dt) {
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  const finger = !!xr.fingertip(aim);
  if (!finger) {
    if (exam.s.look !== 'examiner' && target.tip.visible) target.tip.getWorldPosition(aim);
    else cam.getWorldPosition(aim);
  }
  const e = exam.s.engine;
  e.setTarget(eyeTarget(eyes.right), eyeTarget(eyes.left), { jump: exam.s.jump || finger !== lastFinger });
  exam.s.jump = false;
  lastFinger = finger;
  const a = e.step(dt);
  eyes.right.setAngles(a.right.h, a.right.v, a.right.t);
  eyes.left.setAngles(a.left.h, a.left.v, a.left.t);
}
let lastFinger = false, lastTime = null;

const fpsEl = document.getElementById('fps');
let frames = 0, last = performance.now();
renderer.setAnimationLoop((time, frame) => {
  const dt = lastTime === null ? 0 : Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  xr.update(frame);
  if (xr.mode === 'browser') controls.update();
  updateEyes(dt);
  renderer.render(scene, camera);
  frames++;
  const now = performance.now();
  if (now - last >= 1000) {
    const fps = Math.round((frames * 1000) / (now - last));
    fpsEl.textContent = fps + ' fps';
    if (xr.mode !== 'browser') xr.showInfo(fps + ' fps · R trigger = finger');
    frames = 0; last = now;
  }
});

addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
