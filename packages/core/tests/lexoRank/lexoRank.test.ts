import assert from 'node:assert/strict'
import { describe, test } from 'vitest'

import { compareInitialByRank, compareRanks, distributeRanks, rankBetween } from '@/lexoRank/lexoRank.ts'

describe('lexoRank', () => {
  test('rankBetween returns a rank strictly between the bounds', () => {
    const rank = rankBetween('a', 'c')

    assert.equal(compareRanks('a', rank), -1)
    assert.equal(compareRanks(rank, 'c'), -1)
  })

  test('rankBetween supports open bounds', () => {
    assert.ok(rankBetween('m', undefined) > 'm')
    assert.ok(rankBetween(undefined, 'm') < 'm')
  })

  test('rankBetween throws when the bounds leave no room', () => {
    assert.throws(() => rankBetween('a', 'a'))
  })

  test('distributeRanks returns the requested number of increasing ranks', () => {
    const ranks = distributeRanks(4)

    assert.equal(ranks.length, 4)
    for (let i = 1; i < ranks.length; i++) {
      assert.ok(ranks[i - 1]! < ranks[i]!)
    }
  })

  test('compareInitialByRank sorts tasks without a rank after ranked tasks', () => {
    const ranked = { name: 'A', lexoRank: 'a' }
    const unranked = { name: 'B' }

    assert.equal(compareInitialByRank(ranked, unranked), -1)
    assert.equal(compareInitialByRank(unranked, ranked), 1)
  })
})
