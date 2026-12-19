import type { KanbanController } from '@/controller/KanbanController.ts'
import type { CategoryId, ITaskInitial, TaskId, Unsubscribe } from '@/types/index.ts'
import type { Disposable } from '@/utils/disposable.ts'

import { EventEmitter } from '@/events/EventEmitter.ts'
import { compareInitialByRank, compareRanks, distributeRanks, rankBetween } from '@/lexoRank/lexoRank.ts'
import { composite, disposable } from '@/utils/disposable.ts'
import { requireNotNull } from '@/utils/require.ts'

export interface ILexoRankEventMap {
  'rank:added': {
    readonly taskId: TaskId
    readonly rank: string
  }
  'rank:changed': {
    readonly taskId: TaskId
    readonly rank: string
    readonly previousRank: string
  }
  'rank:removed': {
    readonly taskId: TaskId
    readonly rank: string
  }
  'ranks:changed': {
    readonly taskIds: readonly TaskId[]
  }
}

export class LexoRankController {
  private readonly events = new EventEmitter<ILexoRankEventMap>()

  private readonly columnTasks = new Map<CategoryId, TaskId[]>()
  private readonly taskColumns = new Map<TaskId, CategoryId>()
  private readonly taskRanks = new Map<TaskId, string>()

  hydrate(tasks: readonly ITaskInitial[], defaultCategoryId?: CategoryId): void {
    this.columnTasks.clear()
    this.taskColumns.clear()
    this.taskRanks.clear()

    const grouped = new Map<CategoryId, ITaskInitial[]>()
    for (const task of tasks) {
      const categoryId = task.categoryId ?? defaultCategoryId
      if (categoryId === undefined) continue

      const column = grouped.get(categoryId)
      if (column) {
        column.push(task)
      } else {
        grouped.set(categoryId, [task])
      }
    }

    for (const [categoryId, column] of grouped) {
      const ordered = column.toSorted(compareInitialByRank)

      const ids: TaskId[] = []
      let canPreserve = true
      let previousRank: string | undefined

      for (const task of ordered) {
        const id = requireNotNull(task.id, 'LexoRank.hydrate: task id is required')
        const rank = task.lexoRank

        if (rank === undefined || (previousRank !== undefined && compareRanks(rank, previousRank) <= 0)) {
          canPreserve = false
        } else {
          previousRank = rank
        }

        ids.push(id)
      }

      if (canPreserve) {
        ordered.forEach((task, index) => {
          this.taskColumns.set(ids[index]!, categoryId)
          this.taskRanks.set(ids[index]!, task.lexoRank!)
        })
      } else {
        const ranks = distributeRanks(ids.length)
        ids.forEach((id, index) => {
          this.taskColumns.set(id, categoryId)
          this.taskRanks.set(id, ranks[index]!)
        })
      }

      this.columnTasks.set(categoryId, ids)
    }

    this.events.emit('ranks:changed', { taskIds: [...this.taskRanks.keys()] })
  }

  addTask(taskId: TaskId, categoryId: CategoryId): void {
    this.removeFromColumn(taskId)

    const ids = this.getOrCreateColumn(categoryId)
    const lastId = ids[ids.length - 1]
    const before = lastId !== undefined ? this.taskRanks.get(lastId) : undefined
    const rank = rankBetween(before, undefined)

    ids.push(taskId)
    this.taskColumns.set(taskId, categoryId)
    this.taskRanks.set(taskId, rank)

    this.events.emit('rank:added', { taskId, rank })
  }

  moveTask(taskId: TaskId, categoryId: CategoryId, position: number): void {
    const previousRank = this.taskRanks.get(taskId)
    this.removeFromColumn(taskId)

    const ids = this.getOrCreateColumn(categoryId)
    const insertAt = Math.max(0, Math.min(position, ids.length))

    let rank = this.tryRankBetween(ids, insertAt)
    let redistributed = false
    if (rank === null) {
      this.rebalance(ids)
      redistributed = true
      rank = this.rankAt(ids, insertAt)
    }

    ids.splice(insertAt, 0, taskId)
    this.taskColumns.set(taskId, categoryId)
    this.taskRanks.set(taskId, rank)

    if (redistributed) {
      this.events.emit('ranks:changed', { taskIds: [...ids] })
    } else if (previousRank === undefined) {
      this.events.emit('rank:added', { taskId, rank })
    } else {
      this.events.emit('rank:changed', { taskId, rank, previousRank })
    }
  }

