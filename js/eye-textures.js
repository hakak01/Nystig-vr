// Procedural (drawn in code) textures for sclera and iris. No downloaded images.
import * as THREE from 'three';

// Small seeded random generator, so each eye looks the same on every visit.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Sclera: canvas top = limbus, bottom = back of the eye. x wraps around the eye.
// x = 0 and x = W/2 are the horizontal meridians (where vessels are most visible).
export function makeScleraTexture(seed = 7) {
  const W = 2048, H = 1024, r = rng(seed);
  const [c, g] = canvas(W, H);
  const base = g.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#f2eee8');
  base.addColorStop(0.25, '#efe7de');
  base.addColorStop(0.6, '#e6d3c8');
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const limbus = g.createLinearGradient(0, 0, 0, 40);
  limbus.addColorStop(0, 'rgba(110,105,120,0.45)');
  limbus.addColorStop(1, 'rgba(110,105,120,0)');
  g.fillStyle = limbus; g.fillRect(0, 0, W, 40);

  g.lineCap = 'round';
  const seg = (x0, y0, x1, y1, w, a) => {
    g.strokeStyle = `rgba(170,38,42,${a})`; g.lineWidth = w;
    for (const off of [0, -W, W]) {
      if (off && Math.min(x0, x1) + off > W + 20) continue;
      if (off && Math.max(x0, x1) + off < -20) continue;
      g.beginPath(); g.moveTo(x0 + off, y0); g.lineTo(x1 + off, y1); g.stroke();
    }
  };
  // A vessel runs from the back toward the limbus, thinning and branching.
  const vessel = (x, y, ang, w, steps) => {
    for (let i = 0; i < steps && y > 6; i++) {
      ang += (r() - 0.5) * 0.5;
      ang += (-Math.PI / 2 - ang) * 0.08; // drift back toward "up"
      const nx = x + Math.cos(ang) * 7, ny = y + Math.sin(ang) * 7;
      const k = 1 - i / steps;
      seg(x, y, nx, ny, Math.max(0.5, w * k), 0.2 + 0.45 * k);
      if (r() < 0.05 && w * k > 0.9) vessel(nx, ny, ang + (r() < 0.5 ? -0.7 : 0.7), w * k * 0.65, (steps - i) * 0.6);
      x = nx; y = ny;
    }
  };
  for (let i = 0; i < 80; i++) {
    const centre = r() < 0.8 ? (r() < 0.5 ? 0 : 0.5) : r();
    const u = (centre + (r() + r() + r() - 1.5) * 0.09 + 1) % 1;
    vessel(u * W, 200 + r() * 260, -Math.PI / 2, 1.6 + r() * 1.8, 40 + r() * 40);
  }
  for (let i = 0; i < 260; i++) vessel(r() * W, 20 + r() * 320, -Math.PI / 2 + (r() - 0.5) * 2, 0.6, 4 + r() * 8);
  return toTexture(c);
}

