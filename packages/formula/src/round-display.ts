/**
 * Round to 1 decimal place using "round half away from zero" (commercial rounding).
 * JavaScript's Math.round uses "round half up" which can produce asymmetric results
 * for negative numbers; this function is symmetric.
 *
 * roundDisplay(54.25) === 54.3
 * roundDisplay(54.24) === 54.2
 * roundDisplay(-54.25) === -54.3
 */
export function roundDisplay(x: number): number {
  return Math.sign(x) * Math.round(Math.abs(x) * 10) / 10
}
