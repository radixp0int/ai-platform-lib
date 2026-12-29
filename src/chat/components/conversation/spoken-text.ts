/**
 * An answer's markdown as it should be heard: the words, without the marks that
 * only mean something to the eye. A chart is named, not read out as its data.
 */
export function spokenText(markdown: string): string {
  return (
    markdown
      .replace(/```chart[\s\S]*?(```|$)/g, ' Chart. ')
      .replace(/```[\w-]*\n?/g, ' ')
      // Images and links: the words, not the address.
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+(\[[ xX]\]\s+)?)/gm, '')
      // A table's ruled line, then its bars.
      .replace(/^\s*\|?[\s:|-]*-{3,}[\s:|-]*$/gm, '')
      .replace(/\s*\|\s*/g, ' ')
      .replace(/(\*\*|__|~~|`)/g, '')
      .replace(/(^|\W)[*_](?=\S)([^*_\n]+)[*_](?=\W|$)/g, '$1$2')
      .replace(/\s+/g, ' ')
      .trim()
  )
}
