// vHIT-style trace (teaching overlay, SPEC §5): head speed and inverted eye speed for the last
// impulse to each side, with the gain. Draws into any 2D canvas (browser page or headset panel).
import * as THREE from 'three';
import { VOR } from './oculomotor.js';
import { REPORT_MIN_VEL } from './head-motion.js';

const T_MAX = 0.5, V_MAX = 300, V_MIN = -60;   // plot range: s, °/s (display choice)
const HEAD = '#f0a040', EYE = '#4fc3f7';

export function drawTrace(g, W, H, impulses) {
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(15,18,24,0.88)';
  g.fillRect(0, 0, W, H);
  const fs = Math.round(H * 0.085);
  ['left', 'right'].forEach((dir, i) => {
    const x0 = i * (W / 2) + W * 0.04, w = W / 2 - W * 0.06, y0 = H * 0.18, h = H * 0.58;
    const X = (t) => x0 + (t / T_MAX) * w;
    const Y = (v) => y0 + ((V_MAX - Math.max(V_MIN, Math.min(V_MAX, v))) / (V_MAX - V_MIN)) * h;
    g.strokeStyle = '#556'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x0 + w, Y(0)); g.moveTo(x0, y0); g.lineTo(x0, y0 + h); g.stroke();
    g.font = `bold ${fs}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillStyle = '#dde';
    g.fillText(dir === 'right' ? 'Head → Pt R' : 'Head → Pt L', x0, H * 0.03);
    const imp = [...impulses].reverse().find((m) => m.dir === dir && m.trace.length > 1 && m.peakVel >= REPORT_MIN_VEL);
    if (!imp) { g.font = `${fs}px sans-serif`; g.fillText('no impulse yet', x0, Y(150)); return; }
    for (const [key, col] of [['head', HEAD], ['eye', EYE]]) {
      g.strokeStyle = col; g.lineWidth = Math.max(1.5, H / 110);
      g.beginPath();
      imp.trace.forEach((p, k) => (k ? g.lineTo(X(p.t), Y(p[key])) : g.moveTo(X(p.t), Y(p[key]))));
      g.stroke();
    }
    if (imp.gain !== null) {
      g.fillStyle = imp.gain < VOR.abnormalGain ? '#ff8a80' : '#a5d6a7';
      g.textAlign = 'right';
      g.fillText(`gain ${imp.gain.toFixed(2)}`, x0 + w, H * 0.03);
    }
    g.fillStyle = '#aab'; g.font = `${Math.round(fs * 0.85)}px sans-serif`; g.textAlign = 'left';
    g.fillText(`${Math.round(imp.peakVel)}°/s · ${imp.amp.toFixed(0)}° · 0–${T_MAX * 1000} ms`, x0, y0 + h + 4);
  });
  g.font = `${Math.round(fs * 0.85)}px sans-serif`; g.textAlign = 'right'; g.textBaseline = 'bottom';
  const eyeLabel = 'eye (inverted)';
  g.fillStyle = EYE; g.fillText(eyeLabel, W - 4, H - 2);
  g.fillStyle = HEAD; g.fillText('head', W - 4 - g.measureText(eyeLabel).width - fs, H - 2);
}

// Floating trace panel for the headset.
export function createTracePanel() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 240;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3 * 240 / 512),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  mesh.visible = false;
  return { mesh, draw(impulses) { drawTrace(g, c.width, c.height, impulses); tex.needsUpdate = true; } };
}
