/**
 * Myers' O(ND) diff over any two sequences of strings — lines for the file,
 * word-ish tokens inside a changed line. Cost grows with the size of the
 * change (D), not with the product of the lengths, so a one-line edit to a
 * five-thousand-line file is cheap.
 */

export type DiffOp =
  | { type: 'equal'; a: number; b: number }
  | { type: 'delete'; a: number }
  | { type: 'insert'; b: number }

// Cap the saved Myers frontiers; very different files otherwise require quadratic memory.
const MAX_TRACE_BYTES = 16 * 1024 * 1024

/** Divide an LCS at its midpoint while storing only two rows of scores. */
function linearDiff(a: readonly string[], b: readonly string[]): DiffOp[] {
  const ops: DiffOp[] = []
  function split(a0: number, amid: number, a1: number, b0: number, b1: number) {
    const width = b1 - b0
    const left = new Int32Array(width + 1)
    const right = new Int32Array(width + 1)
    for (let i = a0; i < amid; i++) {
      let diagonal = 0
      for (let j = 1; j <= width; j++) {
        const old = left[j]
        left[j] = a[i] === b[b0 + j - 1] ? diagonal + 1 : Math.max(left[j], left[j - 1])
        diagonal = old
      }
    }
    for (let i = a1 - 1; i >= amid; i--) {
      let diagonal = 0
      for (let j = width - 1; j >= 0; j--) {
        const old = right[j]
        right[j] = a[i] === b[b0 + j] ? diagonal + 1 : Math.max(right[j], right[j + 1])
        diagonal = old
      }
    }
    let at = 0
    for (let j = 1; j <= width; j++) if (left[j] + right[j] > left[at] + right[at]) at = j
    return b0 + at
  }
  function walk(a0: number, a1: number, b0: number, b1: number): void {
    if (a0 === a1) {
      for (let j = b0; j < b1; j++) ops.push({ type: 'insert', b: j })
      return
    }
    if (b0 === b1) {
      for (let i = a0; i < a1; i++) ops.push({ type: 'delete', a: i })
      return
    }
    if (a1 - a0 === 1) {
      let match = b0
      while (match < b1 && b[match] !== a[a0]) match++
      if (match === b1) ops.push({ type: 'delete', a: a0 })
      for (let j = b0; j < b1; j++)
        ops.push(j === match ? { type: 'equal', a: a0, b: j } : { type: 'insert', b: j })
      return
    }
    const amid = a0 + Math.floor((a1 - a0) / 2)
    const bmid = split(a0, amid, a1, b0, b1)
    walk(a0, amid, b0, bmid)
    walk(amid, a1, bmid, b1)
  }
  walk(0, a.length, 0, b.length)
  return ops
}

export function myersDiff(a: readonly string[], b: readonly string[]): DiffOp[] {
  const n = a.length
  const m = b.length
  if (!n) return b.map((_, b) => ({ type: 'insert', b }))
  if (!m) return a.map((_, a) => ({ type: 'delete', a }))
  if (n === 1) {
    const match = b.indexOf(a[0])
    if (match < 0)
      return [{ type: 'delete', a: 0 }, ...b.map((_, b) => ({ type: 'insert' as const, b }))]
    return b.map((_, b) => (b === match ? { type: 'equal', a: 0, b } : { type: 'insert', b }))
  }
  if (m === 1) {
    const match = a.indexOf(b[0])
    if (match < 0)
      return [...a.map((_, a) => ({ type: 'delete' as const, a })), { type: 'insert', b: 0 }]
    return a.map((_, a) => (a === match ? { type: 'equal', a, b: 0 } : { type: 'delete', a }))
  }
  const max = n + m
  const offset = max + 1
  const v = new Int32Array(2 * max + 3)
  const trace: Int32Array[] = []

  // Forward pass: for each edit distance d, the furthest-reaching x on each
  // diagonal k. `trace` keeps every round so the path can be walked back. A
  // round reads diagonals -d..d only, so it keeps that band (and one either
  // side) rather than all of `v`: memory grows with the change, not the files.
  let found = false
  let traceBytes = 0
  for (let d = 0; d <= max && !found; d++) {
    traceBytes += (2 * d + 3) * Int32Array.BYTES_PER_ELEMENT
    if (traceBytes > MAX_TRACE_BYTES) return linearDiff(a, b)
    trace.push(v.slice(offset - d - 1, offset + d + 2))
    for (let k = -d; k <= d; k += 2) {
      let x =
        k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])
          ? v[offset + k + 1]
          : v[offset + k - 1] + 1
      let y = x - k
      while (x < n && y < m && a[x] === b[y]) {
        x++
        y++
      }
      v[offset + k] = x
      if (x >= n && y >= m) {
        found = true
        break
      }
    }
  }

  // Backward pass: from (n, m), step to the diagonal each round came from.
  const ops: DiffOp[] = []
  let x = n
  let y = m
  for (let d = trace.length - 1; d >= 0; d--) {
    const t = trace[d]
    const at = d + 1 // where diagonal 0 sits in this round's band
    const k = x - y
    const prevK = k === -d || (k !== d && t[at + k - 1] < t[at + k + 1]) ? k + 1 : k - 1
    const prevX = t[at + prevK]
    const prevY = prevX - prevK
    while (x > prevX && y > prevY) {
      ops.push({ type: 'equal', a: --x, b: --y })
    }
    if (d > 0) {
      if (x === prevX) ops.push({ type: 'insert', b: --y })
      else ops.push({ type: 'delete', a: --x })
    }
    x = prevX
    y = prevY
  }
  return ops.reverse()
}

