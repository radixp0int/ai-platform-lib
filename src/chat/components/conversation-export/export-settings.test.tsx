import { fireEvent, render, renderHook, screen, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ConversationExportSettings } from './export-settings'
import { resolveConversationExports, type ConversationExportPolicy } from './settings'
import { useExportPreferences, type ExportSnapshot } from './use-export-preferences'

const policy: ConversationExportPolicy = {
  enabled: true,
  formats: ['pdf', 'copy', 'diagnostics'],
  locked: { pdf: true, diagnostics: false },
}
const values = { pdf: false, diagnostics: true, copy: false }
const snapshot = { policy, values }

describe('managed exports', () => {
  it('shows forced values and sends only user changes, including reset', () => {
    const onValueChange = vi.fn()
    const props = { ...snapshot, onValueChange }
    render(<ConversationExportSettings {...props} />)
    const pdf = screen.getByRole('switch', { name: /Print.*Managed/ })
    expect(pdf).toBeDisabled()
    expect(pdf).toBeChecked()
    const diag = screen.getByRole('switch', { name: /diagnostics.*Managed/i })
    expect(diag).toBeDisabled()
    expect(diag).not.toBeChecked()
    const state = resolveConversationExports(props)
    expect(state.formats).toEqual(['pdf'])
    state.set('pdf', false)
    state.set('diagnostics', true)
    expect(onValueChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('switch', { name: /Copy/ }))
    state.reset?.()
    expect(onValueChange.mock.calls).toEqual([[{ copy: true }], [{ enabled: true, copy: true }]])
  })
  it('keeps hidden controls out of resets and applies refreshed locks immediately', () => {
    const onValueChange = vi.fn()
    const props = { values: {}, onValueChange, policy: { ...policy, formats: ['copy'] as const } }
    const state = resolveConversationExports(props)
    state.set('pdf', true)
    state.reset?.()
    expect(onValueChange.mock.calls).toEqual([[{ enabled: true, copy: true }]])
    const { rerender } = render(<ConversationExportSettings {...props} />)
    expect(screen.getAllByRole('switch')).toHaveLength(2)
    const off = { ...props, policy: { ...policy, locked: { enabled: false } } }
    rerender(<ConversationExportSettings {...off} />)
    expect(screen.getByRole('switch')).toBeDisabled()
    expect(resolveConversationExports(off).reset).toBeUndefined()
    expect(resolveConversationExports(off).formats).toEqual([])
    rerender(<ConversationExportSettings {...props} policy={null} />)
    expect(screen.queryByRole('switch')).toBeNull()
    rerender(<ConversationExportSettings {...snapshot} />)
    expect(screen.getAllByRole('switch').every((s) => s.hasAttribute('disabled'))).toBe(true)
  })
  it('uses the server response and ignores old requests after a scope change', async () => {
    let finish!: (snapshot: ExportSnapshot) => void
    const slow = new Promise<ExportSnapshot>((resolve) => {
      finish = resolve
    })
    const store = {
      load: vi.fn(async (scope: string) => (scope === 'A' ? slow : snapshot)),
      save: vi.fn(async () => ({ policy, values: { copy: true } })),
    }
    const { result, rerender } = renderHook((scope) => useExportPreferences(scope, store), {
      initialProps: 'A',
    })
    expect(result.current.formats).toEqual([])
    rerender('B')
    await waitFor(() => expect(result.current.status).toBe('ready'))
    await act(async () => finish({ policy: { ...policy, enabled: false }, values: {} }))
    expect(result.current.formats).toEqual(['pdf'])
    await act(async () => result.current.set('copy', true))
    expect(store.save).toHaveBeenCalledWith('B', { copy: true }, expect.any(AbortSignal))
    expect(result.current.formats).toEqual(['pdf', 'copy'])
  })
  it('fails closed on load and save errors until a reload succeeds', async () => {
    const store = {
      load: vi.fn(async () => snapshot).mockRejectedValueOnce(Error('offline')),
      save: vi.fn().mockRejectedValue(Error('denied')),
    }
    const { result } = renderHook(() => useExportPreferences('A', store))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.formats).toEqual([])
    await act(async () => result.current.reload())
    expect(result.current.status).toBe('ready')
    await act(async () => result.current.set('copy', true))
    expect(result.current.status).toBe('error')
    expect(result.current.formats).toEqual([])
  })
})
