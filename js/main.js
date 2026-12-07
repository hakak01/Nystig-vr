// Scene, browser camera, render loop.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { buildPatient } from './patient.js';
import { setupXR } from './xr.js';
import { fickAnglesTo } from './eye-angles.js';
import { createExam } from './exam-state.js';
import { createGazeTarget } from './gaze-target.js';
import { setupExamPanel } from './exam-panel.js';
import { createHeadControl } from './head-control.js';
import { createReplay } from './replay.js';
import { drawTrace, createTracePanel } from './vhit-trace.js';
import { checkImpulse, REPORT_MIN_VEL } from './head-motion.js';
import { createLoupe } from './loupe.js';
import { nextZoom } from './loupe-geom.js';
import { createLids } from './lids.js';
import { createJitter } from './jitter.js';
import { makeRng } from './rng.js';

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

const { group: patient, eyes, setCover, headNode, pivot, setYaw, setLids, lidRadius } = buildPatient();
scene.add(patient);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.minDistance = 0.06;
controls.maxDistance = 2;
controls.enableDamping = true;

const exam = createExam();
const canvas = renderer.domElement;
const target = createGazeTarget(patient, camera, canvas, controls);
const headCtl = createHeadControl({ patient, headNode, pivot, setYaw, camera, canvas, controls, renderer });
const replay = createReplay();
// Display only (not in the engine or trace): blinks, lid movement, microsaccade jitter.
const lids = createLids(makeRng(Date.now()));
const jitter = createJitter(makeRng(Date.now() + 1));
const tracePanel = createTracePanel();
tracePanel.mesh.position.set(-0.32, -0.1, 0.22);   // headset: left of the patient, facing the examiner
tracePanel.mesh.rotation.y = 0.5;
patient.add(tracePanel.mesh);
const loupe = createLoupe({ renderer, scene, eyes, patient, background: BG });
const traceCanvas = document.getElementById('trace');
const traceCtx = traceCanvas.getContext('2d');

function toggleReplay() {
  if (replay.playing) replay.stop(); else replay.start();
  syncLabels();
}

const xr = setupXR({
  renderer, scene, patient,
  onModeChange: (mode) => {
    scene.background = mode === 'ar' ? null : BG;
    room.visible = mode === 'vr';
    controls.enabled = mode === 'browser';
    syncTrace();
  },
  onPanel: (id) => {
    if (id === 'frenzel') exam.setViewing({ frenzel: !exam.s.frenzel });
    if (id === 'cover') exam.cycleCover();
    if (id === 'kind') exam.cycleKind();
    if (id === 'new') exam.newPatient();
    if (id === 'replay') toggleReplay();
    if (id === 'trace') exam.setTrace(!exam.s.trace);
    if (id === 'loupe') exam.setLoupe({ loupe: !exam.s.loupe });
    if (id === 'zoom') exam.setLoupe({ zoom: nextZoom(exam.s.zoom) });
  },
});

const ui = setupExamPanel(exam, {
  impulse: (dir, amp, vel) => headCtl.practice(dir, amp, vel),
  centre: () => headCtl.centre(),
  replay: toggleReplay,
  hold: (on) => { headCtl.hold = on; },
});

const SHORT = { healthy: 'Healthy', neuritis: 'Neuritis', gen: 'Central GEN' };
function syncLabels() {
  const s = exam.s;
  xr.setLabels({
    exit: 'Exit XR', replace: 'Re-place',
    frenzel: 'Frenzel: ' + (s.frenzel ? 'ON' : 'off'),
    cover: 'Cover: ' + { none: 'none', right: 'pt R', left: 'pt L' }[s.cover],
    kind: SHORT[s.kind], new: 'New patient',
    replay: replay.playing ? 'Stop replay' : 'Replay ×¼', trace: 'Trace: ' + (s.trace ? 'ON' : 'off'),
    loupe: 'Loupe: ' + (s.loupe ? 'ON' : 'off'), zoom: 'Zoom ×' + s.zoom,
  });
  ui.replayLabel(replay.playing);
}
function syncTrace() {
  traceCanvas.hidden = !exam.s.trace || xr.mode !== 'browser';
  tracePanel.mesh.visible = exam.s.trace && xr.mode !== 'browser';
}
exam.onChange((s) => {
  setCover(s.cover);
  loupe.set({ on: s.loupe, zoom: s.zoom });
  target.tip.visible = s.look !== 'examiner';
  if (s.look !== 'examiner') target.preset(s.look);
  syncLabels();
  syncTrace();
});
exam.newPatient();

// Technique feedback after each impulse (SPEC §5 impulse quality check).
let reported = null, feedback = '';
const done = [];
function checkLastImpulse() {
  const imp = exam.s.engine.impulses.at(-1);
  if (!imp || imp.moving || imp === reported) return;
  reported = imp;
  if (imp.peakVel < REPORT_MIN_VEL) return;
  const warn = checkImpulse(imp, done);
  done.push(imp);
  if (done.length > 5) done.shift();
  feedback = `→ Pt ${imp.dir === 'right' ? 'R' : 'L'}: ${Math.round(imp.peakVel)}°/s, ${imp.amp.toFixed(0)}°`
    + (warn.length ? ' — ' + warn.join(', ') : ' ✓');
  ui.feedback('Last impulse ' + feedback, warn.length > 0);
}

