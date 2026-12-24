export type GreetingProps = {
  className?: string
  /** Who is greeted. */
  name: string
  /** The words before the name. Defaults to one for the time of day. */
  salutation?: string
  /** The second line, in the quieter colour: what the assistant asks back. */
  question?: string
}
