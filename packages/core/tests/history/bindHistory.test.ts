import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { IBoundHistory } from '@/history/index.ts'
import type { CategoryId } from '@/types/index.ts'

import { KanbanController } from '@/controller/index.ts'
import { bindHistory } from '@/history/index.ts'

describe('bindHistory', () => {
  let kanban: KanbanController
  let history: IBoundHistory

  const ids = (columnId: CategoryId) => kanban.getColumnTasks(columnId).map((task) => task.id)

  beforeEach(() => {
    kanban = new KanbanController({
      columns: [
        { id: 'todo', title: 'To Do', color: '#8b5cf6' },
        { id: 'done', title: 'Done', color: '#10b981' },
      ],
    })
    kanban.hydrate(['t1', 't2', 't3', 't4'].map((id) => ({ id, name: id, categoryId: 'todo' })))
    history = bindHistory(kanban)
  })

  test('should report when there is nothing to undo or redo', () => {
    assert.equal(history.back(), false)
    assert.equal(history.forward(), false)
  })

  test('should undo and redo adding tasks', () => {
    kanban.addTasks([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 'done')

    assert.equal(history.back(), true)
    assert.deepEqual(ids('done'), [])
    assert.equal(history.forward(), true)
    assert.deepEqual(ids('done'), ['a', 'b'])
  })

  test('should keep later edits when redoing an added task', () => {
    kanban.addTask({ id: 'a', name: 'A' })
    kanban.updateTask('a', { name: 'Renamed' })

    history.back()
    history.forward()

    assert.equal(kanban.getTask('a')?.name, 'Renamed')
  })

  test('should undo and redo a move to another column', () => {
    kanban.moveTask('t2', 'done')

    history.back()
    assert.deepEqual(ids('todo'), ['t1', 't2', 't3', 't4'])
    assert.deepEqual(ids('done'), [])
    history.forward()
    assert.deepEqual(ids('todo'), ['t1', 't3', 't4'])
    assert.deepEqual(ids('done'), ['t2'])
  })

  test('should undo and redo reordering inside a column', () => {
    kanban.moveTask('t4', 'todo', 't2')

    history.back()
    assert.deepEqual(ids('todo'), ['t1', 't2', 't3', 't4'])
    history.forward()
    assert.deepEqual(ids('todo'), ['t1', 't4', 't2', 't3'])
  })

  test('should restore removed tasks in their places in any removal order', () => {
    for (const removed of [['t1', 't2', 't4'], ['t3', 't2'], ['t4', 't1', 't3', 't2']]) {
      kanban.removeTasks(removed)

      history.back()
      assert.deepEqual(ids('todo'), ['t1', 't2', 't3', 't4'])
      history.forward()
      assert.equal(kanban.taskCount, 4 - removed.length)
      history.back()
      assert.deepEqual(ids('todo'), ['t1', 't2', 't3', 't4'])
    }
  })

  test('should restore all fields of a removed task', () => {
    kanban.addTask({ id: 'task', name: 'Task', startDate: '2026-01-05', duration: 3, progress: 40, tags: ['bug'] })
    kanban.addTask({ id: 'milestone', name: 'Milestone', type: 'milestone', startDate: '2026-01-05' })

    for (const id of ['task', 'milestone']) {
      const before = kanban.getTask(id)
      assert.ok(before)
      kanban.removeTask(id)
      history.back()

      const restored = kanban.getTask(id)
      assert.deepEqual(restored, before)
    }
  })

  test('should walk through several actions in order', () => {
    kanban.addTask({ id: 'a', name: 'A' })
    kanban.moveTask('a', 'done')
    kanban.removeTask('a')

    history.back()
    assert.deepEqual(ids('done'), ['a'])
    history.back()
    assert.deepEqual(ids('todo'), ['t1', 't2', 't3', 't4', 'a'])
    history.back()
    assert.equal(kanban.getTask('a'), undefined)
    assert.equal(history.back(), false)

    history.forward()
    history.forward()
    assert.deepEqual(ids('done'), ['a'])
    history.forward()
    assert.equal(kanban.getTask('a'), undefined)
    assert.equal(history.forward(), false)
  })

  test('should drop redo after a new action', () => {
    kanban.moveTask('t1', 'done')
    history.back()
    kanban.moveTask('t2', 'done')

    assert.equal(history.forward(), false)
  })

  test('should not record a drop on the same place', () => {
    kanban.moveTask('t2', 'todo', 't3')

    assert.equal(history.back(), false)
  })

  test('should forget history on hydrate and stop recording after dispose', () => {
    kanban.removeTask('t1')
    kanban.hydrate([{ id: 't1', name: 't1' }])
    assert.equal(history.back(), false)

    history.dispose()
    kanban.removeTask('t1')
    assert.equal(history.back(), false)
  })
})
