// Fixation jitter: microsaccades (pure logic, SPEC §8). Display only: added to the eye angles
// that are drawn, never to the eye engine, the vHIT trace or the gains.
import { duration, profile } from './saccade.js';

export const JITTER = {
  perSec: 1,          // ~1 microsaccade per second (Engbert 2006)
  size: [0.1, 0.3],   // degrees, random size (owner's starting value, S)
};

// rng() gives 0..1. step(dt) -> { h, v, n }: offset in degrees (same for both eyes), n = jumps so far.
export function createJitter(rng) {
  const max = JITTER.size[1];
  const mean = 1 / JITTER.perSec;
  let h = 0, v = 0, n = 0, wait = -Math.log(1 - rng()) * mean, move = null;

  function newMove() {
    const amp = JITTER.size[0] + (JITTER.size[1] - JITTER.size[0]) * rng();
    let a = rng() * 2 * Math.PI, dh = amp * Math.cos(a), dv = amp * Math.sin(a);
    const off = Math.hypot(h, v);
    if (Math.hypot(h + dh, v + dv) > max && off > 0) { dh = (-amp * h) / off; dv = (-amp * v) / off; } // drift back
    move = { h0: h, v0: v, dh, dv, t: 0, dur: duration(amp) };
    n++;
    wait += move.dur - Math.log(1 - rng()) * (mean - move.dur); // next jump after this one ends; mean kept
  }

  return {
    step(dt) {
      wait -= dt;
      if (!move && wait <= 0) newMove();
      if (move) {
        move.t += dt;
        const k = profile(move.t / move.dur);
        h = move.h0 + move.dh * k; v = move.v0 + move.dv * k;
        if (move.t >= move.dur) move = null;
      }
      return { h, v, n };
    },
  };
}
