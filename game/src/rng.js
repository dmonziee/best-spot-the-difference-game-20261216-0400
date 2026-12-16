// Twin Lanterns — deterministic randomness: fixed seeds, so panels match
// except for planted differences; no Math.random for visible content.

'use strict';

/** Seeded generator (mulberry32). */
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

function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

function randPick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

/** Scatter points ≥minDist apart; identical placement in both panels. */
function scatterPoints(seed, count, box, minDist) {
  const rng = makeRng(seed);
  const points = [];
  let guard = count * 60;
  while (points.length < count && guard-- > 0) {
    const x = randRange(rng, box.x, box.x + box.w);
    const y = randRange(rng, box.y, box.y + box.h);
    let clear = true;
    for (const p of points) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < minDist * minDist) { clear = false; break; }
    }
    if (clear) points.push({ x, y, r: rng() });
  }
  return points;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const u = 1 - t;
  return 1 - u * u * u;
}

function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}
