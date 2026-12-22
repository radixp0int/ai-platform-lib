// The draft the Add a tenant wizard fills, what each step asks of it, and the
// tenant it makes. No React, so every rule can be checked on its own.
import { todayIso } from '../../fixtures/as-of-today'
import type { SpaceId } from '../../fixtures/platform/tenants'
import type { Org, Plan, Region } from './tenants.fixtures'

export type TenantDraft = {
  name: string
  /** The slug in every link to the tenant. It cannot be changed once created. */
  id: string
  domain: string
  region: Region
  plan: Plan
  /** As typed, so a half-written figure is not turned into another one. */
  seats: string
  spaces: SpaceId[]
  adminName: string
  adminEmail: string
}

export const EMPTY_TENANT: TenantDraft = {
  name: '',
  id: '',
  domain: '',
  region: 'US East',
  plan: 'Growth',
  seats: '',
  spaces: ['chat'],
  adminName: '',
  adminEmail: '',
}

export type TenantStep = 'organisation' | 'plan' | 'admin'
export const TENANT_STEPS: TenantStep[] = ['organisation', 'plan', 'admin']

export type TenantErrors = Partial<Record<keyof TenantDraft, string>>

/** "juniper-ridge-health" for "Juniper Ridge Health"; accents are dropped, not the letters. */
export const tenantSlug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** A new name brings its ID with it, until the person writes an ID of their own. */
export const withName = (draft: TenantDraft, name: string): TenantDraft => ({
  ...draft,
  name,
  id: draft.id === tenantSlug(draft.name) ? tenantSlug(name) : draft.id,
})

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const DOMAIN = /^[^\s@]+\.[^\s@]+$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SEATS = /^[1-9]\d*$/

/** What is wrong on one step, by field. Empty when the step can be left. */
export function checkTenantStep(
  step: TenantStep,
  draft: TenantDraft,
  existing: readonly Org[],
): TenantErrors {
  const errors: TenantErrors = {}
  if (step === 'organisation') {
    const name = draft.name.trim()
    if (!name) errors.name = 'Enter the tenant’s name.'
    else if (existing.some((org) => org.name.toLowerCase() === name.toLowerCase())) {
      errors.name = 'There is already a tenant with this name.'
    }
    if (!SLUG.test(draft.id)) errors.id = 'Use lowercase letters, numbers and hyphens.'
    else if (existing.some((org) => org.id === draft.id || tenantSlug(org.name) === draft.id)) {
      errors.id = 'Another tenant has this ID.'
    }
    if (!DOMAIN.test(draft.domain.trim())) errors.domain = 'Enter a domain, such as example.com.'
  }
  if (step === 'plan') {
    if (!SEATS.test(draft.seats.trim())) errors.seats = 'Enter a whole number of seats.'
    if (draft.spaces.length === 0) errors.spaces = 'Choose at least one space.'
  }
  if (step === 'admin') {
    if (!draft.adminName.trim()) errors.adminName = 'Enter the admin’s name.'
    if (!EMAIL.test(draft.adminEmail.trim())) {
      errors.adminEmail = 'Enter an email address, such as name@example.com.'
    }
  }
  return errors
}

/** The row the Tenants page lists for a finished draft. Nobody has signed in yet. */
export const tenantFrom = (draft: TenantDraft): Org => ({
  id: draft.id,
  name: draft.name.trim(),
  domain: draft.domain.trim().toLowerCase(),
  plan: draft.plan,
  region: draft.region,
  contact: draft.adminName.trim(),
  email: draft.adminEmail.trim(),
  seatsUsed: 0,
  seats: Number(draft.seats),
  created: todayIso(),
})
