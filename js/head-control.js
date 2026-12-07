// Turning the patient's head (SPEC §5): browser drag/flick, practice-impulse buttons, Quest grip.
// Yaw in degrees: + = head turned to the patient's right.
import * as THREE from 'three';
import { practiceScript, smoothMove } from './head-motion.js';

const MAX_YAW = 40;   // ° UI limit for dragging, well inside normal neck rotation (not medical)
const FOLLOW = 0.02;  // s smoothing of hand/pointer input (UI choice)
const DRAG_DEG = 60;  // ° of head turn per screen width of drag (UI choice)
const REACH = 0.25;   // m: Quest grip within this distance of the head grabs it (UI choice)
const clampYaw = (y) => Math.min(MAX_YAW, Math.max(-MAX_YAW, y));
const wrap = (d) => ((d + 540) % 360) - 180;

export function createHeadControl({ patient, headNode, pivot, setYaw, camera, canvas, controls, renderer }) {
  const s = { yaw: 0, vel: 0, goal: 0, script: null, t: 0, drag: null, hold: true };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v = new THREE.Vector3();

  // Browser: drag the head sideways (a quick flick = an impulse).
  addEventListener('pointerdown', (e) => {
    if (!s.hold || s.drag || e.target !== canvas || renderer.xr.isPresenting) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.intersectObject(headNode, true).length) return;
    e.stopImmediatePropagation();
    controls.enabled = false;
    // Seen from the front, dragging to the screen's right turns the face to the patient's left.
    const front = patient.worldToLocal(camera.getWorldPosition(v)).z > pivot.z ? 1 : -1;
    s.drag = { id: e.pointerId, x: e.clientX, yaw: s.goal, k: (front * DRAG_DEG) / r.width };
    s.script = null;
  }, true);
  addEventListener('pointermove', (e) => {
    if (s.drag?.id === e.pointerId) s.goal = clampYaw(s.drag.yaw - (e.clientX - s.drag.x) * s.drag.k);
  }, true);
  const release = (e) => {
    if (s.drag?.id !== e.pointerId) return;
    s.drag = null;
    controls.enabled = !renderer.xr.isPresenting;
  };
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', release, true);

  // Quest: grip (squeeze) near the head holds it; one or both hands turn it.
  const grabs = new Map();
  function handAngle(ctrl) {        // hand angle around the yaw axis (°), or null if out of reach
    patient.worldToLocal(ctrl.getWorldPosition(v)).sub(pivot);
    const r = Math.hypot(v.x, v.z);
    if (r > REACH || r < 0.03 || Math.abs(v.y) > REACH) return null;
    return (Math.atan2(v.x, v.z) * 180) / Math.PI;
  }
  for (let i = 0; i < 2; i++) {
    const ctrl = renderer.xr.getController(i);
    ctrl.addEventListener('squeezestart', () => {
      const a = handAngle(ctrl);
      if (a === null) return;
      grabs.set(ctrl, { a0: a, yaw0: s.goal });
      s.script = null;
    });
    ctrl.addEventListener('squeezeend', () => grabs.delete(ctrl));
    ctrl.addEventListener('disconnected', () => grabs.delete(ctrl));
  }

  let from = { yaw: 0, t: 0, script: null }, lastDt = 0;
  function update(dt) {
    from = { yaw: s.yaw, t: s.t, script: s.script }; lastDt = dt;
    if (s.script) {                 // practice button: exact shape, no smoothing
      s.t += dt;
      s.yaw = s.goal = s.script.at(Math.min(s.t, s.script.dur));
      s.vel = 0;
      if (s.t >= s.script.dur) s.script = null;
    } else {
      if (grabs.size) {
        let sum = 0, n = 0;
        for (const [ctrl, g] of grabs) {
          const a = handAngle(ctrl) ?? g.a0;
          sum += g.yaw0 - wrap(a - g.a0); n++;   // nose follows the hands
        }
        s.goal = clampYaw(sum / n);
      }
      // Critically damped follow, in small steps so it stays stable at low frame rates.
      const w = 1 / FOLLOW, n = Math.ceil(dt / 0.002);
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        s.vel += (w * w * (s.goal - s.yaw) - 2 * w * s.vel) * h;
        s.yaw += s.vel * h;
      }
    }
    setYaw(s.yaw);
    return s.yaw;
  }

  return {
    update,
    get yaw() { return s.yaw; },
    // Head angle at fraction k (0..1) of the last frame: exact for practice impulses, else linear.
    yawAt(k) {
      const sc = from.script;
      if (sc && sc === s.script || (sc && !s.script)) return sc.at(Math.min(from.t + k * lastDt, sc.dur));
      return from.yaw + (s.yaw - from.yaw) * k;
    },
    get grabbed() { return grabs.size > 0; },
    set hold(on) { s.hold = on; },
    apply: setYaw,                  // set the drawn head angle only (for replay / maths)
    practice(dir, amp, vel) { s.drag = null; grabs.clear(); s.script = practiceScript(s.yaw, dir, amp, vel); s.t = 0; },
    centre() { s.drag = null; grabs.clear(); s.script = smoothMove(s.yaw, 0, 2.5); s.t = 0; },
    reset() { s.script = null; s.yaw = s.goal = s.vel = 0; setYaw(0); },
  };
}
