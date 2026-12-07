// Saccade timing: main sequence + minimum-jerk shape (SPEC §8).
import { SACCADE } from './oculomotor.js';

export const peakVelocity = (amp) =>
  SACCADE.peakVelMax * (1 - Math.exp(-Math.abs(amp) / SACCADE.peakVelConst));

// Duration (s) so that the peak speed matches the main sequence.
export const duration = (amp) => (amp <= 0 ? 0 : amp / (SACCADE.meanOverPeak * peakVelocity(amp)));

// Fraction of the movement done at s = t / duration (0..1). Minimum-jerk S-curve.
export function profile(s) {
  if (s <= 0) return 0;
  if (s >= 1) return 1;
  return s * s * s * (10 - 15 * s + 6 * s * s);
}
