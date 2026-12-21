import type { Meta, StoryObj } from '@storybook/react-vite'
import type { CSSProperties } from 'react'
import { useGlassLight } from '../../hooks/useGlassLight'
import { Button } from '../button'
import { GlassDots, glassBand, glassBlue } from '.'

const meta = {
  title: 'Primitives/GlassDots',
  component: GlassDots,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The dots of the glass treatment, drawn on a navy band or a small blue rectangle. A lattice of tall lozenges, 30 by 60 px, of which only the corners show, as tiny dots in three layers that each pulse on their own beat. A mask shows them in one place only, so the surface is a plain gradient everywhere else. It fills the surface it is the first child of (which is `relative`), sits behind what else is in it, and stands still under `prefers-reduced-motion`.',
      },
    },
  },
  args: { reveal: 'corner', scale: 'band' },
} satisfies Meta<typeof GlassDots>
export default meta
type Story = StoryObj<typeof meta>

/**
 * `corner`: the light is fixed to the bottom-right corner and fades toward the
 * top left, where the band is flat. Each layer pulses over about 5, 7 and 10 s.
 */
export const Corner: Story = {
  render: (args) => (
    <div className={`relative h-56 px-8 pt-8 text-white ${glassBand}`}>
      <GlassDots {...args} />
      <h2 className="text-page-heading leading-tight font-light tracking-tight">Insights</h2>
      <p className="mt-1.5 text-ui text-brand-100">The band is only a gradient at rest.</p>
    </div>
  ),
}

/**
 * `pool`: a soft pool of light, centred on `--glass-x` and `--glass-y`. Here
 * they are set by hand; `PageBand` with `glass="pool"` moves them with the
 * pointer (`useGlassLight`). Each layer pulses over about 8, 11 and 16 s.
 */
export const Pool: Story = {
  args: { reveal: 'pool' },
  render: (args) => (
    <div
      style={{ '--glass-x': '68%', '--glass-y': '45%' } as CSSProperties}
      className={`relative h-56 px-8 pt-8 text-white ${glassBand}`}
    >
      <GlassDots {...args} />
      <h2 className="text-page-heading leading-tight font-light tracking-tight">Insights</h2>
      <p className="mt-1.5 text-ui text-brand-100">The pool sits at 68% across, 45% down.</p>
    </div>
  ),
}

/** The pool follows the pointer over the band, and drifts when it is elsewhere: `useGlassLight` writes the centre. */
function FollowingBand() {
  const { rootRef, bandRef, onPointerMove, onPointerLeave } = useGlassLight<
    HTMLDivElement,
    HTMLElement
  >()
  return (
    <div
      ref={rootRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="min-h-80 bg-canvas"
    >
      <header ref={bandRef} className={`relative h-56 px-8 pt-8 text-white ${glassBand}`}>
        <GlassDots reveal="pool" />
        <h2 className="text-page-heading leading-tight font-light tracking-tight">Insights</h2>
        <p className="mt-1.5 text-ui text-brand-100">Move the pointer over the band.</p>
      </header>
    </div>
  )
}

export const PoolFollowsPointer: Story = {
  render: () => <FollowingBand />,
}

/** In dark mode the band is the dark panel's colour, and the dots are the same. */
export const Dark: Story = {
  globals: { mode: 'dark' },
  render: Corner.render,
}

/**
 * `scale="small"`: the tile halves, to 15 by 30 px, for a small blue rectangle.
 * It sits on `glassBlue`, a gradient on brand-600. In dark mode the brand's solid
 * fills are not blue, so the rectangles leave the dots out there.
 */
export const SmallRectangles: Story = {
  args: { scale: 'small' },
  render: (args) => (
    <div className="flex flex-wrap items-center gap-6 bg-canvas p-8">
      <span
        className={`relative grid h-[62px] w-[92px] place-items-center rounded-surface text-ui-compact font-extrabold text-white ${glassBlue}`}
      >
        <GlassDots {...args} className="dark:hidden" />
        Overview
      </span>
      <span
        className={`relative inline-flex h-10 items-center rounded-control px-4 text-ui-small font-bold text-white ${glassBlue}`}
      >
        <GlassDots {...args} className="dark:hidden" />
        New chat
      </span>
      <span
        className={`relative grid size-9 place-items-center rounded-full text-white ${glassBlue}`}
      >
        <GlassDots {...args} className="dark:hidden" />
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 19V5m0 0-6 6m6-6 6 6" />
        </svg>
      </span>
      <Button variant="primary">A primary Button has them already</Button>
    </div>
  ),
}
