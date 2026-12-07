// Eye-engine settings for the Phase 2 test panel (full cases come in Phase 5).
// Every run samples values inside the SPEC §8 ranges (SPEC §6 rule 8).
import { SACCADE, NYSTAGMUS, GAZE_HOLDING, SKEW, VOR } from './oculomotor.js';

export const PROFILES = {
  healthy: 'Healthy',
  neuritis: 'Vestibular neuritis (peripheral)',
  gen: 'Central gaze-evoked nystagmus',
};

// kind: 'healthy' | 'neuritis' | 'gen'; side = lesion side; skew: 'none' | 'peripheral' | 'central';
// covert: covert catch-up saccades on lesion-side impulses (optional case setting).
export function makeProfile(kind, rng, { side = rng.side(), skew = 'none', covert = false } = {}) {
  const endBeat = rng.pick(GAZE_HOLDING.endPointBeat);
  const p = {
    kind, side,
    latency: rng.pick(SACCADE.latency),
    preferredEye: rng.side(),
    endPoint: { onset: rng.pick(GAZE_HOLDING.endPointOnset), spv: endBeat * GAZE_HOLDING.endPointHz },
    beatDeg: endBeat,
  };
  const sign = side === 'right' ? 1 : -1;       // + = toward patient's right
  if (kind === 'neuritis') {
    const spv = rng.pick(NYSTAGMUS.neuritisSPV);
    // Slow phase toward the lesion, quick phase away from it (Strupp 2022).
    p.spont = { h: sign * spv, v: 0, t: sign * NYSTAGMUS.torsionRatio * spv };
    p.fixFactor = rng.pick(NYSTAGMUS.peripheralFixFactor);
    p.alexander = rng.pick(NYSTAGMUS.alexanderSlope);
    p.noReverse = true;                         // direction-fixed (Strupp 2022)
    p.beatDeg = rng.pick(NYSTAGMUS.beatDeg);
  } else if (kind === 'gen') {
    p.genTau = rng.pick(GAZE_HOLDING.genTau);   // not changed by fixation (Jacobson 2008)
    p.endPoint = null;
    p.beatDeg = rng.pick(NYSTAGMUS.beatDeg);
  }
  if (skew === 'peripheral') {
    // Peripheral ocular tilt reaction: eye on the lesion side is lower (Brandt & Dieterich 1994).
    p.skew = -sign * rng.pick(SKEW.peripheral);
  } else if (skew === 'central') {
    p.skew = (rng() < 0.5 ? 1 : -1) * rng.pick(SKEW.central);
  }
  // VOR: equal gains in health and central GEN; low gain toward the lesion in neuritis (Weber 2008).
  p.vor = { normal: rng.pick(VOR.normalGain), lesion: null, side, delay: VOR.delay, covert: false };
  if (kind === 'neuritis') Object.assign(p.vor, { lesion: rng.pick(VOR.lesionGain), covert });
  return p;
}