/** A run of unchanged lines, or one change: the lines it removed and the lines it added. */
export type DiffBlock =
  | { type: 'equal'; pairs: { a: number; b: number }[] }
  | { type: 'change'; deleted: number[]; inserted: number[] }

export function diffBlocks(a: readonly string[], b: readonly string[]): DiffBlock[] {
  const blocks: DiffBlock[] = []
  for (const op of myersDiff(a, b)) {
    const last = blocks[blocks.length - 1]
    if (op.type === 'equal') {
      if (last?.type === 'equal') last.pairs.push({ a: op.a, b: op.b })
      else blocks.push({ type: 'equal', pairs: [{ a: op.a, b: op.b }] })
    } else {
      const block: DiffBlock =
        last?.type === 'change' ? last : { type: 'change', deleted: [], inserted: [] }
      if (block !== last) blocks.push(block)
      if (op.type === 'delete') block.deleted.push(op.a)
      else block.inserted.push(op.b)
    }
  }
  return blocks
}

/** [start, end) character offsets. */
export type Range = [number, number]

const WORDS = /\s+|\w+|[^\s\w]/g

/** Past this many tokens, the two lines together, a word diff would stall the page. */
const MAX_WORD_TOKENS = 3000

/** The word diff, or for very long lines only what their shared ends leave. */
function wordDiff(a: readonly string[], b: readonly string[]): DiffOp[] {
  if (a.length + b.length <= MAX_WORD_TOKENS) return myersDiff(a, b)
  const shortest = Math.min(a.length, b.length)
  let head = 0
  while (head < shortest && a[head] === b[head]) head++
  let tail = 0
  while (tail < shortest - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++
  const midA = a.slice(head, a.length - tail)
  const midB = b.slice(head, b.length - tail)
  // Still too long between the ends: all of it counts as changed. Only the
  // edits are returned, which is all `changedRanges` reads.
  const middle: DiffOp[] =
    midA.length + midB.length <= MAX_WORD_TOKENS
      ? myersDiff(midA, midB)
      : [
          ...midA.map((_, a) => ({ type: 'delete' as const, a })),
          ...midB.map((_, b) => ({ type: 'insert' as const, b })),
        ]
  return middle.map((op) =>
    op.type === 'delete'
      ? { type: 'delete', a: op.a + head }
      : op.type === 'insert'
        ? { type: 'insert', b: op.b + head }
        : { type: 'equal', a: op.a + head, b: op.b + head },
  )
}

/**
 * The character ranges that differ inside a changed line pair — what gets the
 * stronger wash. Split into words, whitespace runs and single symbols, so
 * `maxLength: 2000` → `4000` marks the number and not the key.
 */
export function changedRanges(before: string, after: string): [Range[], Range[]] {
  const A = before.match(WORDS) ?? []
  const B = after.match(WORDS) ?? []
  const left: Range[] = []
  const right: Range[] = []
  const push = (into: Range[], start: number, end: number) => {
    const last = into[into.length - 1]
    if (last && last[1] === start) last[1] = end
    else into.push([start, end])
  }
  const starts = (tokens: string[]) => {
    const out: number[] = []
    let pos = 0
    for (const t of tokens) {
      out.push(pos)
      pos += t.length
    }
    return out
  }
  const startsA = starts(A)
  const startsB = starts(B)

  for (const op of wordDiff(A, B)) {
    if (op.type === 'delete') push(left, startsA[op.a], startsA[op.a] + A[op.a].length)
    else if (op.type === 'insert') push(right, startsB[op.b], startsB[op.b] + B[op.b].length)
  }
  return [left, right]
}

/** Share of the two lines' characters that the word diff leaves unchanged, 0–1. */
function similarity(before: string, after: string): number {
  const total = before.length + after.length
  if (!total) return 1
  const [left, right] = changedRanges(before, after)
  const changed = [...left, ...right].reduce((sum, [s, e]) => sum + e - s, 0)
  return (total - changed) / total
}

/** One row of a change: indices into its removed and added lines, either side possibly absent. */
export type AlignedRow = { deleted: number | null; inserted: number | null; similar: boolean }

/**
 * Lines up a change's removed lines against its added ones. Pairing the i-th
 * with the i-th is wrong as soon as a change also inserts a line — `topK: 5`
 * ends up word-diffed against `- faqs` — so each removed line is matched to
 * the next added line that is recognisably an edit of it, and only those
 * pairs get a word diff. Everything in between sits side by side unpaired.
 * The look-ahead is bounded so one huge change block stays linear.
 */
export function alignChange(
  deleted: readonly string[],
  inserted: readonly string[],
  threshold = 0.4,
  lookAhead = 8,
): AlignedRow[] {
  const rows: AlignedRow[] = []
  const flush = (dels: number[], from: number, to: number) => {
    const n = Math.max(dels.length, to - from)
    for (let k = 0; k < n; k++) {
      rows.push({
        deleted: k < dels.length ? dels[k] : null,
        inserted: from + k < to ? from + k : null,
        similar: false,
      })
    }
  }

  let j = 0
  let pending: number[] = []
  deleted.forEach((line, i) => {
    let match = -1
    for (let c = j; c < Math.min(inserted.length, j + lookAhead); c++) {
      if (similarity(line, inserted[c]) >= threshold) {
        match = c
        break
      }
    }
    if (match < 0) {
      pending.push(i)
      return
    }
    flush(pending, j, match)
    pending = []
    rows.push({ deleted: i, inserted: match, similar: true })
    j = match + 1
  })
  flush(pending, j, inserted.length)
  return rows
}
