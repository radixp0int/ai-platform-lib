/**
 * The ring a busy `Button` shows. It takes the button's own text colour, so one
 * ring reads on a brand fill and on a plain one, and it holds still for a person
 * who asks for less motion.
 */
export function Spinner() {
  return (
    <span
      aria-hidden
      // 16px, the same box as the icons a button carries, so the label does not shift.
      className="size-4 animate-spin rounded-full border-2 border-current/25 border-t-current motion-reduce:animate-none"
    />
  )
}
