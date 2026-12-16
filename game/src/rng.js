// Twin Lanterns — deterministic randomness.
//
// Every scene is painted from fixed seeds, so the two panels always match except
// for the planted differences, and a screenshot taken today matches one taken
// tomorrow. Nothing in the game uses Math.random for anything the player sees.

'use strict';

/** A small fast seeded generator (mulberry32): same seed, same stream, everywhere. */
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

/** Turn a word into a stable 32-bit seed, so scenes can name their scatter. */
function seedFromWord(word) {
  let hash = 2166136261;
  for (let i = 0; i < word.length; i++) {
    hash ^= word.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** A float in [min, max) from a seeded stream. */
function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** An integer in [min, max] inclusive from a seeded stream. */
function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One item of a list, chosen by a seeded stream. */
function randPick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

/**
 * Scatter `count` points inside a box with a seeded stream, keeping them at
 * least `minDist` apart where the box allows. Used for stars, cobbles, petals
 * and other texture that must land in exactly the same place in both panels.
 */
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

/** Clamp a number into a range. */
function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Linear interpolation, for animation easing. */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Ease-out cubic: fast start, gentle landing. */
function easeOutCubic(t) {
  const u = 1 - t;
  return 1 - u * u * u;
}

/** Ease-out back: overshoots a little, for marker pop-ins. */
function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}
