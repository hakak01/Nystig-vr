// Eye loupe (SPEC §4): magnified close-up of both eyes, zoom ×2–×6.
// One head-fixed camera in front of each eye (like video-Frenzel goggles), so the eyes stay in the
// picture while the head turns. Left half = patient's right eye (as the examiner sees the patient).
// Browser: inset drawn over the page (top right). Headset: floating panel above the patient's head.
import * as THREE from 'three';
import { PANEL, CAM_DIST, fovDeg } from './loupe-geom.js';

const RT_W = 960, RT_H = 320;        // headset panel texture (px), 3:1 like the panel
const LABEL_H = 0.016;               // m, label strip under the headset panel

export function createLoupe({ renderer, scene, eyes, patient, background }) {
  const cams = ['right', 'left'].map((k) => {
    const c = new THREE.PerspectiveCamera(fovDeg(4), PANEL.w / 2 / PANEL.h, 0.01, 2);
    c.position.set(eyes[k].position.x, eyes[k].position.y, CAM_DIST);   // looks along -Z at the eye
    eyes[k].parent.add(c);
    return c;
  });

  // Headset panel: render target texture + a small label strip.
  const rt = new THREE.WebGLRenderTarget(RT_W, RT_H, { colorSpace: THREE.SRGBColorSpace });
  rt.scissorTest = true;
  const panel = new THREE.Group();
  const img = new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w, PANEL.h), new THREE.MeshBasicMaterial({ map: rt.texture }));
  const lc = document.createElement('canvas');
  lc.width = 512; lc.height = Math.round(512 * LABEL_H / PANEL.w);
  const ltex = new THREE.CanvasTexture(lc);
  ltex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w, LABEL_H), new THREE.MeshBasicMaterial({ map: ltex }));
  label.position.y = -(PANEL.h + LABEL_H) / 2;
  panel.add(img, label);
  panel.position.set(0, 0.2, 0.06);    // above the patient's head, facing the examiner
  panel.rotation.x = -0.25;
  panel.visible = false;
  patient.add(panel);

  // Browser inset frame (HTML) with labels.
  const frame = document.getElementById('loupe');
  let zoom = 4, on = false;

  function setZoom(z) {
    zoom = z;
    for (const c of cams) { c.fov = fovDeg(z); c.updateProjectionMatrix(); }
    const g = lc.getContext('2d');
    g.fillStyle = '#14181e'; g.fillRect(0, 0, lc.width, lc.height);
    g.fillStyle = '#dde'; g.font = `${Math.round(lc.height * 0.75)}px sans-serif`; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillText('Pt R eye', 6, lc.height / 2);
    g.textAlign = 'center'; g.fillText(`×${z}`, lc.width / 2, lc.height / 2);
    g.textAlign = 'right'; g.fillText('Pt L eye', lc.width - 6, lc.height / 2);
    ltex.needsUpdate = true;
    frame.querySelector('.zoom').textContent = `×${z}`;
  }
  setZoom(zoom);

  // Inset rectangle in CSS pixels (top right, below the button bar).
  function insetRect() {
    const w = Math.min(380, innerWidth * 0.72), h = w / 3;
    const top = document.getElementById('bar').getBoundingClientRect().bottom + 4;
    return { x: innerWidth - 8 - w, top, w, h };
  }
  function layout(show) {
    frame.hidden = !show;
    if (!show) return null;
    const r = insetRect();
    Object.assign(frame.style, { left: r.x + 'px', top: r.top + 'px', width: r.w + 'px', height: r.h + 'px' });
    return r;
  }

  // Browser: call after the main render.
  function renderInset() {
    const r = layout(on);
    if (!r) return null;
    const y = innerHeight - r.top - r.h;      // WebGL viewport starts at the bottom
    renderer.setScissorTest(true);
    cams.forEach((c, i) => {
      renderer.setViewport(r.x + (i * r.w) / 2, y, r.w / 2, r.h);
      renderer.setScissor(r.x + (i * r.w) / 2, y, r.w / 2, r.h);
      renderer.render(scene, c);
    });
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    return r;
  }

  // Headset: call before the main render (draws into the panel texture).
  function renderPanel() {
    panel.visible = on;
    if (!on) return;
    const prevRT = renderer.getRenderTarget(), prevXR = renderer.xr.enabled, prevBg = scene.background;
    renderer.xr.enabled = false;
    scene.background = background;            // passthrough has no background: keep the loupe opaque
    panel.visible = false;                    // never draw the panel into its own texture
    cams.forEach((c, i) => {
      rt.viewport.set((i * RT_W) / 2, 0, RT_W / 2, RT_H);
      rt.scissor.copy(rt.viewport);
      renderer.setRenderTarget(rt);
      renderer.render(scene, c);
    });
    panel.visible = true;
    scene.background = prevBg;
    renderer.xr.enabled = prevXR;
    renderer.setRenderTarget(prevRT);
  }

  return {
    set({ on: o = on, zoom: z = zoom }) { on = o; if (z !== zoom) setZoom(z); },
    render(inXR) { if (inXR) renderPanel(); else { panel.visible = false; } },
    renderInset: () => (renderer.xr.isPresenting ? layout(false) : renderInset()),
  };
}
