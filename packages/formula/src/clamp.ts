/**
 * Constrain x to [lo, hi]. Returns lo if x < lo, hi if x > hi.
 * Both bounds are inclusive.
 */
export function clamp(x: number, lo: number, hi: number): number {
  if (lo > hi) throw new RangeError(`clamp: lo (${lo}) must be <= hi (${hi})`)
  return Math.min(Math.max(x, lo), hi)
}
