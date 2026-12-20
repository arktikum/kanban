import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { TaskId } from '@/types/index.ts'

import { LexoRankController } from '@/lexoRank/LexoRankController.ts'

function columnIds(lexoRank: LexoRankController, columnId: string): TaskId[] {
  return [...lexoRank.getColumnTaskIds(columnId)]
}

describe('LexoRankController', () => {
  let lexoRank: LexoRankController

  beforeEach(() => {
    lexoRank = new LexoRankController()
  })

  test('hydrate groups tasks into columns and orders them by lexoRank', () => {
    lexoRank.hydrate(
      [
        { id: 'a', name: 'A', categoryId: 'todo', lexoRank: 'c' },
        { id: 'b', name: 'B', categoryId: 'todo', lexoRank: 'a' },
        { id: 'c', name: 'C', lexoRank: 'b' },
        { id: 'd', name: 'D', categoryId: 'done', lexoRank: 'a' },
      ],
      'todo'
    )

    assert.deepEqual(columnIds(lexoRank, 'todo'), ['b', 'c', 'a'])
    assert.deepEqual(columnIds(lexoRank, 'done'), ['d'])
  })

  test('hydrate preserves valid ranks and emits a single ranks:changed', () => {
    let changes = 0
    lexoRank.on('ranks:changed', () => {
      changes++
    })

    lexoRank.hydrate([
      { id: 'a', name: 'A', categoryId: 'todo', lexoRank: 'a' },
      { id: 'b', name: 'B', categoryId: 'todo', lexoRank: 'm' },
    ])

    assert.equal(lexoRank.getRank('a'), 'a')
    assert.equal(lexoRank.getRank('b'), 'm')
    assert.deepEqual(columnIds(lexoRank, 'todo'), ['a', 'b'])
    assert.equal(changes, 1)
  })

  test('hydrate assigns ranks to unranked tasks after ranked ones', () => {
    lexoRank.hydrate([
      { id: 'a', name: 'A', categoryId: 'todo', lexoRank: 'z' },
      { id: 'b', name: 'B', categoryId: 'todo' },
    ])

    assert.deepEqual(columnIds(lexoRank, 'todo'), ['a', 'b'])
    assert.notEqual(lexoRank.getRank('b'), undefined)
    assert.ok(lexoRank.getRank('a')! < lexoRank.getRank('b')!)
  })

  test('moveTask reassigns a task to another column', () => {
    lexoRank.addTask('a', 'todo')
    lexoRank.addTask('b', 'done')

    lexoRank.moveTask('a', 'done', 1)

    assert.deepEqual(columnIds(lexoRank, 'todo'), [])
    assert.deepEqual(columnIds(lexoRank, 'done'), ['b', 'a'])
    assert.equal(lexoRank.getColumnId('a'), 'done')
  })

  test('moveTask emits ranks:changed instead of rank:changed when rebalancing', () => {
    lexoRank.hydrate([
      { id: 'a', name: 'A', categoryId: 'todo', lexoRank: 'a' },
      { id: 'b', name: 'B', categoryId: 'todo', lexoRank: 'a0' },
    ])
    lexoRank.addTask('c', 'todo')

    let changes = 0
    let bulk = 0
    lexoRank.on('rank:changed', () => {
      changes++
    })
    lexoRank.on('ranks:changed', () => {
      bulk++
    })

    lexoRank.moveTask('c', 'todo', 1)

    assert.deepEqual(columnIds(lexoRank, 'todo'), ['a', 'c', 'b'])
    assert.equal(changes, 0)
    assert.equal(bulk, 1)
  })

  test('removeTask removes the rank, emits rank:removed, and reports whether it existed', () => {
    lexoRank.addTask('a', 'todo')

    let removed = 0
    lexoRank.on('rank:removed', () => {
      removed++
    })

    assert.equal(lexoRank.removeTask('a'), true)
    assert.equal(lexoRank.removeTask('a'), false)
    assert.equal(lexoRank.getRank('a'), undefined)
    assert.deepEqual(columnIds(lexoRank, 'todo'), [])
    assert.equal(removed, 1)
  })
})
