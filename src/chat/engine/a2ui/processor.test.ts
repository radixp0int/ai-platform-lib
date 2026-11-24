import { describe, expect, it, vi } from 'vitest'
import { applyMessage, buildAction, readPath, SurfaceStore, writePath } from './processor'
import type { A2uiServerMessage, SurfaceState } from './types'

const v = '1.0'
const create: A2uiServerMessage = { version: v, createSurface: { surfaceId: 's1' } }

describe('JSON Pointer', () => {
  it('reads and writes nested paths without mutating', () => {
    const model = { a: { b: 1 } }
    const next = writePath(model, '/a/c', 2)
    expect(readPath(next, '/a/c')).toBe(2)
    expect(model).toEqual({ a: { b: 1 } })
  })

  it('deletes on null and replaces the model at the root', () => {
    expect(writePath({ a: 1, b: 2 }, '/a', null)).toEqual({ b: 2 })
    expect(writePath({ a: 1 }, '/', { z: 1 })).toEqual({ z: 1 })
  })

  it('unescapes ~1 and ~0', () => {
    expect(readPath({ 'a/b': { '~': 3 } }, '/a~1b/~0')).toBe(3)
  })
})

describe('applyMessage', () => {
  it('creates a surface with its data model and components', () => {
    const r = applyMessage(
      {},
      {
        version: v,
        createSurface: {
          surfaceId: 's1',
          dataModel: { name: 'Ada' },
          components: [{ id: 'root', component: 'Text', text: { '@path': '/name' } }],
        },
      },
    )
    expect(r.created).toEqual(['s1'])
    expect(r.surfaces.s1.components.root.component).toBe('Text')
    expect(r.surfaces.s1.dataModel).toEqual({ name: 'Ada' })
  })

  it('rejects another spec version', () => {
    const r = applyMessage({}, { version: '0.9', createSurface: { surfaceId: 's1' } })
    expect(r.error?.code).toBe('VALIDATION_FAILED')
    expect(r.surfaces).toEqual({})
  })

  it('rejects a duplicate surface and an update to a missing one', () => {
    const { surfaces } = applyMessage({}, create)
    expect(applyMessage(surfaces, create).error?.code).toBe('INTEGRITY_ERROR')
    const missing = applyMessage(surfaces, {
      version: v,
      updateDataModel: { surfaceId: 'nope', path: '/a', value: 1 },
    })
    expect(missing.error?.code).toBe('INTEGRITY_ERROR')
  })

  it('reads the pre-rename catalogId key as @catalogId', () => {
    const { surfaces } = applyMessage({}, create)
    const r = applyMessage(surfaces, {
      version: v,
      updateComponents: {
        surfaceId: 's1',
        components: [{ id: 'root', component: 'Text', catalogId: 'x' }],
      },
    })
    expect(r.surfaces.s1.components.root['@catalogId']).toBe('x')
    expect('catalogId' in r.surfaces.s1.components.root).toBe(false)
  })

  it('unlocks a locked surface when the agent updates it', () => {
    const { surfaces } = applyMessage({}, create)
    const locked = { s1: { ...surfaces.s1, locked: true } }
    const r = applyMessage(locked, { version: v, updateDataModel: { surfaceId: 's1', value: {} } })
    expect(r.surfaces.s1.locked).toBe(false)
  })

  it('deletes a surface', () => {
    const { surfaces } = applyMessage({}, create)
    expect(
      applyMessage(surfaces, { version: v, deleteSurface: { surfaceId: 's1' } }).surfaces,
    ).toEqual({})
  })
})

describe('buildAction', () => {
  it('resolves context bindings at press time', () => {
    const surface: SurfaceState = {
      id: 's1',
      components: {},
      dataModel: { form: { method: 'card' } },
      locked: false,
      revision: 0,
    }
    const action = buildAction(
      surface,
      {
        id: 'submit',
        component: 'Button',
        action: {
          event: {
            name: 'submit',
            userMessage: 'Sent',
            context: { method: { '@path': '/form/method' }, fixed: 1 },
          },
        },
      },
      new Date('2026-11-23T00:00:00Z'),
    )
    expect(action).toEqual({
      name: 'submit',
      surfaceId: 's1',
      sourceComponentId: 'submit',
      timestamp: '2026-11-23T00:00:00.000Z',
      context: { method: 'card', fixed: 1 },
      userMessage: 'Sent',
    })
  })
})

describe('SurfaceStore', () => {
  it('applies in order, keeps going past a bad message, and notifies once', () => {
    const store = new SurfaceStore()
    const listener = vi.fn()
    store.subscribe(listener)
    const { created, errors } = store.apply([
      create,
      { version: v, updateDataModel: { surfaceId: 'missing', value: 1 } },
      { version: v, updateDataModel: { surfaceId: 's1', path: '/a', value: 1 } },
    ])
    expect(created).toEqual(['s1'])
    expect(errors).toHaveLength(1)
    expect(store.get('s1')?.dataModel).toEqual({ a: 1 })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('ignores input writes while locked', () => {
    const store = new SurfaceStore()
    store.apply([create])
    store.lock('s1')
    store.write('s1', '/a', 1)
    expect(store.get('s1')?.dataModel).toEqual({})
  })
})
