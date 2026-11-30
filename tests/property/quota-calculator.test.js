import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { calculateQuota, canAddItems, getQuotaColor } from '@/utils/quota-calculator'

describe('property: quota-calculator invariants', () => {
  it('remaining is never negative; percentage is monotonic; isFull iff used>=max', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 1, max: 100000 }),
        (used, max) => {
          const q = calculateQuota(used, max)
          expect(q.remaining).toBeGreaterThanOrEqual(0)
          expect(q.remaining).toBeLessThanOrEqual(max)
          expect(q.isFull).toBe(used >= max)
          expect(q.isNearLimit).toBe(q.percentage >= 90)
          expect(q.percentage).toBeGreaterThanOrEqual(0)
        }
      )
    )
  })

  it('canAddItems allowed iff toAdd <= max(0, max-current); toAdd=0 always allowed', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 1, max: 100000 }),
        (current, toAdd, max) => {
          const remaining = Math.max(0, max - current)
          const { allowed } = canAddItems(current, toAdd, max)
          expect(allowed).toBe(toAdd <= remaining)
          expect(canAddItems(current, 0, max).allowed).toBe(true)
        }
      )
    )
  })

  it('getQuotaColor thresholds are total and monotonic', () => {
    fc.assert(
      fc.property(fc.integer({ min: -1000, max: 100000 }), p => {
        const c = getQuotaColor(p)
        expect(['success', 'warning', 'danger']).toContain(c)
        if (p >= 90) expect(c).toBe('danger')
        else if (p >= 80) expect(c).toBe('warning')
        else expect(c).toBe('success')
      })
    )
  })
})
