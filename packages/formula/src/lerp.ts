import { clamp } from './clamp.js'

/**
 * Linear interpolation mapping x in [x0, x1] to [y0, y1].
 * x is clamped to [x0, x1] before interpolation.
 * x0 must not equal x1.
 */
export function lerp(
  x: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): number {
  if (x0 === x1) throw new RangeError(`lerp: x0 and x1 must differ (got ${x0})`)
  const xc = clamp(x, Math.min(x0, x1), Math.max(x0, x1))
  const t = (xc - x0) / (x1 - x0)
  return y0 + t * (y1 - y0)
}
