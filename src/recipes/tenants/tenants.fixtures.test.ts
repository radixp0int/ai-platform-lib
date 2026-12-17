import { describe, expect, it } from 'vitest'
import { DEFAULT_TENANT_NAME } from '../../fixtures/platform/tenants'
import { CURRENT_ORG_ID, ORGS, PLANS, initialsOf } from './tenants.fixtures'

describe('tenants fixtures', () => {
  it('has fifteen tenants, and you are in the default tenant', () => {
    expect(ORGS).toHaveLength(15)
    expect(ORGS.find((o) => o.id === CURRENT_ORG_ID)?.name).toBe(DEFAULT_TENANT_NAME)
  })

  it('splits the plans six, six and three', () => {
    expect(PLANS.map((plan) => ORGS.filter((o) => o.plan === plan).length)).toEqual([6, 6, 3])
  })

  it('takes two initials from a name', () => {
    expect(initialsOf('Alderfinch Group')).toBe('AG')
    expect(initialsOf('Harbor Lane Logistics')).toBe('HL')
  })
})
