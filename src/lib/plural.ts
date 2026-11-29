/** "1 step", "3 steps". Pass `many` when adding an s isn't how the word goes. */
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`
