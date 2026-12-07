// Upper lids and blinks (pure logic, no browser). Every number comes from SPEC.md §8.
// Display only: lids are not part of the eye engine, the vHIT trace or the gains.
// Lid angles are elevations (degrees) of the lid margin about the eye centre, on a lid
// sphere of radius R (metres): + = up. The lid margin height at the mid-line = R·sin(angle).
import { profile } from './saccade.js';

export const LID = {
  mrd1: 0.00415,      // MRD1 4.1–4.2 mm in primary gaze (Eze 2013)
  fissure: 0.0106,    // vertical lid fissure 10.6 mm (Eze 2013)
  downDrop: 0.001,    // MRD1 falls a further 1.0 mm in down gaze (Stoller & Meyer 1994)
  downAt: 30,         // ...reached at the 30° gaze-test angle (ramp: S)
  delay: 0.005,       // lid moves ~5 ms after the eye (Becker & Fuchs 1988)
};
export const BLINK = {
  perMin: 17,         // blinks per minute at rest (Bentivoglio 1997)
  close: 0.1,         // s, closing phase (Nakamura 2008)
  open: 0.22,         // s, opening phase (Nakamura 2008)
};

const DEG = 180 / Math.PI;

// Upper lid in primary gaze, and the fixed lower lid.
export const upperRest = (R) => Math.asin(LID.mrd1 / R) * DEG;
export const lowerLid = (R) => -Math.asin((LID.fissure - LID.mrd1) / R) * DEG;

// Upper lid for eye vertical angle v: follows the eye 1:1, plus the extra drop in down gaze.
export function upperLid(v, R) {
  const drop = v < 0 ? Math.min(1, -v / LID.downAt) * (LID.downDrop / R) * DEG : 0;
  return upperRest(R) + v - drop;
}

// Lid closure 0..1 at time s after the blink started (every blink closes fully: owner's choice).
export function blinkClosure(s) {
  if (s < 0) return 0;
  if (s < BLINK.close) return profile(s / BLINK.close);
  if (s < BLINK.close + BLINK.open) return 1 - profile((s - BLINK.close) / BLINK.open);
  return 0;
}

// Random blinks (both eyes together) + the 5 ms lid lag. rng() gives 0..1.
// step(dt, vRight, vLeft, R) -> { right, left, closure }: upper lid angles in degrees.
export function createLids(rng) {
  const len = BLINK.close + BLINK.open;
  const mean = 60 / BLINK.perMin;                       // mean time between blink starts
  const nextGap = () => len - (mean - len) * Math.log(1 - rng()); // never overlapping; mean kept
  let t = 0, start = -1, next = nextGap() * rng();      // first blink at a random moment
  const hist = [];                                      // { t, r, l } recent eye angles

  const lagged = (key) => {
    const want = t - LID.delay;
    for (let i = hist.length - 1; i > 0; i--) {
      const a = hist[i - 1], b = hist[i];
      if (a.t <= want) return a[key] + (b[key] - a[key]) * ((want - a.t) / (b.t - a.t));
    }
    return hist[0][key];
  };

  return {
    step(dt, vRight, vLeft, R) {
      t += dt;
      hist.push({ t, r: vRight, l: vLeft });
      while (hist.length > 2 && hist[1].t <= t - LID.delay) hist.shift();
      if (t >= next) { start = next; next += nextGap(); }
      const closure = start >= 0 ? blinkClosure(t - start) : 0;
      const shut = lowerLid(R) - 2;                     // closed lid tucks just past the lower lid (display)
      const lid = (v) => { const u = upperLid(v, R); return u + (shut - u) * closure; };
      return { right: lid(lagged('r')), left: lid(lagged('l')), closure };
    },
  };
}
