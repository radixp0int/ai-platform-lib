// The two widths the Finals 2.0 boards draw besides the desktop one, as
// Storybook viewports and as the globals that pick them.

const frames = (tablet: number, portrait: number) => ({
  tablet1024: {
    name: 'Tablet, 1024',
    styles: { width: '1024px', height: `${tablet}px` },
    type: 'tablet' as const,
  },
  portrait834: {
    name: 'Tablet portrait, 834',
    styles: { width: '834px', height: `${portrait}px` },
    type: 'tablet' as const,
  },
})

/** For `parameters.viewport` on a page that runs on past the screen. */
export const PAGE_VIEWPORTS = { options: frames(1366, 1194) }

/** For `parameters.viewport` on a page that fills the screen and scrolls inside. */
export const SCREEN_VIEWPORTS = { options: frames(768, 1112) }

/** A Tablet story's `globals`: 1024 wide. */
export const TABLET = { viewport: { value: 'tablet1024', isRotated: false } }

/** A Portrait story's `globals`: 834 wide, and dark as the boards draw it. */
export const PORTRAIT = { mode: 'dark', viewport: { value: 'portrait834', isRotated: false } }
