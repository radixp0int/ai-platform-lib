// Patterns for a name a spec reads from the sample data. A fork's names may hold
// characters a regex gives a meaning ("Corp.", "R+D (UK)"), so they are escaped.

/** A pattern that matches `text` as it is written. */
export const literal = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

/** A pattern that matches a name starting with `text`, as it is written. */
export const startsWith = (text: string) => new RegExp(`^${literal(text).source}`)
