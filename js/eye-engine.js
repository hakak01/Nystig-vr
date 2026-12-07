// Eye-movement engine (SPEC §6). Pure logic: no browser, no three.js.
// Angles in degrees: h > 0 = patient's right, v > 0 = up, t > 0 = top of iris to right ear.
//   G = where both eyes point together (includes nystagmus drift)
//   I = aim point: where the brain wants the fixating eye to look
// Drift moves G away from I; a quick phase resets G to I once it has drifted `beatDeg`.
// A target ≥0.5° from I triggers a re-fixation saccade after the saccade latency.
// Head: step(dt, { yaw, shift }). yaw = head angle (+ = turned to patient's right);
// shift = how far the target moved in eye angles because the head moved (the perfect VOR).
// The VOR moves G and I by gain × shift after the VOR delay; the rest is a gaze error that
// covert (during the turn) or overt (after it) catch-up saccades correct.
import { SACCADE, PURSUIT, GAZE_HOLDING, RANGE, VOR, IMPULSE } from './oculomotor.js';
import { duration, profile } from './saccade.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const clampH = (h) => clamp(h, -RANGE.left, RANGE.right);
const clampV = (v) => clamp(v, -RANGE.down, RANGE.up);
const other = (eye) => (eye === 'right' ? 'left' : 'right');
const STILL = 1;          // °/s: head speed counted as "stopped" (measurement)
// Impulse size is measured from onset (>20°/s); the part before onset is ~0.1° (minimum-jerk shape).
const ACC_SMOOTH = 0.01;  // s: smoothing of the measured head acceleration (measurement)
const TRACE = 0.5;        // s of each impulse kept for the vHIT trace
const MAX_IMPULSE = 0.6;  // s: an impulse longer than this is closed anyway

