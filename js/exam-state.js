// Shared exam state for the browser panel and the in-headset menu.
import { createEyeEngine } from './eye-engine.js';
import { makeProfile, PROFILES } from './eye-profiles.js';
import { makeRng } from './rng.js';

const KINDS = Object.keys(PROFILES);
const COVERS = ['none', 'right', 'left'];

export function createExam() {
  const s = {
    kind: 'neuritis', side: 'random', skew: 'none', covert: 'off', trace: false,
    frenzel: false, cover: 'none', look: 'examiner', loupe: false, zoom: 4,
    profile: null, engine: null, jump: true,
  };
  const listeners = [];
  const changed = () => listeners.forEach((f) => f(s));

  function newPatient(opts = {}) {
    Object.assign(s, opts);
    const rng = makeRng((Math.random() * 2 ** 32) >>> 0);
    s.profile = makeProfile(s.kind, rng, {
      side: s.side === 'random' ? undefined : s.side, skew: s.skew, covert: s.covert === 'on',
    });
    s.engine = createEyeEngine({ ...s.profile, rand: rng });
    s.engine.setViewing({ frenzel: s.frenzel, cover: s.cover });
    s.jump = true;
    changed();
  }
  function setViewing(v) {
    Object.assign(s, v);
    s.engine.setViewing({ frenzel: s.frenzel, cover: s.cover });
    changed();
  }
  function look(where) { s.look = where; s.jump = true; changed(); }
  function setTrace(on) { s.trace = on; changed(); }
  function setLoupe(v) { Object.assign(s, v); changed(); }

  return {
    s, newPatient, setViewing, look, setTrace, setLoupe,
    onChange: (f) => listeners.push(f),
    cycleCover: () => setViewing({ cover: COVERS[(COVERS.indexOf(s.cover) + 1) % COVERS.length] }),
    cycleKind: () => newPatient({ kind: KINDS[(KINDS.indexOf(s.kind) + 1) % KINDS.length] }),
  };
}

// Plain-English summary of the sampled values ("Show answer").
export function describe(p) {
  const side = p.side.toUpperCase();
  const lines = [];
  if (p.kind === 'neuritis') {
    lines.push(`Vestibular neuritis, ${side} ear. Quick phases beat away from it.`,
      `SPV ${Math.abs(p.spont.h).toFixed(1)}°/s without fixation, ×${p.fixFactor.toFixed(2)} with fixation.`,
      `Alexander's law ${p.alexander.toFixed(2)}°/s per °. Beat ${p.beatDeg.toFixed(1)}°.`);
  } else if (p.kind === 'gen') {
    lines.push(`Central gaze-evoked nystagmus, time constant ${p.genTau.toFixed(1)} s.`,
      `Beats toward the gaze direction; fixation makes no difference. Beat ${p.beatDeg.toFixed(1)}°.`);
  } else {
    lines.push(`Healthy. End-point nystagmus only beyond ${p.endPoint.onset.toFixed(0)}° gaze.`);
  }
  const v = p.vor;
  if (v.lesion != null) {
    lines.push(`VOR gain ${v.normal.toFixed(2)} turning to the ${v.side === 'right' ? 'left' : 'right'}, `
      + `${v.lesion.toFixed(2)} turning to the ${v.side.toUpperCase()} (fast impulse; higher if slow).`
      + (v.covert ? ' Covert saccades on.' : ''));
  } else lines.push(`VOR gain ${v.normal.toFixed(2)} both sides (normal).`);
  if (p.skew) lines.push(`Skew: ${p.skew > 0 ? 'RIGHT' : 'LEFT'} eye higher by ${Math.abs(p.skew).toFixed(1)}°.`);
  lines.push(`Saccade latency ${(p.latency * 1000).toFixed(0)} ms. Fixing eye: ${p.preferredEye}.`);
  return lines.join('<br>');
}
