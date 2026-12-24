import type { SectionLabelProps } from './types'

const SIZE = {
  md: 'text-label font-bold tracking-[0.14em]',
  sm: 'text-label-sm font-extrabold tracking-[0.08em]',
  xs: 'text-2xs font-semibold tracking-[0.12em]',
}

const TONE = {
  soft: 'text-ink-soft',
  warning: 'text-warning',
  caution: 'text-warning',
  inherit: '',
}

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
