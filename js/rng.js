// Small seeded random generator (mulberry32), so every run can be repeated in tests.
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // pick([a, b]) -> uniform value in the range; pick(x) -> x
  next.pick = (r) => (Array.isArray(r) ? r[0] + (r[1] - r[0]) * next() : r);
  next.side = () => (next() < 0.5 ? 'right' : 'left');
  return next;
}
