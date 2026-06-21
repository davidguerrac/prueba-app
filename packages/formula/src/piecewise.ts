import { lerp } from './lerp.js'

export type BoundaryPolicy = 'clamp' | 'zero' | 'max'

/**
 * Piecewise linear interpolation over a set of (x, y) anchors.
 *
 * Anchors must be sorted ascending by x. Duplicate x values are forbidden.
 *
 * lowerPolicy — behaviour when x < anchors[0][0]:
 *   'clamp' → return anchors[0][1]
 *   'zero'  → return 0
 *
 * upperPolicy — behaviour when x > anchors[n-1][0]:
 *   'clamp' → return anchors[n-1][1]
 *   'max'   → return anchors[n-1][1]  (alias for clamp; future proofed)
 */
export function piecewise(
  x: number,
  anchors: ReadonlyArray<readonly [number, number]>,
  lowerPolicy: 'clamp' | 'zero' = 'clamp',
  upperPolicy: 'clamp' | 'max' = 'clamp',
): number {
  if (anchors.length < 2) {
    throw new RangeError(`piecewise: need at least 2 anchors, got ${anchors.length}`)
  }

  const first = anchors[0]!
  const last = anchors[anchors.length - 1]!

  if (x < first[0]) {
    return lowerPolicy === 'zero' ? 0 : first[1]
  }

  if (x > last[0]) {
    // 'max' is semantically identical to 'clamp' for an upper bound
    return last[1]
  }

  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i]!
    const b = anchors[i + 1]!
    if (x <= b[0]) {
      return lerp(x, a[0], a[1], b[0], b[1])
    }
  }

  // Unreachable, but satisfies TypeScript exhaustiveness check
  return last[1]
}
