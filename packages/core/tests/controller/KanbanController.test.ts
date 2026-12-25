import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'vitest'

import type { IKanbanEventMap } from '@/types/index.ts'

import { KanbanController } from '@/controller/index.ts'

describe('KanbanController', () => {
  let kanban: KanbanController

  beforeEach(() => {
    kanban = new KanbanController({
      columns: [
        { id: 'todo', title: 'To Do', color: '#8b5cf6' },
        { id: 'done', title: 'Done', color: '#10b981' },
      ],
    })
  })

  test('should add tasks to the default column', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' })

    assert.equal(kanban.taskCount, 1)
    assert.deepEqual(
      kanban.getColumnTasks('todo').map((task) => task.id),
      ['t1']
    )
  })

  test('should add tasks to an explicit column', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' }, 'done')

    assert.equal(kanban.getColumnId('t1'), 'done')
    assert.deepEqual(
      kanban.getColumnTasks('done').map((task) => task.id),
      ['t1']
    )
  })

  test('should move a task between columns', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' })

    assert.equal(kanban.moveTask('t1', 'done'), true)
    assert.equal(kanban.getColumnId('t1'), 'done')
    assert.deepEqual(kanban.getColumnTasks('todo'), [])
    assert.deepEqual(
      kanban.getColumnTasks('done').map((task) => task.id),
      ['t1']
    )
  })

  test('should insert a moved task before the given task', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' })
    kanban.addTask({ id: 't2', name: 'Task 2' }, 'done')
    kanban.addTask({ id: 't3', name: 'Task 3' }, 'done')

    assert.equal(kanban.moveTask('t1', 'done', 't3'), true)
    assert.deepEqual(
      kanban.getColumnTasks('done').map((task) => task.id),
      ['t2', 't1', 't3']
    )
  })

  test('should reorder tasks inside a column', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' })
    kanban.addTask({ id: 't2', name: 'Task 2' })
    kanban.addTask({ id: 't3', name: 'Task 3' })

    assert.equal(kanban.moveTask('t3', 'todo', 't1'), true)
    assert.deepEqual(
      kanban.getColumnTasks('todo').map((task) => task.id),
      ['t3', 't1', 't2']
    )
  })

  test('should keep a task in place when dropped on itself', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' })
    kanban.addTask({ id: 't2', name: 'Task 2' })

    assert.equal(kanban.moveTask('t1', 'todo', 't1'), false)
    assert.deepEqual(
      kanban.getColumnTasks('todo').map((task) => task.id),
      ['t1', 't2']
    )
  })

  test('should remove a task from its column', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' })

    assert.equal(kanban.removeTask('t1'), true)
    assert.equal(kanban.taskCount, 0)
    assert.equal(kanban.getColumnId('t1'), undefined)
    assert.deepEqual(kanban.getColumnTasks('todo'), [])
  })

  test('should emit selection changes', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' })

    let changes = 0
    kanban.on('selection:changed', () => {
      changes++
    })

    kanban.selectTask('t1')
    assert.equal(changes, 1)
    assert.deepEqual([...kanban.selectedTaskIds], ['t1'])
  })

  test('should update a column without losing its tasks or position', () => {
    kanban.addTask({ id: 't1', name: 'Task 1' }, 'todo')

    let changes = 0
    kanban.on('columns:changed', () => {
      changes++
    })

    const updated = kanban.updateColumn('todo', { title: 'Backlog' })

    assert.deepEqual(updated, { id: 'todo', title: 'Backlog', color: '#8b5cf6' })
    assert.deepEqual(
      kanban.getColumns().map((column) => column.title),
      ['Backlog', 'Done']
    )
    assert.equal(kanban.getColumnTasks('todo').length, 1)
    assert.equal(changes, 1)
  })

  test('should ignore updates of an unknown column', () => {
    assert.equal(kanban.updateColumn('missing', { title: 'Nope' }), undefined)
    assert.equal(kanban.columnCount, 2)
  })

  test('should expose board tags', () => {
    const tags = [
      { id: 'bug', color: '#ef4444' },
      { id: 'design', color: '#ec4899' },
    ]
    const tagged = new KanbanController({ tags })

    assert.deepEqual(tagged.getTags(), tags)
    assert.deepEqual(tagged.getTag('design'), tags[1])
    assert.equal(tagged.getTag('missing'), undefined)
    assert.deepEqual(kanban.getTags(), [])
  })

  test('should store tags for every task type', () => {
    for (const type of ['task', 'summary', 'milestone'] as const) {
      const task = kanban.addTask({ name: type, type, tags: ['bug'] })
      assert.deepEqual(task.tags, ['bug'])
    }
  })

  test('should update, keep and clear task tags', () => {
    kanban.addTask({ id: 't1', name: 'Task 1', tags: ['bug'] })

    assert.deepEqual(kanban.updateTask('t1', { name: 'Renamed' })?.tags, ['bug'])
    assert.deepEqual(kanban.updateTask('t1', { tags: ['design'] })?.tags, ['design'])
    assert.deepEqual(kanban.updateTask('t1', { tags: [] })?.tags, [])
  })

  test('should report the previous position of a moved task', () => {
    kanban.addTasks([
      { id: 't1', name: 'Task 1' },
      { id: 't2', name: 'Task 2' },
      { id: 't3', name: 'Task 3' },
    ])
    const moves: IKanbanEventMap['tasks:moved'][] = []
    kanban.on('tasks:moved', (payload) => moves.push(payload))

    kanban.moveTask('t2', 'done')
    kanban.moveTask('t3', 'todo', 't1')

    assert.deepEqual(moves, [
      {
        taskId: 't2',
        columnId: 'done',
        beforeId: null,
        index: 0,
        from: { columnId: 'todo', beforeId: 't3', index: 1 },
      },
      {
        taskId: 't3',
        columnId: 'todo',
        beforeId: 't1',
        index: 0,
        from: { columnId: 'todo', beforeId: null, index: 1 },
      },
    ])
  })

  test('should report enough about removed tasks to restore them in reverse order', () => {
    kanban.addTasks([
      { id: 't1', name: 'Task 1' },
      { id: 't2', name: 'Task 2' },
      { id: 't3', name: 'Task 3' },
    ])
    const tasks = [kanban.getTask('t1'), kanban.getTask('t2')]
    const events: IKanbanEventMap['tasks:removed'][] = []
    kanban.on('tasks:removed', (payload) => events.push(payload))

    assert.deepEqual(kanban.removeTasks(['t1', 'missing', 't2']), ['t1', 't2'])
    assert.deepEqual(events, [
      {
        taskIds: ['t1', 't2'],
        removed: [
          { task: tasks[0], from: { columnId: 'todo', beforeId: 't2', index: 0 } },
          { task: tasks[1], from: { columnId: 'todo', beforeId: 't3', index: 0 } },
        ],
      },
    ])
  })

  test('should not generate an id that is already taken', () => {
    kanban.addTask({ id: 'task_1', name: 'Task 1' })
    const task = kanban.addTask({ name: 'Task 2' })

    assert.notEqual(task.id, 'task_1')
    assert.equal(kanban.taskCount, 2)
  })
})
