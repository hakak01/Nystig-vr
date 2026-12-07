import test from 'node:test';
import assert from 'node:assert/strict';
import { ZOOMS, PANEL, field, fovDeg, nextZoom, CAM_DIST } from '../js/loupe-geom.js';
import { EYE } from '../js/anatomy.js';

test('loupe zoom ×2–×6 (SPEC §4) and ×N = N times life size', () => {
  assert.equal(Math.min(...ZOOMS), 2);
  assert.equal(Math.max(...ZOOMS), 6);
  for (const z of ZOOMS) {
    assert.ok(Math.abs(field(z).w * z - PANEL.w / 2) < 1e-12);
    // camera field of view reproduces the patch height at the eye
    const h = 2 * CAM_DIST * Math.tan((fovDeg(z) * Math.PI) / 360);
    assert.ok(Math.abs(h - field(z).h) < 1e-9);
  }
  // ×6 still shows the whole iris with room to spare (SPEC §8 white-to-white)
  assert.ok(field(6).w >= 4 * EYE.limbusRadius);
  assert.equal(nextZoom(6), 2);
  assert.equal(nextZoom(2), 3);
});
