/**
 * Safe division. Returns fallback when b is 0, null, undefined, or NaN.
 */
export function safeDiv(
  a: number,
  b: number | null | undefined,
  fallback: number,
): number {
  if (b == null || !isFinite(b) || b === 0) return fallback
  return a / b
}
