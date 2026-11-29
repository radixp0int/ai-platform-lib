import { describe, expect, it } from 'vitest'
import { findRun } from './runs'
import { VENDOR_CONTRACT_SPEC } from './vendor-contract-review'
import { WORKFLOWS, reviewStep } from './workflows'

describe('the demo’s runs', () => {
  it('has a run page for every live run and last run the list links to', () => {
    for (const row of WORKFLOWS) {
      const id = row.runId ?? row.lastRun?.id
      expect(findRun(row.id, id!), row.name).toBeDefined()
    }
  })

  it('has the step each Review link names', () => {
    for (const row of WORKFLOWS.filter((w) => w.status === 'needs' || w.status === 'failed')) {
      const steps = findRun(row.id, row.runId!)!.trace.steps
      // The two runs written out in full name the same step in their own words.
      expect(
        steps.some((s) => s.id === reviewStep(row)!.id || s.title === reviewStep(row)!.name),
        row.name,
      ).toBe(true)
    }
  })

  it('has a run page for every row of the vendor review’s Runs tab', () => {
    for (const row of VENDOR_CONTRACT_SPEC.runs) {
      expect(findRun(VENDOR_CONTRACT_SPEC.id, row.id)?.trace.id).toBe(row.id)
    }
    expect(findRun(VENDOR_CONTRACT_SPEC.id, '4803')?.outcome).toBe('Declined')
  })

  it('names every step the workflow defines the way its run does', () => {
    const defined = VENDOR_CONTRACT_SPEC.stages.flatMap((s) => s.columns.flat().map((x) => x.id))
    const ran = findRun(VENDOR_CONTRACT_SPEC.id, '4821')!.trace.steps.map((s) => s.id)
    expect(ran).toEqual(defined)
  })
})
