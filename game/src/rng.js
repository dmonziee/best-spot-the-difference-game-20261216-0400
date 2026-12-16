// Deterministic randomness: fixed seeds, so both panels match.
'use strict';

const TAU = Math.PI * 2;

// Seeded generator (mulberry32).
function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromWord(word) {
  let hash = 2166136261;
  for (let i = 0; i < word.length; i++) {
    hash ^= word.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const randRange = (rng, min, max) => min + rng() * (max - min);
const randPick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
const clamp = (value, min, max) => value < min ? min : value > max ? max : value;
const lerp = (a, b, t) => a + (b - a) * t;

// Scatter points ≥minDist apart; identical in both panels.
function scatterPoints(seed, count, box, minDist) {
  const rng = makeRng(seed);
  const points = [];
  let guard = count * 60;
  while (points.length < count && guard-- > 0) {
    const x = randRange(rng, box.x, box.x + box.w);
    const y = randRange(rng, box.y, box.y + box.h);
    let clear = true;
    for (const p of points) {
      const dx = p.x - x, dy = p.y - y;
      if (dx * dx + dy * dy < minDist * minDist) { clear = false; break; }
    }
    if (clear) points.push({ x, y, r: rng() });
  }
  return points;
}

function easeOutBack(t) {
  const c = 1.70158, u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}
