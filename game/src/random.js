// Willowdale Rooftop Garden — deterministic randomness.
// One clear job: a tiny seeded RNG so ?seed=1 replays the same garden.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.next = mulberry32(seed);
  }
  // float in [0, 1)
  float() { return this.next(); }
  // integer in [min, max]
  int(min, max) { return min + Math.floor(this.next() * (max - min + 1)); }
  // pick one element of an array
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  // true with probability p
  chance(p) { return this.next() < p; }
}
