// Test helper: run the engine and record what the eyes do.
import { createEyeEngine } from '../js/eye-engine.js';

export const DT = 1 / 500;

export function engineAt(params, gazeH = 0, gazeV = 0, viewing = {}) {
  const e = createEyeEngine(params);
  e.setViewing(viewing);
  e.setTarget({ h: gazeH, v: gazeV }, undefined, { jump: true });
  run(e, 1.5);              // reach the target and settle
  e.events.length = 0;
  return e;
}

// Run for `secs`; returns samples { t, G, inSaccade, eyes }.
export function run(e, secs, each) {
  const out = [];
  for (let i = 0, n = Math.round(secs / DT); i < n; i++) {
    each?.(e, i * DT);
    const eyes = e.step(DT);
    const s = e.state;
    out.push({ t: s.time, G: s.G, inSaccade: s.inSaccade, eyes });
  }
  return out;
}

// Median slow-phase velocity (°/s) of one axis, skipping saccades.
export function slowVel(samples, axis = 'h') {
  const v = [];
  for (let i = 1; i < samples.length; i++) {
    if (samples[i].inSaccade || samples[i - 1].inSaccade) continue;
    v.push((samples[i].G[axis] - samples[i - 1].G[axis]) / DT);
  }
  v.sort((a, b) => a - b);
  return v.length ? v[v.length >> 1] : 0;
}

export const quick = (e) => e.events.filter((x) => x.kind === 'quick');
