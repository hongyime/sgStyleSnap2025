import { describe, it, expect } from 'vitest'
import { calculateQuota, getQuotaMessage } from '@/utils/quota-calculator'

describe('regression snapshots (serialized outputs)', () => {
  it('calculateQuota shape', () => {
    expect(JSON.stringify(calculateQuota(3, 50))).toMatchSnapshot()
  })
  it('getQuotaMessage at quota', () => {
    expect(getQuotaMessage(calculateQuota(50, 50))).toMatchSnapshot()
  })
})
