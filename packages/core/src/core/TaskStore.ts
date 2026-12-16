import type { ITaskInput, ITaskUpdate, Task, TaskId, TaskType } from '@/types/index.ts'

import { MS_PER_DAY } from '@/utils/date.ts'
import { invariant } from '@/utils/invariant.ts'

function toDate(value: Date | string | number | undefined, fallback: Date): Date {
  if (value === undefined) return fallback
  if (value instanceof Date) return value
  const date = new Date(value)
  invariant(!isNaN(date.getTime()), 'Invalid date value')
  return date
}

function clampProgress(progress: number): number {
  return Math.max(0, Math.min(100, progress))
}

function endDateFromDuration(startDate: Date, durationDays: number): Date {
  return new Date(startDate.getTime() + durationDays * MS_PER_DAY)
}

/**
 * TaskStore - Flat task collection management.
 */
export class TaskStore {
  private tasks = new Map<TaskId, Task>()
  private idCounter = 0

  add(input: ITaskInput): Task {
    const id = input.id ?? this.generateId()
    invariant(!this.tasks.has(id), `Task with id "${id}" already exists`)
    const task = this.createTask(id, input)
    this.tasks.set(id, task)
    return task
  }

  addMany(inputs: readonly ITaskInput[]): readonly Task[] {
    return inputs.map((input) => this.add(input))
  }

  get(id: TaskId): Task | undefined {
    return this.tasks.get(id)
  }

  update(id: TaskId, updates: ITaskUpdate): Task | undefined {
    const existing = this.tasks.get(id)
    if (!existing) return undefined

    const updated = this.applyUpdates(existing, updates)
    this.tasks.set(id, updated)

    return updated
  }

  remove(id: TaskId): readonly TaskId[] {
    if (!this.tasks.delete(id)) {
      return []
    }

    return [id]
  }

  removeMany(ids: readonly TaskId[]): readonly TaskId[] {
    const removed: TaskId[] = []
    for (const id of ids) {
      removed.push(...this.remove(id))
    }
    return removed
  }

  has(id: TaskId): boolean {
    return this.tasks.has(id)
  }

  get size(): number {
    return this.tasks.size
  }

  clear(): void {
    this.tasks.clear()
  }

  private createTask(id: TaskId, input: ITaskInput): Task {
    const type: TaskType = input.type ?? 'task'
    const now = new Date()

    switch (type) {
      case 'milestone':
        return {
          id,
          type: 'milestone',
          name: input.name,
          date: toDate(input.startDate, now),
          parentId: input.parentId ?? null,
          categoryId: input.categoryId,
        }

      case 'summary':
        return {
          id,
          type: 'summary',
          name: input.name,
          parentId: input.parentId ?? null,
          categoryId: input.categoryId,
        }

      case 'task': {
        const startDate = toDate(input.startDate, now)
        const endDate =
          input.endDate !== undefined ? toDate(input.endDate, now) : endDateFromDuration(startDate, input.duration ?? 1)

        return {
          id,
          type: 'task',
          name: input.name,
          startDate,
          endDate,
          progress: clampProgress(input.progress ?? 0),
          finished: input.finished ?? false,
          parentId: input.parentId ?? null,
          categoryId: input.categoryId,
        }
      }
    }
  }

  private applyUpdates(task: Task, updates: ITaskUpdate): Task {
    const { name, startDate, endDate, duration, progress, finished, categoryId } = updates

    switch (task.type) {
      case 'milestone': {
        return {
          ...task,
          name: name ?? task.name,
          date: startDate !== undefined ? toDate(startDate, task.date) : task.date,
          categoryId: categoryId !== undefined ? categoryId ?? undefined : task.categoryId,
        }
      }

      case 'summary': {
        return {
          ...task,
          name: name ?? task.name,
          categoryId: categoryId !== undefined ? categoryId ?? undefined : task.categoryId,
        }
      }

      case 'task': {
        let newStartDate = task.startDate
        let newEndDate = task.endDate

        if (startDate !== undefined) {
          newStartDate = toDate(startDate, task.startDate)
        }

        if (endDate !== undefined) {
          newEndDate = toDate(endDate, task.endDate)
        } else if (duration !== undefined) {
          newEndDate = endDateFromDuration(newStartDate, duration)
        }

        return {
          ...task,
          name: name ?? task.name,
          startDate: newStartDate,
          endDate: newEndDate,
          progress: progress !== undefined ? clampProgress(progress) : task.progress,
          finished: finished !== undefined ? finished : task.finished,
          categoryId: categoryId !== undefined ? categoryId ?? undefined : task.categoryId,
        }
      }
    }
  }

  private generateId(): TaskId {
    return `task_${++this.idCounter}`
  }
}
