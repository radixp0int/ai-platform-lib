import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react'

/** Named sizes cover common UI use; a pixel number preserves bespoke layouts. */
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | number
export type AvatarTone = 'neutral' | 'soft' | 'brand' | 'accent'

type AvatarBaseProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'onClick'> & {
  /** Outline of the avatar. Defaults to `circle`. */
  shape?: 'circle' | 'square'
  /** A named step, or a width and height in pixels. Defaults to `md`. */
  size?: AvatarSize
  /** Fill behind the initials or the icon. Defaults to `neutral`. */
  tone?: AvatarTone
  /** Renders a semantic button when present. Omit it for a display-only avatar. */
  onClick?: MouseEventHandler<HTMLButtonElement>
}

export type AvatarProps = AvatarBaseProps &
  (
    | {
        /** Initials or other short text. Needs `text`. */
        variant: 'text'
        /** One to three initials or another short text fallback. */
        text: string
      }
    | {
        /** A picture. Needs `src` and `alt`. */
        variant: 'image'
        /** Address of the picture. */
        src: string
        /** Describe the person; use an empty string when adjacent text already does. */
        alt: string
      }
    | {
        /** A glyph. Needs `icon` and `label`. */
        variant: 'icon'
        /** The glyph to draw. */
        icon: ReactNode
        /** Names the otherwise non-text avatar for assistive technology. */
        label: string
      }
  )