// Iris: square canvas mapped onto a disc. Drawn as the examiner sees it
// (canvas right = examiner's right). irisFrac / pupilFrac are radii as a
// fraction of the disc radius. markClock = clock position of the naevus.
export function makeIrisTexture({ seed, irisFrac, pupilFrac, markClock }) {
  const S = 1024, C = S / 2, r = rng(seed);
  const [c, g] = canvas(S, S);
  const rI = C * irisFrac, rp = C * pupilFrac;
  const polar = (a, rad) => [C + Math.cos(a) * rad, C + Math.sin(a) * rad];
  g.fillStyle = '#120c08'; g.fillRect(0, 0, S, S);

  const base = g.createRadialGradient(C, C, rp, C, C, rI);
  base.addColorStop(0, '#5a3a1e');
  base.addColorStop(0.3, '#80603a');
  base.addColorStop(0.55, '#6f6c48');
  base.addColorStop(0.9, '#5d5a3c');
  base.addColorStop(1, '#3b3524');
  g.fillStyle = base; g.beginPath(); g.arc(C, C, rI, 0, Math.PI * 2); g.fill();

  // Radial fibres (stroma), light and dark.
  for (let i = 0; i < 1100; i++) {
    const a0 = (i / 1100) * Math.PI * 2 + r() * 0.01, wob = r() * 6.28;
    const light = r() < 0.55;
    g.strokeStyle = light ? `rgba(225,195,140,${0.06 + r() * 0.16})` : `rgba(35,22,10,${0.06 + r() * 0.18})`;
    g.lineWidth = 1 + r() * 2;
    g.beginPath();
    for (let k = 0; k <= 12; k++) {
      const rad = rp + 6 + (rI - rp - 6) * (k / 12);
      const [x, y] = polar(a0 + 0.012 * Math.sin(k * 0.9 + wob), rad);
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }

  // Collarette: wavy light ring about a third of the way out.
  const rc = rp + 0.36 * (rI - rp), p1 = r() * 6.28, p2 = r() * 6.28;
  const collar = (a) => rc + 10 * Math.sin(7 * a + p1) + 6 * Math.sin(13 * a + p2);
  g.lineWidth = 7; g.strokeStyle = 'rgba(220,185,125,0.5)';
  g.beginPath();
  for (let k = 0; k <= 360; k++) {
    const a = (k / 360) * Math.PI * 2, [x, y] = polar(a, collar(a));
    k ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();

  // Crypts (Fuchs' lacunae): dark radial pits near the collarette and periphery.
  const crypt = (a, rad, len, wid) => {
    const [x, y] = polar(a, rad);
    g.save(); g.translate(x, y); g.rotate(a);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, len);
    grad.addColorStop(0, 'rgba(22,13,6,0.9)'); grad.addColorStop(1, 'rgba(22,13,6,0)');
    g.fillStyle = grad; g.beginPath(); g.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(225,195,140,0.3)'; g.lineWidth = 2; g.stroke();
    g.restore();
  };
  for (let i = 0; i < 34; i++) { const a = r() * 6.28; crypt(a, collar(a) + 6 + r() * 70, 12 + r() * 26, 6 + r() * 10); }
  for (let i = 0; i < 18; i++) crypt(r() * 6.28, rp + (rI - rp) * (0.65 + r() * 0.25), 8 + r() * 12, 4 + r() * 5);

  // Contraction furrows: partial dark rings in the outer iris.
  g.strokeStyle = 'rgba(30,20,10,0.35)'; g.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28;
    g.beginPath(); g.arc(C, C, rI * (0.76 + r() * 0.16), a, a + 0.5 + r()); g.stroke();
  }

  // Asymmetric mark: an iris naevus, so torsion can be seen.
  const ma = ((markClock - 3) / 12) * Math.PI * 2, [mx, my] = polar(ma, rp + (rI - rp) * 0.62);
  g.fillStyle = 'rgba(48,26,12,0.95)';
  for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(mx + (r() - 0.5) * 18, my + (r() - 0.5) * 18, 9 + r() * 9, 0, 6.28); g.fill(); }

  // Dark limbal ring at the iris edge.
  const lim = g.createRadialGradient(C, C, rI * 0.9, C, C, rI);
  lim.addColorStop(0, 'rgba(20,14,8,0)'); lim.addColorStop(1, 'rgba(20,14,8,0.9)');
  g.fillStyle = lim; g.beginPath(); g.arc(C, C, rI, 0, 6.28); g.fill();

  // Pupillary ruff, then the pupil.
  g.strokeStyle = 'rgba(55,32,14,0.95)'; g.lineWidth = 10;
  g.beginPath(); g.arc(C, C, rp + 4, 0, 6.28); g.stroke();
  g.fillStyle = '#000'; g.beginPath(); g.arc(C, C, rp, 0, 6.28); g.fill();
  return toTexture(c);
}