// Each frame: where should each eye aim? Then step the eye engine.
const aim = new THREE.Vector3(), local = new THREE.Vector3();
function eyeTarget(eye) {
  local.copy(aim);
  eye.parent.worldToLocal(local).sub(eye.position);
  return fickAnglesTo(local.x, local.y, local.z);
}
function bothTargets() {
  const r = eyeTarget(eyes.right), l = eyeTarget(eyes.left);
  return { r, l, h: (r.h + l.h) / 2, v: (r.v + l.v) / 2 };
}
const lerpA = (a, b, k) => ({ h: a.h + (b.h - a.h) * k, v: a.v + (b.v - a.v) * k });
let lastFinger = false, prevYaw = 0, prev = null, engine = null;

function updateEyes(dt, yaw) {
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  const finger = !!xr.fingertip(aim);
  if (!finger) {
    if (exam.s.look !== 'examiner' && target.tip.visible) target.tip.getWorldPosition(aim);
    else cam.getWorldPosition(aim);
  }
  const e = exam.s.engine;
  if (e !== engine) {             // new patient: start the engine at the current head angle
    engine = e; reported = null; done.length = 0;
    e.step(0, { yaw: prevYaw, shift: { h: 0, v: 0 } });
  }
  // How far the head movement alone moved the target, in eye angles (what a perfect VOR does).
  headCtl.apply(prevYaw); patient.updateMatrixWorld(true);
  const before = bothTargets();
  headCtl.apply(yaw); patient.updateMatrixWorld(true);
  const now = bothTargets();
  const shift = { h: now.h - before.h, v: now.v - before.v };

  const jump = exam.s.jump || finger !== lastFinger || !prev;
  // Small steps (≤4 ms) so the 12 ms VOR delay and the vHIT trace are resolved.
  // Head angle inside the frame comes from the head controller (exact for practice impulses).
  const n = Math.max(1, Math.ceil(dt / 0.004)), dYaw = yaw - prevYaw;
  let a, y0 = prevYaw;
  for (let i = 1; i <= n; i++) {
    const k = i / n, y = i === n ? yaw : headCtl.yawAt(k);
    const part = Math.abs(dYaw) > 1e-9 ? (y - y0) / dYaw : 1 / n;   // share of this frame's head shift
    e.setTarget(jump ? now.r : lerpA(prev.r, now.r, k), jump ? now.l : lerpA(prev.l, now.l, k), { jump: jump && i === 1 });
    a = e.step(dt / n, { yaw: y, shift: { h: shift.h * part, v: shift.v * part } });
    y0 = y;
  }
  exam.s.jump = false;
  lastFinger = finger; prevYaw = yaw; prev = now;
  // What is drawn = engine angles + jitter, with the lids.
  const j = jitter.step(dt), lid = lids.step(dt, a.right.v, a.left.v, lidRadius);
  const shown = {
    right: { ...a.right, h: a.right.h + j.h, v: a.right.v + j.v, lid: lid.right },
    left: { ...a.left, h: a.left.h + j.h, v: a.left.v + j.v, lid: lid.left },
  };
  showEyes(shown);
  return shown;
}
function showEyes(a) {
  eyes.right.setAngles(a.right.h, a.right.v, a.right.t);
  eyes.left.setAngles(a.left.h, a.left.v, a.left.t);
  setLids(a.right.lid, a.left.lid);
}

let lastTime = null, clock = 0, frames = 0, last = performance.now();
const fpsEl = document.getElementById('fps');
renderer.setAnimationLoop((time, frame) => {
  const dt = lastTime === null ? 0 : Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  xr.update(frame);
  if (xr.mode === 'browser') controls.update();
  if (replay.playing) {
    const f = replay.next(dt);
    if (f) { headCtl.apply(f.yaw); showEyes(f); } else syncLabels();
  } else {
    const yaw = headCtl.update(dt);
    const a = updateEyes(dt, yaw);
    clock += dt;
    replay.record(clock, yaw, a);
    checkLastImpulse();
  }
  if (exam.s.trace && frames % 6 === 0) {
    const imps = exam.s.engine.impulses;
    if (xr.mode === 'browser') drawTrace(traceCtx, traceCanvas.width, traceCanvas.height, imps);
    else tracePanel.draw(imps);
  }
  loupe.render(xr.mode !== 'browser');
  renderer.render(scene, camera);
  const inset = loupe.renderInset();
  traceCanvas.style.top = (inset ? inset.top + inset.h + 8 : 70) + 'px';
  frames++;
  const now = performance.now();
  if (now - last >= 1000) {
    const fps = Math.round((frames * 1000) / (now - last));
    fpsEl.textContent = fps + ' fps';
    if (xr.mode !== 'browser') {
      xr.showInfo(fps + ' fps · ' + (replay.playing ? `replay ${replay.left.toFixed(1)} s left`
        : feedback || 'grip = hold head · R trigger = finger'));
    }
    frames = 0; last = now;
  }
});

addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
