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
