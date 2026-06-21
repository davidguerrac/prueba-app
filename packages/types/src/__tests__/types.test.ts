import { describe, it, expect } from 'vitest'
import { SeasonWeightsSchema, IriModeSchema, IriComponentSchema, toConfidenceTier } from '../index.js'

describe('SeasonWeightsSchema', () => {
  it('accepts weights that sum to exactly 1.000', () => {
    expect(() =>
      SeasonWeightsSchema.parse({
        composition: 0.20,
        strength: 0.25,
        sleep_recovery: 0.20,
        cardio: 0.20,
        habits: 0.15,
      }),
    ).not.toThrow()
  })

  it('accepts weights within ±0.001 tolerance', () => {
    // Sum = 1.0009 — within tolerance
    expect(() =>
      SeasonWeightsSchema.parse({
        composition: 0.201,
        strength: 0.25,
        sleep_recovery: 0.20,
        cardio: 0.20,
        habits: 0.15,
      }),
    ).not.toThrow()
  })

  it('throws INVALID_SEASON_WEIGHTS when sum != 1.000 by >= 0.001', () => {
    const result = SeasonWeightsSchema.safeParse({
      composition: 0.30,
      strength: 0.25,
      sleep_recovery: 0.20,
      cardio: 0.20,
      habits: 0.15,
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('INVALID_SEASON_WEIGHTS')
    }
  })

  it('throws when sum is 0 (all zeros)', () => {
    const result = SeasonWeightsSchema.safeParse({
      composition: 0,
      strength: 0,
      sleep_recovery: 0,
      cardio: 0,
      habits: 0,
    })
    expect(result.success).toBe(false)
  })
})

describe('IriModeSchema', () => {
  it('accepts all valid modes', () => {
    expect(() => IriModeSchema.parse('calibration')).not.toThrow()
    expect(() => IriModeSchema.parse('transition')).not.toThrow()
    expect(() => IriModeSchema.parse('goal')).not.toThrow()
  })

  it('rejects unknown modes', () => {
    expect(() => IriModeSchema.parse('unknown')).toThrow()
  })
})

describe('IriComponentSchema', () => {
  it('accepts all five components', () => {
    for (const c of ['composition', 'strength', 'sleep_recovery', 'cardio', 'habits']) {
      expect(() => IriComponentSchema.parse(c)).not.toThrow()
    }
  })

  it('rejects iri_mode values (calibration, transition, goal)', () => {
    expect(() => IriComponentSchema.parse('calibration')).toThrow()
    expect(() => IriComponentSchema.parse('transition')).toThrow()
    expect(() => IriComponentSchema.parse('goal')).toThrow()
  })
})

describe('toConfidenceTier', () => {
  it('returns high at 0.80', () => expect(toConfidenceTier(0.80)).toBe('high'))
  it('returns high above 0.80', () => expect(toConfidenceTier(0.95)).toBe('high'))
  it('returns medium at 0.60', () => expect(toConfidenceTier(0.60)).toBe('medium'))
  it('returns medium between 0.60 and 0.80', () => expect(toConfidenceTier(0.70)).toBe('medium'))
  it('returns low below 0.60', () => expect(toConfidenceTier(0.59)).toBe('low'))
  it('returns low at 0', () => expect(toConfidenceTier(0)).toBe('low'))
})
