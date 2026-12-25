import type { KanbanController } from '@/controller/index.ts'
import type { IHistory, IHistoryAction, IWritableHistory } from '@/history/history.ts'
import type { IKanbanEventMap, ITaskInput, ITaskPosition, Task, TaskId } from '@/types/index.ts'

import { createHistory } from '@/history/history.ts'

export interface IBoundHistory extends IHistory {
  dispose(): void
}

export function bindHistory(controller: KanbanController): IBoundHistory {
  return bindToHistory(controller, createHistory())
}

export function bindToHistory(controller: KanbanController, history: IWritableHistory): IBoundHistory {
  const unsubscribes = [
    controller.on('tasks:added', ({ tasks }) => {
      if (tasks.length > 0) history.push(addAction(controller, tasks))
    }),
    controller.on('tasks:removed', (payload) => history.push(removeAction(controller, payload))),
    controller.on('tasks:moved', (payload) => {
      const { columnId, index, from } = payload
      const isSamePlace = columnId === from.columnId && index === from.index
      if (!isSamePlace) history.push(moveAction(controller, payload))
    }),
    controller.on('tasks:hydrated', () => history.clear()),
  ]

  return {
    back: history.back,
    forward: history.forward,
    dispose: () => unsubscribes.forEach((unsubscribe) => unsubscribe()),
  }
}

function addAction(controller: KanbanController, added: readonly Task[]): IHistoryAction {
  const taskIds = added.map((task) => task.id)
  let tasks = added

  return {
    kind: 'add',
    undo: () => {
      // Edits are not recorded, so redo has to bring back the latest version of each task.
      tasks = tasks.map((task) => controller.getTask(task.id) ?? task)
      controller.removeTasks(taskIds)
    },
    redo: () => tasks.forEach((task) => controller.addTask(toInput(task), task.categoryId)),
  }
}

function removeAction(
  controller: KanbanController,
  { taskIds, removed: initiallyRemoved }: IKanbanEventMap['tasks:removed']
): IHistoryAction {
  let removed = initiallyRemoved

  return {
    kind: 'remove',
    undo: () => {
      for (const { task, from } of removed.toReversed()) {
        controller.addTask(toInput(task), from.columnId ?? undefined)
        if (from.beforeId !== null) moveTo(controller, task.id, from)
      }
    },
    redo: () => {
      removed = removed.map(({ task, from }) => ({ task: controller.getTask(task.id) ?? task, from }))
      controller.removeTasks(taskIds)
    },
  }
}

function moveAction(
  controller: KanbanController,
  { taskId, from, ...to }: IKanbanEventMap['tasks:moved']
): IHistoryAction {
  return {
    kind: 'move',
    undo: () => moveTo(controller, taskId, from),
    redo: () => moveTo(controller, taskId, to),
  }
}

function moveTo(controller: KanbanController, taskId: TaskId, { columnId, beforeId }: ITaskPosition): void {
  if (columnId !== null) controller.moveTask(taskId, columnId, beforeId)
}

function toInput(task: Task): ITaskInput {
  return task.type === 'milestone' ? { ...task, startDate: task.date } : task
}
