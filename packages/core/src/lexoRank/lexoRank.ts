/**
 * LexoRank keeps a string rank per task so that tasks can be ordered without
 * renumbering their neighbours. Ranks are compared lexicographically (binary,
 * locale-free) and stay in sync with a KanbanController through `bind`.
 *
 * A column's tasks are ordered by their ranks; `columnTasks` and `taskColumns`
 * mirror the controller's column membership.
 */
import { ITaskInitial } from "@/types";

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'

function alphabetIndex(char: string): number {
  const index = ALPHABET.indexOf(char)
  if (index < 0) {
    throw new Error(`Invalid LexoRank character: "${char}"`)
  }
  return index
}

export function compareRanks(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

/**
 * Returns a rank strictly between `before` and `after`. Either bound may be
 * `undefined` to represent the start/end of a column. Throws when the bounds
 * are too close together to place a rank between them.
 */
export function rankBetween(before: string | undefined, after: string | undefined): string {
  if (before !== undefined && after !== undefined && compareRanks(before, after) >= 0) {
    throw new Error(`Cannot rank between "${before}" and "${after}"`)
  }

  let rank = ''
  let index = 0

  for (;;) {
    const beforeIndex = before !== undefined && index < before.length ? alphabetIndex(before[index]!) : 0
    const afterIndex = after !== undefined && index < after.length ? alphabetIndex(after[index]!) : ALPHABET.length - 1

    if (beforeIndex === afterIndex) {
      rank += ALPHABET[beforeIndex]
      index++
      continue
    }

    if (afterIndex - beforeIndex === 1) {
      rank += ALPHABET[beforeIndex]
      index++
      continue
    }

    rank += ALPHABET[Math.floor((beforeIndex + afterIndex) / 2)]
    break
  }

  const valid =
    (before === undefined || compareRanks(before, rank) < 0) &&
    (after === undefined || compareRanks(rank, after) < 0)
  if (!valid) {
    throw new Error(`Cannot rank between "${before}" and "${after}"`)
  }

  return rank
}

/**
 * Produces `count` evenly spaced, strictly increasing ranks. Used to rebalance
 * a column when the ranks of its neighbours leave no room for an insertion.
 */
export function distributeRanks(count: number): string[] {
  const ranks: string[] = []

  const place = (count: number, before: string | undefined, after: string | undefined): void => {
    if (count === 0) return

    const middle = Math.floor(count / 2)
    const rank = rankBetween(before, after)

    place(middle, before, rank)
    ranks.push(rank)
    place(count - middle - 1, rank, after)
  }

  place(count, undefined, undefined)
  return ranks
}

export function compareInitialByRank(a: ITaskInitial, b: ITaskInitial): number {
  if (a.lexoRank !== undefined && b.lexoRank !== undefined) {
    return compareRanks(a.lexoRank, b.lexoRank)
  }
  // Tasks without a rank sort after ranked tasks.
  if (a.lexoRank !== undefined) return -1
  if (b.lexoRank !== undefined) return 1
  return 0
}