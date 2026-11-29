import type { LabelHTMLAttributes, ReactNode } from 'react'

export type SectionLabelProps = Omit<LabelHTMLAttributes<HTMLElement>, 'children'> & {
  children: ReactNode
  /**
   * A prop rather than a caller-supplied `text-*`: two colour utilities on one
   * element resolve by stylesheet order, not by the order they appear in the
   * string, so a caller passing `text-caution` would win or lose at random.
   * `inherit` sets no colour: for a dark surface that brings its own.
   */
  tone?: 'soft' | 'caution' | 'inherit'
  /** `md` heads a block in a side panel, `sm` a group in a menu or list, `xs` a filter. */
  size?: 'md' | 'sm' | 'xs'
  /** The element to draw: a heading where the label names a section of the outline. */
  as?: 'span' | 'p' | 'h2' | 'h3' | 'h4' | 'label'
}
