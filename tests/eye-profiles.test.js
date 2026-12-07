import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../js/rng.js';
import { makeProfile } from '../js/eye-profiles.js';

const inRange = (x, [a, b]) => x >= a && x <= b;

test('profiles sample inside SPEC §8 ranges and repeat with the same seed', () => {
  const sides = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const p = makeProfile('neuritis', makeRng(seed), { skew: 'peripheral' });
    sides.add(p.side);
    const spv = Math.abs(p.spont.h), sign = p.side === 'right' ? 1 : -1;
    assert.ok(inRange(spv, [3, 13]) && Math.sign(p.spont.h) === sign, 'slow phase toward lesion');
    assert.ok(Math.abs(p.spont.t / p.spont.h - 0.5) < 1e-9);
    assert.ok(inRange(p.fixFactor, [0.3, 0.5]) && inRange(p.alexander, [0.05, 0.15]));
    assert.ok(inRange(p.latency, [0.18, 0.25]) && inRange(p.beatDeg, [1.5, 3]));
    assert.ok(inRange(Math.abs(p.skew), [0.5, 1]) && Math.sign(p.skew) === -sign, 'lesion-side eye lower');
    assert.deepEqual(p, makeProfile('neuritis', makeRng(seed), { skew: 'peripheral' }));
  }
  assert.equal(sides.size, 2, 'both sides occur');
  const g = makeProfile('gen', makeRng(3));
  assert.ok(inRange(g.genTau, [2, 5]) && g.endPoint === null);
});
