import { readFileSync } from 'node:fs'
import type { Download, Page } from '@playwright/test'

/** What a saved picture holds, read in the browser: its size, how see-through its corner is, how many colours it has. */
export type PngLook = {
  width: number
  height: number
  /** Alpha at the top-left corner: 255 is solid. */
  corner: number
  /** Distinct colours in a sample of the picture; a blank one has one or two. */
  colours: number
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]

/** Reads a downloaded PNG: checks its signature, then draws it in `page` to look at it. */
export async function lookAtPng(page: Page, download: Download): Promise<PngLook> {
  const bytes = readFileSync((await download.path())!)
  if (![...bytes.subarray(0, 8)].every((b, i) => b === SIGNATURE[i]))
    throw new Error(`${download.suggestedFilename()} is not a PNG.`)
  const look = await page.evaluate(async (b64) => {
    const bitmap = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${b64}`)).blob(),
    )
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    const colours = new Set<string>()
    for (let y = 0; y < canvas.height; y += 6)
      for (let x = 0; x < canvas.width; x += 6)
        colours.add(ctx.getImageData(x, y, 1, 1).data.join())
    return {
      width: bitmap.width,
      height: bitmap.height,
      corner: ctx.getImageData(2, 2, 1, 1).data[3],
      colours: colours.size,
    }
  }, bytes.toString('base64'))
  return look
}
