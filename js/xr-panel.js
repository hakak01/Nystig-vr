// Floating menu inside the headset (HTML buttons can't be seen in Quest XR).
// A 2-column grid of buttons; the last row is an info line.
import * as THREE from 'three';

const GRID = [
  [{ id: 'exit', color: '#b3261e' }, { id: 'replace', color: '#2f5d8a' }],
  [{ id: 'frenzel', color: '#3d6b3d' }, { id: 'cover', color: '#3d6b3d' }],
  [{ id: 'kind', color: '#5a4a7a' }, { id: 'new', color: '#5a4a7a' }],
  [{ id: 'replay', color: '#7a5a2a' }, { id: 'trace', color: '#7a5a2a' }],
  [{ id: 'loupe', color: '#2a6a72' }, { id: 'zoom', color: '#2a6a72' }],
];
const W = 512, ROW = 112, H = ROW * (GRID.length + 1);

export function createXRPanel() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26 * H / W),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  mesh.visible = false;
  let labels = {}, info = '';

  function draw() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(20,24,30,0.85)'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    GRID.forEach((row, r) => row.forEach((b, i) => {
      g.fillStyle = b.color; g.fillRect(12 + i * 250, 10 + r * ROW, 238, ROW - 16);
      g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif';
      g.fillText(labels[b.id] ?? b.id, 131 + i * 250, 2 + r * ROW + ROW / 2);
    }));
    let size = 26;                        // shrink long info lines to fit
    do { g.font = `${size}px sans-serif`; size -= 2; } while (size > 14 && g.measureText(info).width > W - 16);
    g.fillStyle = '#dde';
    g.fillText(info, W / 2, H - ROW / 2);
    tex.needsUpdate = true;
  }
  draw();

  // uv from a raycast hit -> button id (or null for the info line)
  function pick(uv) {
    const r = Math.floor((1 - uv.y) * (GRID.length + 1));
    return GRID[r]?.[uv.x < 0.5 ? 0 : 1].id ?? null;
  }
  return {
    mesh, pick,
    setLabels: (l) => { labels = l; draw(); },
    draw: (text) => { info = text; draw(); },
  };
}
