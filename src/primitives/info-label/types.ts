export type InfoLabelProps = {
  className?: string
  /** The words, such as a figure's name. */
  label: string
  /** What they mean, shown on hover, focus or tap of the "i". */
  info: string
}

export type InfoTipProps = {
  className?: string
  /** What the "i" is about, in lower case: it is read as "About {name}: {info}". */
  name: string
  /** What it means. */
  info: string
}
