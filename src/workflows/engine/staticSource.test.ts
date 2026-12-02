import { describe, expect, it, vi } from 'vitest'
import { createStaticRunSource, staticRunSource } from './staticSource'
import type { RunEvent, RunSource } from './types'

function open(source: RunSource = createStaticRunSource()) {
  const events: RunEvent[] = []
  const unsubscribe = source.subscribe((e) => events.push(e))
  const take = () => events.splice(0)
  return { source, events, take, unsubscribe }
}

const types = (events: RunEvent[]) => events.map((e) => e.type)

describe('the static run source', () => {
  it('has nothing to switch between', () => {
    expect(createStaticRunSource().variants).toEqual([])
  })

  it('tells a new listener the whole run, then that it is connected', () => {
    const { events } = open()
    expect(types(events)).toEqual(['snapshot', 'connection'])
    const [snapshot, connection] = events
    expect(connection).toEqual({ type: 'connection', state: 'open' })
    if (snapshot.type !== 'snapshot') throw new Error('expected a snapshot')
    expect(snapshot.graph.title).toBe('Vendor contract review')
    expect(snapshot.phase).toBe('awaiting')
    expect(snapshot.statuses.approve).toBe('waiting')
    expect(snapshot.awaiting).toEqual([
      { stepId: 'approve', decisions: ['approved', 'changes', 'declined'], dueLabel: '3h 40m' },
    ])
    expect(snapshot.log.length).toBeGreaterThan(0)
    expect(snapshot.log[0]).toMatchObject({ stepId: 'trigger', elapsedMs: 0 })
  })

  it('has one shared instance for the app', () => {
    expect(typeof staticRunSource.subscribe).toBe('function')
    expect(staticRunSource).toBe(staticRunSource)
  })

  it('stops telling a listener once it unsubscribes', () => {
    const { source, take, unsubscribe } = open()
    take()
    unsubscribe()
    source.decide('approve', 'approved')
    expect(take()).toEqual([])
  })

  describe('approving', () => {
    it('logs the decision and moves the steps after the gate', () => {
      const { source, take } = open()
      take()
      source.decide('approve', 'approved')
      const events = take()

      const stepChanges = events.filter((e) => e.type === 'step')
      // Only what changed is announced: the notification was queued already.
      expect(
        stepChanges.filter((e) => e.change.status).map((e) => [e.stepId, e.change.status]),
      ).toEqual([
        ['approve', 'approved'],
        ['letter', 'running'],
      ])
      // The approval's outputs are what the letter is written from.
      expect(
        stepChanges.find((e) => e.stepId === 'approve' && e.change.io)?.change.io?.outputs.length,
      ).toBeGreaterThan(0)
      expect(
        events.filter((e) => e.type === 'log').flatMap((e) => e.entries.map((x) => x.text)),
      ).toEqual(['Approved', 'Preparing the approval letter'])
      expect(events.at(-1)).toEqual({ type: 'phase', phase: 'running' })
    })

    it('puts a note in the log with the verdict', () => {
      const { source, take } = open()
      take()
      source.decide('approve', 'approved', 'Looks fine')
      const [log] = take().filter((e) => e.type === 'log')
      expect(log.entries[0]).toMatchObject({
        level: 'human',
        source: 'Dana W.',
        text: 'Approved — “Looks fine”',
      })
    })

    it('numbers each log entry after the last', () => {
      const { source, take } = open()
      const [snapshot] = take()
      if (snapshot.type !== 'snapshot') throw new Error('expected a snapshot')
      source.decide('approve', 'approved')
      const ids = take()
        .filter((e) => e.type === 'log')
        .flatMap((e) => e.entries.map((x) => x.id))
      expect(ids).toEqual([
        `run-4821-${snapshot.log.length}`,
        `run-4821-${snapshot.log.length + 1}`,
      ])
    })
  })

  describe('sending it back for changes', () => {
    it('reopens the memo and keeps running', () => {
      const { source, take } = open()
      take()
      source.decide('approve', 'changes', 'Tighten section 4')
      const events = take()
      const changes = events
        .filter((e) => e.type === 'step')
        .map((e) => [e.stepId, e.change.status])
      expect(changes).toEqual(
        expect.arrayContaining([
          ['approve', 'changes'],
          ['memo', 'running'],
        ]),
      )
      const texts = events
        .filter((e) => e.type === 'log')
        .flatMap((e) => e.entries.map((x) => x.text))
      expect(texts[0]).toBe('Sent back for changes — “Tighten section 4”')
      expect(texts).toContain('Revising the memo with your notes')
      expect(events.at(-1)).toEqual({ type: 'phase', phase: 'running' })
    })
  })

  describe('declining', () => {
    it('fails the gate, skips what comes after it and finishes the run', () => {
      const { source, take } = open()
      take()
      source.decide('approve', 'declined')
      const events = take()
      expect(
        events.filter((e) => e.type === 'step').map((e) => [e.stepId, e.change.status]),
      ).toEqual([
        ['approve', 'failed'],
        ['letter', 'skipped'],
        ['notify', 'skipped'],
      ])
      expect(events.find((e) => e.type === 'phase')).toEqual({ type: 'phase', phase: 'finished' })
      const logs = events.filter((e) => e.type === 'log').flatMap((e) => e.entries)
      expect(logs.map((l) => [l.level, l.text])).toEqual([
        ['human', 'Declined'],
        ['warn', 'Decision letter and notification skipped'],
      ])
    })
  })

  describe('ignoring what it cannot do', () => {
    it('ignores a decision on any other step', () => {
      const { source, take } = open()
      take()
      source.decide('memo', 'approved')
      expect(take()).toEqual([])
    })

    it('ignores a second decision once the gate has been decided', () => {
      const { source, take } = open()
      source.decide('approve', 'approved')
      take()
      source.decide('approve', 'declined')
      expect(take()).toEqual([])
    })

    it('ignores a control it does not know', () => {
      const { source, take } = open()
      take()
      source.control('pause' as never)
      expect(take()).toEqual([])
    })
  })

  describe('starting over', () => {
    it('restarts on a control, with the gate open again', () => {
      const { source, take } = open()
      source.decide('approve', 'approved')
      take()
      source.control('restart')
      const [snapshot] = take()
      if (snapshot.type !== 'snapshot') throw new Error('expected a snapshot')
      expect(snapshot.statuses.approve).toBe('waiting')
      expect(snapshot.phase).toBe('awaiting')
      expect(snapshot.awaiting).toHaveLength(1)
    })

    it('is what starting does, there being only one run', () => {
      const { source, take } = open()
      source.decide('approve', 'declined')
      take()
      const control = vi.spyOn(source, 'control')
      source.start('vendor-review')
      expect(control).toHaveBeenCalledWith('restart')
      expect(types(take())).toEqual(['snapshot'])
    })

    it('can be decided again after a restart', () => {
      const { source, take } = open()
      source.decide('approve', 'approved')
      source.control('restart')
      take()
      source.decide('approve', 'declined')
      expect(take().some((e) => e.type === 'phase' && e.phase === 'finished')).toBe(true)
    })
  })

  describe('a snapshot after a decision', () => {
    it('shows the gate closed, so a later listener sees where the run is', () => {
      const { source } = open()
      source.decide('approve', 'approved')
      const later = open(source)
      const snapshot = later.events[0]
      if (snapshot.type !== 'snapshot') throw new Error('expected a snapshot')
      expect(snapshot.statuses.approve).toBe('approved')
      expect(snapshot.phase).toBe('running')
      expect(snapshot.awaiting).toEqual([])
    })
  })
})
