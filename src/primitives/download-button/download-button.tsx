import { useEffect, useRef, useState } from 'react'
import { elementToPng } from '../../lib/elementToPng'
import { fileName, saveBlob } from '../../lib/saveBlob'
import { IconButton } from '../icon-button'
import { CheckIcon, DownloadIcon } from '../icons'
import type { DownloadButtonProps } from './types'

type State = 'idle' | 'busy' | 'done' | 'failed'

/**
 * Left out of a picture: a tooltip, what is only there to be read aloud, and
 * anything marked `data-export-skip`, such as a card's own controls.
 */
const leaveOut = (el: Element) =>
  el.matches('[data-tooltip], [role="status"], [aria-live], [data-export-skip]')

/** A colour with no see-through part to it: `rgb(…)`, not `rgba(… 0)` or `color(… / 0.08)`. */
const isSolid = (colour: string) =>
  colour !== 'transparent' && !colour.includes('/') && !/^rgba\(.*,\s*[\d.]+\)$/.test(colour)

/** The first solid background at or above `el`, which the picture is painted on. */
function surface(el: HTMLElement): string | undefined {
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor
    if (isSolid(colour)) return colour
  }
}

/**
 * Saves what `target` shows as a PNG, with a confirmation the way `CopyButton`
 * gives one: the glyph changes, and the words are spoken for anyone not
 * watching it. The button is never part of its own picture.
 */
export function DownloadButton({
  target,
  name,
  label = 'Download as PNG',
  doneLabel = 'Downloaded',
  failedLabel = 'Couldn’t save the image',
  background,
  scale,
  exclude,
  onDownload,
  onDownloadError,
  size = 'sm',
  shape = 'rounded',
  disabled,
  ...rest
}: DownloadButtonProps) {
  const [state, setState] = useState<State>('idle')
  const button = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const save = async () => {
    const self = button.current
    const node = typeof target === 'function' ? self && target(self) : target.current
    if (!node || state === 'busy') return
    setState('busy')
    let next: State = 'done'
    try {
      const png = await elementToPng(node, {
        background:
          typeof background === 'function' ? background(node) : (background ?? surface(node)),
        scale,
        skip: (el) => leaveOut(el) || !!exclude?.(el),
      })
      const details = { name, fileName: `${fileName(name, 'chart')}.png`, target: node }
      // `false` is the host saying it has the file: nothing more to do, and nothing to confirm.
      if ((await onDownload?.(png, details)) === false) next = 'idle'
      else saveBlob(details.fileName, png)
    } catch (error) {
      next = 'failed'
      onDownloadError?.(error)
    }
    setState(next)
    if (timer.current) clearTimeout(timer.current)
    if (next !== 'idle') timer.current = setTimeout(() => setState('idle'), 2000)
  }

  const words = state === 'done' ? doneLabel : state === 'failed' ? failedLabel : label
  return (
    <>
      <IconButton
        {...rest}
        ref={button}
        size={size}
        shape={shape}
        aria-label={words}
        title={words}
        aria-busy={state === 'busy' || undefined}
        disabled={disabled || state === 'busy'}
        data-export-skip=""
        onClick={save}
      >
        {state === 'done' ? (
          <CheckIcon width={14} height={14} className="text-success-fg" />
        ) : (
          <DownloadIcon
            width={14}
            height={14}
            className={
              state === 'failed' ? 'text-danger-fg' : state === 'busy' ? 'animate-pulse' : ''
            }
          />
        )}
      </IconButton>
      <span role="status" aria-live="polite" className="sr-only">
        {state === 'done' ? doneLabel : state === 'failed' ? failedLabel : ''}
      </span>
    </>
  )
}
