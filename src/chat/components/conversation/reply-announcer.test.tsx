import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Message } from '../../engine/types'
import { ReplyAnnouncer } from './reply-announcer'
import { spokenText } from './spoken-text'

const reply = (over: Partial<Message> = {}): Message => ({
  id: 2,
  role: 'assistant',
  content: '',
  ...over,
})
const said = () => document.querySelector('[data-reply-announcer]')!.textContent

describe('ReplyAnnouncer', () => {
  afterEach(() => vi.useRealTimers())

  it('says a reply once it has arrived, not as it streams, then clears it', () => {
    vi.useFakeTimers()
    const { rerender } = render(<ReplyAnnouncer messages={[reply({ streaming: true })]} />)
    rerender(<ReplyAnnouncer messages={[reply({ streaming: true, content: 'Two of' })]} />)
    expect(said()).toBe('')
    rerender(
      <ReplyAnnouncer
        messages={[
          reply({
            content: '**Two** of them [1].',
            sources: [{ id: 1, title: 'A', markdown: '' }],
          }),
        ]}
      />,
    )
    expect(said()).toBe('Reply: Two of them.')
    act(() => void vi.advanceTimersByTime(7000))
    expect(said()).toBe('')
  })

  it('is quiet for a reply that was already there', () => {
    render(<ReplyAnnouncer messages={[reply({ content: 'From last week.' })]} />)
    expect(said()).toBe('')
  })

  it('says a stopped reply was stopped, and leaves a failed one to its alert', () => {
    const { rerender } = render(<ReplyAnnouncer messages={[reply({ streaming: true })]} />)
    rerender(<ReplyAnnouncer messages={[reply({ stopped: true, content: 'Half' })]} />)
    expect(said()).toBe('Reply stopped')

    const failing = reply({ id: 4, streaming: true })
    rerender(<ReplyAnnouncer messages={[failing]} />)
    rerender(
      <ReplyAnnouncer
        messages={[{ ...failing, streaming: false, error: { message: 'Timed out' } }]}
      />,
    )
    expect(said()).toBe('Reply stopped')
  })

  it('uses the host’s wording', () => {
    const label = () => 'Answer ready'
    const { rerender } = render(
      <ReplyAnnouncer messages={[reply({ streaming: true })]} label={label} />,
    )
    rerender(<ReplyAnnouncer messages={[reply({ content: 'Yes.' })]} label={label} />)
    expect(said()).toBe('Answer ready')
  })
})

describe('spokenText', () => {
  it('keeps the words and drops the marks', () => {
    expect(
      spokenText('## Next\n\n- [x] Call **Ana**\n- Send the [policy](https://a.example)'),
    ).toBe('Next Call Ana Send the policy')
    expect(spokenText('| Team | Open |\n| --- | ---: |\n| Support | 4 |')).toBe(
      'Team Open Support 4',
    )
    expect(spokenText('Run `npm test`:\n\n```bash\nnpm test\n```')).toBe('Run npm test: npm test')
    expect(spokenText('Here:\n\n```chart\n{"type":"pie"}\n```\nDone.')).toBe('Here: Chart. Done.')
    expect(spokenText('A *very* snake_case_name 2*3*4')).toBe('A very snake_case_name 2*3*4')
  })
})
