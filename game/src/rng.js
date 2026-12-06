// A tiny seeded random source (mulberry32). Every ambient detail — rain, the
// gulls, the starting prism angles — comes from one seed, so the same seed and
// the same number of steps always paint the same frame.

/** A mulberry32 generator: `next()` returns a float in [0, 1). */
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer in [min, max). */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min));
    },
    /** One of the given values. */
    pick(values) {
      return values[this.int(0, values.length)];
    },
  };
}
