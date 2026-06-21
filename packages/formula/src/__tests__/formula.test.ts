import { describe, it, expect } from 'vitest'
import { clamp, lerp, safeDiv, piecewise, epley, roundDisplay } from '../index.js'

describe('clamp', () => {
  it('returns x when within bounds', () => expect(clamp(50, 0, 100)).toBe(50))
  it('clamps to lo', () => expect(clamp(-5, 0, 100)).toBe(0))
  it('clamps to hi', () => expect(clamp(105, 0, 100)).toBe(100))
  it('handles equal bounds', () => expect(clamp(42, 42, 42)).toBe(42))
  it('throws when lo > hi', () => expect(() => clamp(0, 10, 5)).toThrow(RangeError))
})

describe('lerp', () => {
  it('returns y0 at x0', () => expect(lerp(0, 0, 0, 100, 100)).toBe(0))
  it('returns y1 at x1', () => expect(lerp(100, 0, 0, 100, 100)).toBe(100))
  it('returns midpoint at midpoint', () => expect(lerp(50, 0, 0, 100, 100)).toBe(50))
  it('clamps below x0', () => expect(lerp(-10, 0, 20, 100, 80)).toBe(20))
  it('clamps above x1', () => expect(lerp(110, 0, 20, 100, 80)).toBe(80))
  it('throws when x0 === x1', () => expect(() => lerp(5, 5, 0, 5, 100)).toThrow(RangeError))
  it('maps descending y correctly', () => expect(lerp(25, 0, 100, 100, 0)).toBe(75))
})

describe('safeDiv', () => {
  it('divides normally', () => expect(safeDiv(10, 4, 0)).toBeCloseTo(2.5))
  it('returns fallback for zero divisor', () => expect(safeDiv(10, 0, 99)).toBe(99))
  it('returns fallback for null', () => expect(safeDiv(10, null, 99)).toBe(99))
  it('returns fallback for undefined', () => expect(safeDiv(10, undefined, 99)).toBe(99))
  it('returns fallback for NaN', () => expect(safeDiv(10, NaN, 99)).toBe(99))
})

describe('piecewise', () => {
  const anchors = [[0, 0], [50, 50], [100, 100]] as const

  it('returns y for exact anchor x', () => expect(piecewise(50, anchors)).toBe(50))
  it('interpolates between anchors', () => expect(piecewise(25, anchors)).toBe(25))
  it('clamps below lower bound', () => expect(piecewise(-10, anchors, 'clamp')).toBe(0))
  it('returns 0 for lower zero policy', () => expect(piecewise(-10, anchors, 'zero')).toBe(0))
  it('clamps above upper bound', () => expect(piecewise(110, anchors)).toBe(100))
  it('throws with fewer than 2 anchors', () => expect(() => piecewise(5, [[1, 1]])).toThrow(RangeError))

  it('handles non-uniform anchors', () => {
    const a = [[0, 0], [30, 75], [100, 100]] as const
    expect(piecewise(15, a)).toBe(37.5)
  })
})

describe('epley', () => {
  it('golden: epley(60, 8) === 76', () => expect(epley(60, 8)).toBe(76))
  it('returns weightKg when reps = 0', () => expect(epley(100, 0)).toBe(100))
  it('returns 0 when weightKg = 0', () => expect(epley(0, 10)).toBe(0))
  it('throws for negative weight', () => expect(() => epley(-1, 5)).toThrow(RangeError))
  it('throws for negative reps', () => expect(() => epley(60, -1)).toThrow(RangeError))
})

describe('roundDisplay', () => {
  it('rounds to 1 decimal', () => expect(roundDisplay(54.25)).toBe(54.3))
  it('rounds down', () => expect(roundDisplay(54.24)).toBe(54.2))
  it('symmetric for negatives', () => expect(roundDisplay(-54.25)).toBe(-54.3))
  it('handles integers', () => expect(roundDisplay(54)).toBe(54))
  it('handles zero', () => expect(roundDisplay(0)).toBe(0))
})