export function createEyeEngine(params) {
  const p = {
    latency: 0.2, beatDeg: 2, spont: null, fixFactor: 1, alexander: 0, noReverse: false,
    genTau: 0, endPoint: null, skew: 0, preferredEye: 'right', rand: Math.random, ...params,
  };
  p.vor = { normal: 1, lesion: null, side: 'right', delay: VOR.delay, covert: false, ...params.vor };
  const G = { h: 0, v: 0, t: 0 };
  const I = { h: 0, v: 0 };
  const tgt = { h: 0, v: 0, offR: { h: 0, v: 0 }, offL: { h: 0, v: 0 } };
  const hist = [];          // recent target positions in space (head motion removed), for pursuit
  const events = [];        // saccades and quick phases (last 100), for tests and overlays
  const impulses = [];      // head impulses (last 20): speed, size, gain, trace, saccades
  const head = { yaw: 0, vel: 0, ideal: 0, acc: 0, S: { h: 0, v: 0 } };
  const vorQ = [];          // VOR movements waiting for the VOR delay
  let time = 0, sac = null, refixSince = null, imp = null;
  let fixEye = p.preferredEye, cover = 'none', frenzel = false;

  // Vertical offset of an eye caused by skew. + skew = right eye higher.
  const skewOff = (eye, fixing) => (eye === fixing ? 0 : eye === 'right' ? p.skew : -p.skew);
  const fixating = () => !frenzel && cover !== 'both';

  function setTarget(right, left = right, { jump = false } = {}) {
    const h = (right.h + left.h) / 2, v = (right.v + left.v) / 2;
    tgt.offR = { h: right.h - h, v: right.v - v };
    tgt.offL = { h: left.h - h, v: left.v - v };
    tgt.h = clampH(h); tgt.v = clampV(v);
    if (jump) hist.length = 0;
  }

  function setViewing({ frenzel: f = frenzel, cover: c = cover } = {}) {
    frenzel = f; cover = c;
    if (cover === fixEye && cover !== 'both') {
      // The other eye takes up fixation. Keep both eyes still at this instant;
      // the aim point moves with it, so a re-fixation saccade follows (cover test).
      const next = other(fixEye);
      const d = skewOff(next, fixEye);
      G.v += d; I.v += d;
      fixEye = next;
    }
  }

  function targetAt(t) {           // linear interpolation in the history
    if (!hist.length) return null;
    if (t <= hist[0].time) return hist[0];
    for (let i = hist.length - 1; i > 0; i--) {
      const a = hist[i - 1], b = hist[i];
      if (t >= a.time) {
        const k = b.time > a.time ? (t - a.time) / (b.time - a.time) : 1;
        return { h: a.h + (b.h - a.h) * k, v: a.v + (b.v - a.v) * k };
      }
    }
    return hist[0];
  }

  function pursuitVelocity() {
    const t2 = time - PURSUIT.latency, t1 = t2 - 0.05;
    if (!hist.length || hist[0].time > t1) return { h: 0, v: 0 };
    const a = targetAt(t1), b = targetAt(t2);
    let vh = ((b.h - a.h) / 0.05) * PURSUIT.gain, vv = ((b.v - a.v) / 0.05) * PURSUIT.gain;
    const speed = Math.hypot(vh, vv);
    if (speed > PURSUIT.maxVel) { vh *= PURSUIT.maxVel / speed; vv *= PURSUIT.maxVel / speed; }
    return { h: vh, v: vv };
  }

  function drift(fix) {
    const d = { h: 0, v: 0, t: 0 };
    const s = p.spont;
    if (s) {
      let h0 = s.h - p.alexander * G.h;                     // Alexander's law
      if (p.noReverse && s.h && Math.sign(h0) !== Math.sign(s.h)) h0 = 0;
      const scale = s.h ? h0 / s.h : 1;
      const f = fix ? p.fixFactor : 1;                      // fixation suppression
      d.h += h0 * f;
      d.v += s.v * scale * f;
      d.t += s.t * scale;                                   // torsion: not suppressed
    }
    if (p.genTau > 0) {                                     // leaky integrator (central)
      d.h -= G.h / p.genTau; d.v -= G.v / p.genTau;
    } else if (!fix) {                                      // normal integrator, no fixation
      // With Alexander's law the slope above already is the horizontal leak (Robinson 1984).
      if (!p.alexander) d.h -= G.h / GAZE_HOLDING.normalTau;
      d.v -= G.v / GAZE_HOLDING.normalTau;
    } else if (p.endPoint && Math.abs(G.h) >= p.endPoint.onset) {
      d.h -= Math.sign(G.h) * p.endPoint.spv;               // healthy end-point nystagmus
    }
    return d;
  }

  // Horizontal VOR gain for a head turn toward `dir`. On the lesion side the gain falls
  // as head acceleration rises (Weber 2008): −0.1 per doubling, sampled gain at VOR.accRef.
  function gainH(dir) {
    const v = p.vor;
    if (v.lesion == null || dir !== v.side) return v.normal;
    const a = Math.max(imp?.moving ? imp.peakAcc : Math.abs(head.acc), 1);
    return clamp(v.lesion + VOR.accSlope * Math.log2(VOR.accRef / a), 0, v.normal);
  }

  function startImpulse(vel) {
    const dir = vel > 0 ? 'right' : 'left';
    const lesion = p.vor.lesion != null && dir === p.vor.side;
    const covert = p.vor.covert && lesion && p.rand() < VOR.covertRate;
    const [lo, hi] = VOR.covertLatency;
    imp = {
      dir, sign: Math.sign(vel), t0: time, yaw0: head.yaw, moving: true,
      peakVel: 0, peakAcc: 0, amp: 0, gain: null, headArea: 0, eyeArea: 0,
      covertAt: covert ? lo + (hi - lo) * p.rand() : null, trace: [], saccades: [],
    };
    impulses.push(imp);
    if (impulses.length > 20) impulses.shift();
  }

  // Head bookkeeping; returns the VOR eye movement due this step (after the delay).
  function headStep(dt, h) {
    const yaw = h?.yaw ?? head.yaw, sh = h?.shift ?? { h: 0, v: 0 };
    const vel = dt > 0 ? (yaw - head.yaw) / dt : 0;
    const acc = dt > 0 ? (vel - head.vel) / dt : 0;
    head.acc += (acc - head.acc) * Math.min(1, dt / ACC_SMOOTH);
    head.yaw = yaw; head.vel = vel;
    // Eye speed a perfect VOR needs (°/s, sign of head speed). Near targets need a little more than
    // the head speed, because the eyes sit in front of the neck axis. Used for gain and trace.
    head.ideal = dt > 0 ? -sh.h / dt : 0;
    head.S.h += sh.h; head.S.v += sh.v;
    if (!imp?.moving && Math.abs(vel) > IMPULSE.onsetVel) startImpulse(vel);
    if (imp?.moving) imp.peakAcc = Math.max(imp.peakAcc, Math.abs(head.acc));
    if (sh.h || sh.v) {
      const dir = vel > 0 || (!vel && sh.h < 0) ? 'right' : 'left';
      vorQ.push({ time, h: sh.h * gainH(dir), v: sh.v * p.vor.normal });
    }
    const d = { h: 0, v: 0 };
    while (vorQ.length && vorQ[0].time <= time - p.vor.delay + 1e-9) {
      const q = vorQ.shift();
      d.h += q.h; d.v += q.v;
    }
    return d;
  }

  // Impulse measurement: gain = eye area / head area until the head stops (MacDougall 2013).
// "Head" here is corrected for target distance, so a perfect VOR reads 1.0 at any distance.
  function trackImpulse(dt, slowH, totalH) {
    if (!imp) return;
    const t = time - imp.t0;
    if (imp.moving) {
      imp.peakVel = Math.max(imp.peakVel, head.vel * imp.sign);
      imp.headArea += head.ideal * imp.sign * dt;
      imp.eyeArea -= slowH * imp.sign;                     // the eye turns opposite to the head
      if (head.vel * imp.sign < STILL || t > MAX_IMPULSE) {
        imp.moving = false;
        imp.t1 = t;
        imp.amp = Math.abs(head.yaw - imp.yaw0);
        imp.gain = imp.headArea > 0 ? imp.eyeArea / imp.headArea : null;
      }
    }
    if (t <= TRACE) imp.trace.push({ t, head: head.ideal * imp.sign, eye: dt > 0 ? (-totalH / dt) * imp.sign : 0 });
    else if (!imp.moving) imp = null;
  }

  function startSaccade(kind, goal) {
    const amp = { h: goal.h - G.h, v: goal.v - G.v, t: goal.t - G.t };
    const size = Math.hypot(amp.h, amp.v, amp.t);
    sac = { start: time, dur: duration(size), amp, done: 0 };
    events.push({ time, kind, ...amp, size });
    if (events.length > 100) events.shift();
    if (imp) imp.saccades.push({ t: time - imp.t0, kind, size, h: amp.h, during: imp.moving });
  }

  function refixate(kind) {
    I.h = tgt.h; I.v = tgt.v; refixSince = null;
    startSaccade(kind, { h: I.h, v: I.v, t: 0 });
  }

  function step(dt, headInput) {
    time += dt;
    const vd = headStep(dt, headInput);
    const fix = fixating();
    hist.push({ time, h: tgt.h - head.S.h, v: tgt.v - head.S.v });
    while (hist.length > 2 && hist[1].time < time - 0.5) hist.shift();

    const pv = fix ? pursuitVelocity() : { h: 0, v: 0 };
    I.h = clampH(I.h + pv.h * dt + vd.h); I.v = clampV(I.v + pv.v * dt + vd.v);
    const d = drift(fix);
    const h0 = G.h;
    G.h += (d.h + pv.h) * dt + vd.h; G.v += (d.v + pv.v) * dt + vd.v; G.t += d.t * dt;
    const slowH = G.h - h0;

    if (sac) {
      const done = profile((time - sac.start) / sac.dur);
      const k = done - sac.done;
      G.h += sac.amp.h * k; G.v += sac.amp.v * k; G.t += sac.amp.t * k;
      sac.done = done;
      if (done >= 1) sac = null;
    }
    G.h = clampH(G.h); G.v = clampV(G.v);
    trackImpulse(dt, slowH, G.h - h0);

    const err = Math.hypot(tgt.h - I.h, tgt.v - I.v);
    // Covert catch-up saccade during the head turn (optional case setting).
    if (!sac && imp?.moving && imp.covertAt !== null && time - imp.t0 >= imp.covertAt) {
      imp.covertAt = null;
      if (err >= SACCADE.refixDeg) refixate('covert');
    }
    // Re-fixation: the target is away from the aim point (also the overt catch-up saccade).
    if (err < SACCADE.refixDeg) refixSince = null;
    else if (refixSince === null) refixSince = time;
    if (!sac && refixSince !== null && time - refixSince >= p.latency) refixate('refix');
    // Nystagmus quick phase: the eye has drifted far enough from the aim point.
    if (!sac && Math.hypot(G.h - I.h, G.v - I.v, G.t) >= p.beatDeg) {
      startSaccade('quick', { h: I.h, v: I.v, t: 0 });
    }
    return eyes();
  }

  function eyes() {
    const one = (eye, off) => ({
      h: clampH(G.h + off.h), v: clampV(G.v + off.v + skewOff(eye, fixEye)), t: G.t,
    });
    return { right: one('right', tgt.offR), left: one('left', tgt.offL) };
  }

  return {
    setTarget, setViewing, step, eyes, events, impulses,
    get state() {
      return {
        time, G: { ...G }, I: { ...I }, inSaccade: !!sac, fixEye, cover, frenzel, fixation: fixating(),
        head: { yaw: head.yaw, vel: head.vel },
      };
    },
  };
}
