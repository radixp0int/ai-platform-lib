import { render } from '@testing-library/react'
import type { ComponentType } from 'react'
import { describe, expect, it } from 'vitest'
import * as library from './index'
import type { IconProps } from './index'

const icons = Object.entries(library).filter(
  (entry) => typeof entry[1] === 'function' && entry[0].endsWith('Icon'),
) as [string, ComponentType<IconProps>][]

describe('icons', () => {
  it('has a good many of them', () => {
    expect(icons.length).toBeGreaterThan(40)
  })

  it.each(icons)('%s is an 18px svg a screen reader skips', (_name, Icon) => {
    const { container } = render(<Icon />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('width', '18')
    expect(svg).toHaveAttribute('height', '18')
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg.children.length).toBeGreaterThan(0)
  })

  it.each(icons)('%s takes a size, a class and a stroke', (_name, Icon) => {
    const { container } = render(<Icon width={32} height={32} className="mine" strokeWidth={3} />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('width', '32')
    expect(svg).toHaveClass('mine')
    expect(svg).toHaveAttribute('stroke-width', '3')
  })
})
