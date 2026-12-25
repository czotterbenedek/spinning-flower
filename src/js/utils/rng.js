/**
 * Seeded PRNG for consistent, organic bouquet layouts.
 */
export function createRng(seed = 4219) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