  removeTask(taskId: TaskId): boolean {
    const rank = this.taskRanks.get(taskId)
    const existed = this.taskColumns.has(taskId)
    this.removeFromColumn(taskId)

    if (existed) {
      this.events.emit('rank:removed', { taskId, rank: rank! })
    }

    return existed
  }

  getRank(taskId: TaskId): string | undefined {
    return this.taskRanks.get(taskId)
  }

  getColumnId(taskId: TaskId): CategoryId | undefined {
    return this.taskColumns.get(taskId)
  }

  getColumnTaskIds(columnId: CategoryId): readonly TaskId[] {
    return this.columnTasks.get(columnId) ?? []
  }

  on<K extends keyof ILexoRankEventMap>(event: K, handler: (payload: ILexoRankEventMap[K]) => void): Unsubscribe {
    return this.events.on(event, handler)
  }

  once<K extends keyof ILexoRankEventMap>(event: K, handler: (payload: ILexoRankEventMap[K]) => void): Unsubscribe {
    return this.events.once(event, handler)
  }

  off<K extends keyof ILexoRankEventMap>(event: K, handler: (payload: ILexoRankEventMap[K]) => void): void {
    this.events.off(event, handler)
  }

  private removeFromColumn(taskId: TaskId): void {
    const categoryId = this.taskColumns.get(taskId)
    if (categoryId === undefined) return

    this.taskColumns.delete(taskId)
    this.taskRanks.delete(taskId)

    const ids = this.columnTasks.get(categoryId)
    if (ids) {
      const index = ids.indexOf(taskId)
      if (index >= 0) {
        ids.splice(index, 1)
      }
    }
  }

  private getOrCreateColumn(categoryId: CategoryId): TaskId[] {
    const existing = this.columnTasks.get(categoryId)
    if (existing) return existing

    const ids: TaskId[] = []
    this.columnTasks.set(categoryId, ids)
    return ids
  }

  private rankAt(ids: readonly TaskId[], insertAt: number): string {
    const beforeId = insertAt > 0 ? ids[insertAt - 1] : undefined
    const afterId = insertAt < ids.length ? ids[insertAt] : undefined
    return rankBetween(
      beforeId !== undefined ? this.taskRanks.get(beforeId) : undefined,
      afterId !== undefined ? this.taskRanks.get(afterId) : undefined,
    )
  }

  private tryRankBetween(ids: readonly TaskId[], insertAt: number): string | null {
    try {
      return this.rankAt(ids, insertAt)
    } catch {
      return null
    }
  }

  private rebalance(ids: readonly TaskId[]): void {
    const ranks = distributeRanks(ids.length)
    for (let i = 0; i < ids.length; i++) {
      this.taskRanks.set(ids[i]!, ranks[i]!)
    }
  }
}

export function bind(controller: KanbanController, lexoRank: LexoRankController): Disposable {
  return composite(
    disposable(
      controller.on('tasks:added', (payload) => {
        for (const task of payload.tasks) {
          lexoRank.addTask(task.id, requireNotNull(task.categoryId, 'LexoRank: task categoryId is required'))
        }
      }),
    ),
    disposable(
      controller.on('tasks:removed', (payload) => {
        for (const taskId of payload.taskIds) {
          lexoRank.removeTask(taskId)
        }
      }),
    ),
    disposable(
      controller.on('tasks:moved', (payload) => {
        lexoRank.moveTask(
          payload.taskId,
          requireNotNull(payload.columnId, 'LexoRank: columnId is required'),
          payload.index,
        )
      }),
    ),
  )
}
