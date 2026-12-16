/** Saves a blob as a file in the browser: `saveBlob('errors.png', blob)`. */
export function saveBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Not at once: some browsers start the download after the click has returned.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * A file name from a title: lower case, words joined by hyphens, no extension.
 * `Errors by day (Nov 9–24)` → `errors-by-day-nov-9-24`; `Why answers weren’t helpful`
 * → `why-answers-werent-helpful`.
 */
export function fileName(title: string, fallback = 'download'): string {
  const slug = title
    .toLowerCase()
    // An apostrophe is part of a word, not a break in it: weren’t → arent, not weren-t.
    .replace(/['’‘]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
  return slug || fallback
}
