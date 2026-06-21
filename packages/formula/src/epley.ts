/**
 * Epley one-rep-max estimator: weight × (1 + reps / 30).
 *
 * Returns weightKg when reps = 0 (already a 1RM attempt).
 * Returns 0 when weightKg = 0.
 */
export function epley(weightKg: number, reps: number): number {
  if (weightKg < 0) throw new RangeError(`epley: weightKg must be >= 0, got ${weightKg}`)
  if (reps < 0) throw new RangeError(`epley: reps must be >= 0, got ${reps}`)
  return weightKg * (1 + reps / 30)
}
