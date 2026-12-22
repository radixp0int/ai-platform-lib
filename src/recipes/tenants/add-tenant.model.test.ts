import { describe, expect, it } from 'vitest'
import { todayIso } from '../../fixtures/as-of-today'
import {
  checkTenantStep,
  EMPTY_TENANT,
  tenantFrom,
  tenantSlug,
  withName,
  type TenantDraft,
} from './add-tenant.model'
import { ORGS } from './tenants.fixtures'

const full: TenantDraft = {
  ...EMPTY_TENANT,
  name: ' Cedar Point Health ',
  id: 'cedar-point-health',
  domain: 'CedarPoint.example',
  seats: '200',
  adminName: ' Avery Cole ',
  adminEmail: 'avery.cole@cedarpoint.example',
}

describe('the ID that follows the name', () => {
  it('is a slug, with accents dropped and not their letters', () => {
    expect(tenantSlug('  Ñandú & Sons, Ltd. ')).toBe('nandu-sons-ltd')
  })

  it('follows the name until the person writes their own', () => {
    const typed = withName(withName(EMPTY_TENANT, 'Cedar'), 'Cedar Point')
    expect(typed.id).toBe('cedar-point')
    expect(withName({ ...typed, id: 'cp' }, 'Cedar Point Health').id).toBe('cp')
  })
})

describe('what each step asks', () => {
  it('passes a filled draft on every step', () => {
    for (const step of ['organisation', 'plan', 'admin'] as const) {
      expect(checkTenantStep(step, full, ORGS)).toEqual({})
    }
  })

  it('names every field an empty draft is missing', () => {
    expect(Object.keys(checkTenantStep('organisation', EMPTY_TENANT, ORGS))).toEqual([
      'name',
      'id',
      'domain',
    ])
    expect(Object.keys(checkTenantStep('plan', { ...EMPTY_TENANT, spaces: [] }, ORGS))).toEqual([
      'seats',
      'spaces',
    ])
    expect(Object.keys(checkTenantStep('admin', EMPTY_TENANT, ORGS))).toEqual([
      'adminName',
      'adminEmail',
    ])
  })

  it('refuses a name or ID another tenant has', () => {
    const taken = { ...full, name: 'bayshore foods', id: 'capstone-travel' }
    expect(checkTenantStep('organisation', taken, ORGS)).toEqual({
      name: 'There is already a tenant with this name.',
      id: 'Another tenant has this ID.',
    })
  })

  it.each(['0', '-3', '2.5', 'many'])('refuses %s seats', (seats) => {
    expect(checkTenantStep('plan', { ...full, seats }, ORGS).seats).toBeDefined()
  })
})

it('makes the row the Tenants page lists', () => {
  expect(tenantFrom(full)).toEqual({
    id: 'cedar-point-health',
    name: 'Cedar Point Health',
    domain: 'cedarpoint.example',
    plan: 'Growth',
    region: 'US East',
    contact: 'Avery Cole',
    email: 'avery.cole@cedarpoint.example',
    seatsUsed: 0,
    seats: 200,
    created: todayIso(),
  })
})
