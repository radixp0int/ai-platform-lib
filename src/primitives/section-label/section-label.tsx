import type { SectionLabelProps } from './types'

const SIZE = {
  md: 'text-[11px] font-bold tracking-[0.14em]',
  sm: 'text-[10.5px] font-extrabold tracking-[0.08em]',
  xs: 'text-[10px] font-semibold tracking-[0.12em]',
}

const TONE = { soft: 'text-ink-soft', caution: 'text-caution', inherit: '' }

/**
 * The small caps heading that names a block inside a panel, a menu or a list.
 *
 * One copy, because written out by hand it is exactly the kind of thing that
 * drifts: one of them ends up semibold, or at 10px, and nobody notices until
 * two panels sit side by side.
 */
export function SectionLabel({
  children,
  className = '',
  tone = 'soft',
  size = 'md',
  as: Element = 'span',
  ...rest
}: SectionLabelProps) {
  return (
    <Element {...rest} className={`${SIZE[size]} uppercase ${TONE[tone]} ${className}`}>
      {children}
    </Element>
  )
}
