// Eye-movement numbers. Every value comes from SPEC.md section 8 (source in brackets).
// [a, b] = sample a value in this range per run/case (SPEC §6 rule 8).

export const SACCADE = {
  peakVelMax: 500,          // °/s  main sequence 500(1-e^(-A/14))      [Baloh 1975, S]
  peakVelConst: 14,         // °
  meanOverPeak: 0.53,       // minimum-jerk shape, inside 0.5-0.6       [Inchingolo 1987]
  latency: [0.18, 0.25],    // s, typical 0.2                           [Leigh & Zee 2015, S]
  refixDeg: 0.5,            // ° re-fixation trigger                    [S]
};

export const PURSUIT = {
  gain: 0.9,                // eye speed / target speed                 [Meyer 1985]
  maxVel: 100,              // °/s cap                                  [Meyer 1985]
  latency: 0.1,             // s                                        [Carl & Gellman 1987]
};

export const NYSTAGMUS = {
  beatDeg: [1.5, 3],              // quick phase after this much drift  [S, check vs videos]
  torsionRatio: 0.5,              // torsional/horizontal SPV, neuritis [Fetter 1996, S]
  neuritisSPV: [3, 13],           // °/s horizontal, no fixation        [Zhang 2023]
  peripheralFixFactor: [0.3, 0.5],// SPV × this with fixation           [S]
  alexanderSlope: [0.05, 0.15],   // °/s per ° of gaze                  [Robinson 1984; Hegemann 2007, S]
};

export const GAZE_HOLDING = {
  normalTau: 25,            // s integrator time constant, healthy      [Exp Brain Res 2013]
  genTau: [2, 5],           // s pathological gaze-evoked nystagmus     [S]
  endPointOnset: [35, 40],  // ° horizontal gaze                        [Abel 1978, S]
  endPointBeat: [0.5, 1],   // ° beat size at ~1 Hz -> SPV 0.5-1 °/s    [Abel 1978; Eizenman 1990]
  endPointHz: 1,
};

export const SKEW = {
  central: [1, 4],          // ° vertical misalignment                  [S]
  peripheral: [0.5, 1],     // °                                        [S]
};

export const RANGE = { right: 44, left: 44, up: 28, down: 47 }; // °   [Lee 2019]
export const GAZE_TEST_DEG = 30;                                 // °   [S]

export const VOR = {
  normalGain: [0.9, 1.05],      // equal both sides                       [Weber 2008, range S]
  abnormalGain: 0.7,            // below this = abnormal (trace colour)   [Heuberger 2014; MacDougall 2009]
  lesionGain: [0.2, 0.6],       // at the reference acceleration below    [S]
  accRef: 4000,                 // °/s² where the sampled lesion gain applies [S]
  accSlope: 0.1,                // gain lost per doubling of head accel.  [Weber 2008]
  delay: 0.012,                 // s                                      [Della Santina 2002]
  covertLatency: [0.04, 0.13],  // s after impulse onset (83.5 ± 47.8 ms) [Anson 2016]
  covertRate: 0.7,              // share of lesion-side impulses          [Weber 2008, S]
};

export const IMPULSE = {
  onsetVel: 20,                 // °/s head speed = impulse onset         [Anson 2016]
  minPeakVel: 100,              // °/s quality check: slower = warning    [SPEC §5/§8]
  maxAmp: 20,                   // ° quality check: bigger = warning      [SPEC §5/§8]
  amp: [10, 20], ampDefault: 15,        // ° practice buttons             [SPEC §8, S]
  vel: [50, 250], velDefault: 180,      // °/s practice buttons           [Anson 2016, S]
};
