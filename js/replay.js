// Slow-motion replay: the last 5 s at 0.25× speed (SPEC §5). Pure logic, no browser.
const KEEP = 5, SPEED = 0.25;

export function createReplay() {
  const buf = [];        // { t, yaw, right: {h,v,t,lid}, left: {h,v,t,lid} }
  let play = null;
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map((key) => [key, lerp(a[key], b[key], k)]));

  return {
    record(t, yaw, eyes) {
      if (play) return;
      buf.push({ t, yaw, right: { ...eyes.right }, left: { ...eyes.left } });
      while (buf.length > 2 && buf[0].t < t - KEEP) buf.shift();
    },
    start() { if (buf.length > 1) play = { t: buf[0].t, i: 0 }; return !!play; },
    stop() { play = null; },
    clear() { buf.length = 0; play = null; },
    get playing() { return !!play; },
    // Seconds of recording left to show (for the label).
    get left() { return play ? buf[buf.length - 1].t - play.t : 0; },
    // Advance by real time dt; returns the frame to show, or null when the replay is over.
    next(dt) {
      if (!play) return null;
      play.t += dt * SPEED;
      while (play.i < buf.length - 2 && buf[play.i + 1].t <= play.t) play.i++;
      const a = buf[play.i], b = buf[play.i + 1];
      if (play.t >= buf[buf.length - 1].t) { play = null; return null; }
      const k = b.t > a.t ? Math.min(1, Math.max(0, (play.t - a.t) / (b.t - a.t))) : 1;
      return { yaw: lerp(a.yaw, b.yaw, k), right: mix(a.right, b.right, k), left: mix(a.left, b.left, k) };
    },
  };
}
