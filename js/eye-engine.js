// Eye-movement engine (SPEC §6). Pure logic: no browser, no three.js.
// Angles in degrees: h > 0 = patient's right, v > 0 = up, t > 0 = top of iris to right ear.
//   G = where both eyes point together (includes nystagmus drift)
//   I = aim point: where the brain wants the fixating eye to look
// Drift moves G away from I; a quick phase resets G to I once it has drifted `beatDeg`.
// A target ≥0.5° from I triggers a re-fixation saccade after the saccade latency.
import { SACCADE, PURSUIT, GAZE_HOLDING, RANGE } from './oculomotor.js';
import { duration, profile } from './saccade.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const clampH = (h) => clamp(h, -RANGE.left, RANGE.right);
const clampV = (v) => clamp(v, -RANGE.down, RANGE.up);
const other = (eye) => (eye === 'right' ? 'left' : 'right');

export function createEyeEngine(params) {
  const p = {
    latency: 0.2, beatDeg: 2, spont: null, fixFactor: 1, alexander: 0, noReverse: false,
    genTau: 0, endPoint: null, skew: 0, preferredEye: 'right', ...params,
  };
  const G = { h: 0, v: 0, t: 0 };
  const I = { h: 0, v: 0 };
  const tgt = { h: 0, v: 0, offR: { h: 0, v: 0 }, offL: { h: 0, v: 0 } };
  const hist = [];          // recent target positions, for pursuit
  const events = [];        // saccades and quick phases (last 100), for tests and overlays
  let time = 0, sac = null, refixSince = null;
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

  function startSaccade(kind, goal) {
    const amp = { h: goal.h - G.h, v: goal.v - G.v, t: goal.t - G.t };
    const size = Math.hypot(amp.h, amp.v, amp.t);
    sac = { start: time, dur: duration(size), amp, done: 0 };
    events.push({ time, kind, ...amp, size });
    if (events.length > 100) events.shift();
  }

  function step(dt) {
    time += dt;
    const fix = fixating();
    hist.push({ time, h: tgt.h, v: tgt.v });
    while (hist.length > 2 && hist[1].time < time - 0.5) hist.shift();

    const pv = fix ? pursuitVelocity() : { h: 0, v: 0 };
    I.h = clampH(I.h + pv.h * dt); I.v = clampV(I.v + pv.v * dt);
    const d = drift(fix);
    G.h += (d.h + pv.h) * dt; G.v += (d.v + pv.v) * dt; G.t += d.t * dt;

    if (sac) {
      const done = profile((time - sac.start) / sac.dur);
      const k = done - sac.done;
      G.h += sac.amp.h * k; G.v += sac.amp.v * k; G.t += sac.amp.t * k;
      sac.done = done;
      if (done >= 1) sac = null;
    }
    G.h = clampH(G.h); G.v = clampV(G.v);

    // Re-fixation: the target is away from the aim point.
    const err = Math.hypot(tgt.h - I.h, tgt.v - I.v);
    if (err < SACCADE.refixDeg) refixSince = null;
    else if (refixSince === null) refixSince = time;
    if (!sac && refixSince !== null && time - refixSince >= p.latency) {
      I.h = tgt.h; I.v = tgt.v; refixSince = null;
      startSaccade('refix', { h: I.h, v: I.v, t: 0 });
    }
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
    setTarget, setViewing, step, eyes, events,
    get state() {
      return { time, G: { ...G }, I: { ...I }, inSaccade: !!sac, fixEye, cover, frenzel, fixation: fixating() };
    },
  };
}
