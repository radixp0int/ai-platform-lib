import type { RefObject } from 'react'
import type { IconButtonProps } from '../icon-button'

/** What a download hook is told about the picture. */
export type DownloadDetails = {
  /** The name the button was given, as written. */
  name: string
  /** The file's name: `name` made safe for a file system, with `.png`. */
  fileName: string
  /** The element that was drawn. */
  target: HTMLElement
}

/**
 * What a host controls about a download, on the button and on every surface
 * that offers one. Surfaces take the same props, with `scale`, `background`
 * and `exclude` written `downloadScale`, `downloadBackground` and
 * `downloadExclude`.
 */
export type DownloadHooks = {
  /**
   * Called with the PNG once it is made, before anything is saved: to upload
   * it, copy it, show a preview, or count it. Left alone, the browser saves
   * the file as usual. Return `false` to stop that, and take it from here;
   * the button goes quietly back to rest, and any feedback is the host's. It
   * may return a promise: the button waits for it, and if it rejects the
   * download counts as failed.
   */
  onDownload?: (file: Blob, details: DownloadDetails) => void | boolean | Promise<void | boolean>
  /** Called when the picture could not be made, or `onDownload` threw or rejected. */
  onDownloadError?: (error: unknown) => void
}

export type DownloadButtonProps = Omit<IconButtonProps, 'children' | 'onClick'> &
  DownloadHooks & {
    /**
     * What to save: the element itself (a ref), or a way to find it from the
     * button, such as `(button) => button.closest('section')`.
     */
    target: RefObject<HTMLElement | null> | ((button: HTMLElement) => HTMLElement | null)
    /** The file's name. It is made safe for a file system and given `.png`. */
    name: string
    /** Accessible name at rest. Defaults to "Download as PNG". */
    label?: string
    /** Announced, and used as the name while confirming. Defaults to "Downloaded". */
    doneLabel?: string
    /** Announced if the picture could not be made. Defaults to "Couldn’t save the image". */
    failedLabel?: string
    /**
     * Painted behind the picture, as any CSS colour, or worked out from the
     * element when the button is pressed. Default: the first solid background
     * at or above the target, else none, so the PNG is transparent. Pass
     * `'transparent'` to keep it transparent over a solid background.
     */
    background?: string | ((target: HTMLElement) => string | undefined)
    /** Device pixels to a CSS pixel; 2 is sharp on a retina screen. Default 2. Kept under what a browser can draw. */
    scale?: number
    /**
     * Elements to leave out of the picture, as well as the ones always left
     * out: a tooltip, text read aloud, and anything marked `data-export-skip`.
     */
    exclude?: (el: Element) => boolean
  }

/** The same controls on a surface that holds a download button, named for what they set. */
export type DownloadControls = DownloadHooks & {
  /** Device pixels to a CSS pixel in the picture. Default 2. */
  downloadScale?: DownloadButtonProps['scale']
  /** Painted behind the picture: a CSS colour, or a function that picks one. Default: the surface's own. */
  downloadBackground?: DownloadButtonProps['background']
  /** Elements to leave out of the picture, besides tooltips and what is marked `data-export-skip`. */
  downloadExclude?: DownloadButtonProps['exclude']
}
