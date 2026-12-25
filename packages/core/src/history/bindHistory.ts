import type { KanbanController } from '@/controller/index.ts'
import type { IHistory, IHistoryAction, IWritableHistory } from '@/history/history.ts'
import { createHistory } from '@/history/history.ts'
import type { IKanbanEventMap, ITaskInput, ITaskPosition, Task, TaskId } from '@/types/index.ts'

export interface IBoundHistory extends IHistory {
  dispose(): void
}

export function bindHistory(controller: KanbanController): IBoundHistory {
  return bindToHistory(controller, createHistory())
}

export function bindToHistory(
  controller: KanbanController,
  history: IWritableHistory<KanbanController>
): IBoundHistory {
  const unsubscribes = [
    controller.on('tasks:added', ({ tasks }) => {
      if (tasks.length > 0) history.push(addAction(tasks))
    }),
    controller.on('tasks:removed', (payload) => history.push(removeAction(payload))),
    controller.on('tasks:moved', (payload) => {
      const { columnId, index, from } = payload
      const isSamePlace = columnId === from.columnId && index === from.index
      if (!isSamePlace) history.push(moveAction(payload))
    }),
    controller.on('tasks:hydrated', () => history.clear()),
  ]

  return {
    back: () => history.back(controller),
    forward: () => history.forward(controller),
    dispose: () => unsubscribes.forEach((unsubscribe) => unsubscribe()),
  }
}

function addAction(added: readonly Task[]): IHistoryAction<KanbanController> {
  const taskIds = added.map((task) => task.id)
  let tasks = added

  return {
    kind: 'add',
    undo: (controller: KanbanController) => {
      // Edits are not recorded, so redo has to bring back the latest version of each task.
      tasks = tasks.map((task) => controller.getTask(task.id) ?? task)
      controller.removeTasks(taskIds)
    },
    redo: (controller: KanbanController) => tasks.forEach((task) => controller.addTask(toInput(task), task.categoryId)),
  }
}

function removeAction({
  taskIds,
  removed: initiallyRemoved,
}: IKanbanEventMap['tasks:removed']): IHistoryAction<KanbanController> {
  let removed = initiallyRemoved

  return {
    kind: 'remove',
    undo: (controller: KanbanController) => {
      for (const { task, from } of removed.toReversed()) {
        controller.addTask(toInput(task), from.columnId ?? undefined)
        if (from.beforeId !== null) moveTo(controller, task.id, from)
      }
    },
    redo: (controller: KanbanController) => {
      removed = removed.map(({ task, from }) => ({ task: controller.getTask(task.id) ?? task, from }))
      controller.removeTasks(taskIds)
    },
  }
}

function moveAction({ taskId, from, ...to }: IKanbanEventMap['tasks:moved']): IHistoryAction<KanbanController> {
  return {
    kind: 'move',
    undo: (controller: KanbanController) => moveTo(controller, taskId, from),
    redo: (controller: KanbanController) => moveTo(controller, taskId, to),
  }
}

function moveTo(controller: KanbanController, taskId: TaskId, { columnId, beforeId }: ITaskPosition): void {
  if (columnId !== null) controller.moveTask(taskId, columnId, beforeId)
}

function toInput(task: Task): ITaskInput {
  return task.type === 'milestone' ? { ...task, startDate: task.date } : task
}
