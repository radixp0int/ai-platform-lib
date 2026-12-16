import type { ComponentPropsWithoutRef, ReactNode } from 'react'

export type HeadingProps = ComponentPropsWithoutRef<'h1'> & {
  /** Semantic heading level, independent of visual size. */
  level?: 1 | 2 | 3 | 4 | 5 | 6
  /** Semantic page and section sizes, or a standard Tailwind text size. */
  size?: 'page' | 'section' | '2xs' | 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl'
  children: ReactNode
}

const sizes = {
  page: 'text-page-heading leading-tight font-normal tracking-tight text-ink-strong',
  section: 'text-section-heading font-normal text-ink-strong',
  '2xs': 'text-2xs leading-tight font-normal text-ink-strong',
  xs: 'text-xs leading-tight font-normal text-ink-strong',
  sm: 'text-sm leading-tight font-normal text-ink-strong',
  base: 'text-base leading-tight font-normal text-ink-strong',
  lg: 'text-lg leading-tight font-normal text-ink-strong',
  xl: 'text-xl leading-tight font-normal text-ink-strong',
  '2xl': 'text-2xl leading-tight font-normal text-ink-strong',
  '3xl': 'text-3xl leading-tight font-normal text-ink-strong',
}

/** A semantic heading with reusable page or section typography. */
export function Heading({
  level = 1,
  size = 'page',
  className = '',
  children,
  ...props
}: HeadingProps) {
  const Tag = `h${level}` as const
  return (
    <Tag className={`${sizes[size]} ${className}`.trim()} {...props}>
      {children}
    </Tag>
  )
}
