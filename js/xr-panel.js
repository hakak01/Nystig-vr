// Floating menu inside the headset (HTML buttons can't be seen in Quest XR).
import * as THREE from 'three';

const ROWS = [
  { id: 'exit', label: 'Exit XR', color: '#b3261e' },
  { id: 'replace', label: 'Re-place patient', color: '#2f5d8a' },
  { id: 'info', label: '', color: null },
];

export function createXRPanel() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  mesh.visible = false;

  function draw(info = '') {
    g.clearRect(0, 0, 512, 384);
    g.fillStyle = 'rgba(20,24,30,0.85)'; g.fillRect(0, 0, 512, 384);
    g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ROWS.forEach((r, i) => {
      if (r.color) { g.fillStyle = r.color; g.fillRect(24, 16 + i * 128, 464, 100); }
      g.fillStyle = '#fff';
      g.fillText(r.id === 'info' ? info : r.label, 256, 66 + i * 128);
    });
    tex.needsUpdate = true;
  }
  draw();

  // uv from a raycast hit -> button id
  const pick = (uv) => ROWS[Math.min(2, Math.floor((1 - uv.y) * 3))].id;
  return { mesh, draw, pick };
}
