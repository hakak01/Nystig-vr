// Head movement shapes and the impulse quality check (SPEC §5, §8). Pure logic, no browser.
// Yaw in degrees: + = head turned to the patient's right.
import { IMPULSE } from './oculomotor.js';
import { profile } from './saccade.js';

const HOLD = 1;          // s the examiner holds the head after a practice impulse (UI choice)
const BACK = 2.5;        // s slow return to the centre (UI choice; stays below impulse onset speed)
export const REPORT_MIN_VEL = 50; // °/s slower moves count as re-positioning, not impulses (UI choice)

// Smooth move from `from` to `to` in `dur` seconds (minimum-jerk, bell-shaped speed).
export function smoothMove(from, to, dur) {
  return { dur, at: (t) => from + (to - from) * profile(dur > 0 ? t / dur : 1) };
}

// Minimum-jerk impulse with a given peak speed: peak speed = 1.875 × amp / duration,
// peak acceleration = 5.77 × amp / duration².
export function impulseMove(from, to, peakVel) {
  const amp = Math.abs(to - from);
  const dur = amp > 0 ? (1.875 * amp) / peakVel : 0;
  return { ...smoothMove(from, to, dur), peakAcc: dur ? (5.7735 * amp) / dur ** 2 : 0 };
}

// Practice button: quick impulse of `amp`° toward `dir` (+1 = patient's right), hold, slow return to centre.
export function practiceScript(start, dir, amp, peakVel) {
  const end = start + dir * amp;
  const imp = impulseMove(start, end, peakVel);
  const back = smoothMove(end, 0, BACK);
  const t1 = imp.dur, t2 = t1 + HOLD;
  return {
    dur: t2 + BACK, peakAcc: imp.peakAcc,
    at: (t) => (t < t1 ? imp.at(t) : t < t2 ? end : back.at(t - t2)),
  };
}

// Technique feedback for one finished impulse. `before` = earlier reported impulses (oldest first).
export function checkImpulse(imp, before = []) {
  const warn = [];
  if (imp.peakVel < IMPULSE.minPeakVel) warn.push(`too slow (aim >${IMPULSE.minPeakVel}°/s)`);
  if (imp.amp > IMPULSE.maxAmp) warn.push(`too big (aim ≤${IMPULSE.maxAmp}°)`);
  const last = [...before.slice(-2), imp];
  if (last.length === 3) {
    if (last.every((x) => x.dir === imp.dir)) warn.push('vary the direction');
    const gap1 = last[1].t0 - last[0].t0, gap2 = last[2].t0 - last[1].t0;
    if (Math.abs(gap1 - gap2) < 0.25) warn.push('vary the timing');   // UI heuristic
  }
  return warn;
}
