/**
 * KanbanController - Facade coordinating the headless Kanban board.
 *
 * The controller owns task storage plus column membership/ordering and
 * exposes a small, framework-agnostic API for building custom UIs.
 */

import type {
  CategoryId,
  ITaskCategory,
  ITaskCategoryUpdate,
  IKanbanEventMap,
  IKanbanOptions,
  IRemovedTask,
  ITag,
  ITaskInput,
  ITaskPosition,
  ITaskUpdate,
  TagId,
  Task,
  TaskId,
  TaskType,
  Unsubscribe,
} from '@/types/index.ts'
import type { ITaskInitial } from '@/types/task.ts'

import { EventEmitter } from '@/events/EventEmitter.ts'
import { DEFAULT_KANBAN_COLUMNS } from '@/types/index.ts'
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

/**
 * Orders tasks by their LexoRank. Ranked tasks are compared lexicographically
 * (binary, locale-free); tasks without a rank sort after ranked tasks.
 */
function compareLexoRank(a: ITaskInitial, b: ITaskInitial): number {
  if (a.lexoRank && b.lexoRank) {
    if (a.lexoRank < b.lexoRank) return -1
    if (a.lexoRank > b.lexoRank) return 1
    return 0
  }
  return a.lexoRank ? -1 : b.lexoRank ? 1 : 0
}

function endDateFromDuration(startDate: Date, durationDays: number): Date {
  return new Date(startDate.getTime() + durationDays * MS_PER_DAY)
}

export class KanbanController {
  private readonly events: EventEmitter<IKanbanEventMap>

  private readonly tasks = new Map<TaskId, Task>()
  private idCounter = 0

  private readonly tags: ReadonlyMap<TagId, ITag>

  private _columns: ITaskCategory[] = []
  private readonly columnTasks = new Map<CategoryId, TaskId[]>()
  private readonly taskColumn = new Map<TaskId, CategoryId>()

  private _selectedTaskIds = new Set<TaskId>()
  private _editingTaskId: TaskId | null = null

  constructor(options: Partial<IKanbanOptions> = {}) {
    this.events = new EventEmitter()

    this.tags = new Map(options.tags?.map((tag) => [tag.id, tag]))

    const columns = options.columns ?? DEFAULT_KANBAN_COLUMNS
    this._columns = [...columns]
    for (const column of this._columns) {
      this.columnTasks.set(column.id, [])
    }
  }

  get taskCount(): number {
    return this.tasks.size
  }

  get columnCount(): number {
    return this._columns.length
  }

  get selectedTaskIds(): ReadonlySet<TaskId> {
    return this._selectedTaskIds
  }

  get editingTaskId(): TaskId | null {
    return this._editingTaskId
  }

  getColumns(): readonly ITaskCategory[] {
    return this._columns
  }

  getColumn(columnId: CategoryId): ITaskCategory | undefined {
    return this._columns.find((column) => column.id === columnId)
  }

  getColumnTasks(columnId: CategoryId): readonly Task[] {
    const ids = this.columnTasks.get(columnId) ?? []
    const tasks: Task[] = []
    for (const id of ids) {
      const task = this.tasks.get(id)
      if (task) {
        tasks.push(task)
      }
    }
    return tasks
  }

  getColumnId(taskId: TaskId): CategoryId | undefined {
    return this.taskColumn.get(taskId)
  }

  getTask(taskId: TaskId): Task | undefined {
    return this.tasks.get(taskId)
  }

  getTags(): readonly ITag[] {
    return [...this.tags.values()]
  }

  getTag(tagId: TagId): ITag | undefined {
    return this.tags.get(tagId)
  }

  addColumn(column: ITaskCategory): void {
    if (this.columnTasks.has(column.id)) {
      return
    }

    this._columns = [...this._columns, column]
    this.columnTasks.set(column.id, [])
    this.events.emit('columns:changed', {})
  }

  updateColumn(columnId: CategoryId, updates: ITaskCategoryUpdate): ITaskCategory | undefined {
    const existing = this.getColumn(columnId)
    if (!existing) return undefined

    const updated: ITaskCategory = {
      ...existing,
      title: updates.title ?? existing.title,
      color: updates.color ?? existing.color,
    }
    this._columns = this._columns.map((column) => (column.id === columnId ? updated : column))
    this.events.emit('columns:changed', {})
    return updated
  }

  removeColumn(columnId: CategoryId): void {
    if (!this.columnTasks.has(columnId)) {
      return
    }

    const taskIds = this.columnTasks.get(columnId) ?? []
    this._columns = this._columns.filter((column) => column.id !== columnId)
    this.columnTasks.delete(columnId)
    for (const taskId of taskIds) {
      this.taskColumn.delete(taskId)
    }

    const fallback = this._columns[0]?.id ?? null
    if (fallback !== null) {
      const fallbackIds = this.columnTasks.get(fallback) ?? []
      fallbackIds.push(...taskIds)
      this.columnTasks.set(fallback, fallbackIds)
      for (const taskId of taskIds) {
        this.taskColumn.set(taskId, fallback)
      }
    }

    this.events.emit('columns:changed', {})
  }

  hydrate(input: readonly ITaskInitial[]): void {
    const tasks = input.toSorted(compareLexoRank)

    this.resetState()

    const added: Task[] = []
    for (const task of tasks) {
      const targetColumnId = this.resolveColumnId(task.categoryId)
      const created = this.createAndStore(task, targetColumnId)
      this.assignToColumn(created.id, targetColumnId, null)
      added.push(created)
    }

    this.events.emit('tasks:hydrated', { tasks: added })
  }

  addTask(input: ITaskInput, columnId?: CategoryId): Task {
    const targetColumnId = this.resolveColumnId(columnId)
    const task = this.createAndStore(input, targetColumnId)
    this.assignToColumn(task.id, targetColumnId, null)

    this.events.emit('tasks:added', { tasks: [task] })
    this.events.emit('columns:changed', {})
    return task
  }

  addTasks(inputs: readonly ITaskInput[], columnId?: CategoryId): readonly Task[] {
    const targetColumnId = this.resolveColumnId(columnId)
    const tasks = inputs.map((input) => this.createAndStore(input, targetColumnId))
    for (const task of tasks) {
      this.assignToColumn(task.id, targetColumnId, null)
    }

    this.events.emit('tasks:added', { tasks })
    this.events.emit('columns:changed', {})
    return tasks
  }

  updateTask(id: TaskId, updates: ITaskUpdate): Task | undefined {
    const existing = this.tasks.get(id)
    if (!existing) return undefined

    const updated = this.applyUpdates(existing, updates)
    this.tasks.set(id, updated)
    this.events.emit('tasks:updated', { taskIds: [id] })
    return updated
  }

  removeTask(id: TaskId): boolean {
    return this.removeTasks([id]).length > 0
  }

  removeTasks(ids: readonly TaskId[]): readonly TaskId[] {
    const removed: IRemovedTask[] = []
    for (const taskId of ids) {
      const task = this.tasks.get(taskId)
      if (!task) continue

      removed.push({ task, from: this.getPosition(taskId) })
      this.tasks.delete(taskId)

      const columnId = this.taskColumn.get(taskId)
      if (columnId !== undefined) {
        const columnTaskIds = this.columnTasks.get(columnId)
        if (columnTaskIds) {
          const index = columnTaskIds.indexOf(taskId)
          if (index >= 0) {
            columnTaskIds.splice(index, 1)
          }
        }
      }
      this.taskColumn.delete(taskId)
      this._selectedTaskIds.delete(taskId)
      if (this._editingTaskId === taskId) {
        this._editingTaskId = null
      }
    }

    const taskIds = removed.map(({ task }) => task.id)
    if (removed.length > 0) {
      this.events.emit('tasks:removed', { taskIds, removed })
      this.events.emit('columns:changed', {})
      this.events.emit('selection:changed', {})
    }

    return taskIds
  }

  moveTask(taskId: TaskId, columnId: CategoryId, beforeId: TaskId | null = null): boolean {
    if (!this.tasks.has(taskId) || !this.columnTasks.has(columnId)) {
      return false
    }

    if (taskId === beforeId) {
      return false
    }

    const from = this.getPosition(taskId)
    const index = this.assignToColumn(taskId, columnId, beforeId)

    this.events.emit('tasks:moved', { taskId, columnId, beforeId, index, from })
    this.events.emit('columns:changed', {})
    return true
  }

  selectTask(taskId: TaskId, multiSelect = false): void {
    if (!this.tasks.has(taskId)) {
      return
    }

    if (!multiSelect) {
      this._selectedTaskIds.clear()
    }
    this._selectedTaskIds.add(taskId)
    this.events.emit('selection:changed', {})
  }

  deselectTask(taskId: TaskId): void {
    if (!this._selectedTaskIds.delete(taskId)) {
      return
    }
    this.events.emit('selection:changed', {})
  }

  clearSelection(): void {
    if (this._selectedTaskIds.size === 0) {
      return
    }
    this._selectedTaskIds.clear()
    this.events.emit('selection:changed', {})
  }

  getSelectedTaskIds(): ReadonlySet<TaskId> {
    return this._selectedTaskIds
  }

  startEditing(taskId: TaskId): void {
    if (!this.tasks.has(taskId)) {
      return
    }

    this._editingTaskId = taskId
    this.events.emit('editing:started', { taskId })
  }

  stopEditing(): void {
    const taskId = this._editingTaskId
    this._editingTaskId = null
    this.events.emit('editing:stopped', { taskId })
  }

  clear(): void {
    this.resetState()

    this.events.emit('columns:changed', {})
    this.events.emit('selection:changed', {})
  }

  on<K extends keyof IKanbanEventMap>(event: K, handler: (payload: IKanbanEventMap[K]) => void): Unsubscribe {
    return this.events.on(event, handler)
  }

  once<K extends keyof IKanbanEventMap>(event: K, handler: (payload: IKanbanEventMap[K]) => void): Unsubscribe {
    return this.events.once(event, handler)
  }

  off<K extends keyof IKanbanEventMap>(event: K, handler: (payload: IKanbanEventMap[K]) => void): void {
    this.events.off(event, handler)
  }

  private createAndStore(input: ITaskInput, categoryId: CategoryId | null): Task {
    const id = input.id ?? this.generateId()
    invariant(!this.tasks.has(id), `Task with id "${id}" already exists`)
    const task = this.createTask(id, input, categoryId)
    this.tasks.set(id, task)
    return task
  }

  private createTask(id: TaskId, input: ITaskInput, categoryId: CategoryId | null): Task {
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
          categoryId: categoryId ?? undefined,
          tags: input.tags,
        }

      case 'summary':
        return {
          id,
          type: 'summary',
          name: input.name,
          parentId: input.parentId ?? null,
          categoryId: categoryId ?? undefined,
          tags: input.tags,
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
          categoryId: categoryId ?? undefined,
          tags: input.tags,
        }
      }
    }
  }

  private applyUpdates(task: Task, updates: ITaskUpdate): Task {
    const { name, startDate, endDate, duration, progress, finished, categoryId, tags } = updates

    switch (task.type) {
      case 'milestone': {
        return {
          ...task,
          name: name ?? task.name,
          date: startDate !== undefined ? toDate(startDate, task.date) : task.date,
          categoryId: categoryId !== undefined ? categoryId ?? undefined : task.categoryId,
          tags: tags ?? task.tags,
        }
      }

      case 'summary': {
        return {
          ...task,
          name: name ?? task.name,
          categoryId: categoryId !== undefined ? categoryId ?? undefined : task.categoryId,
          tags: tags ?? task.tags,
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
          tags: tags ?? task.tags,
        }
      }
    }
  }

  private resolveColumnId(columnId?: CategoryId): CategoryId | null {
    if (columnId !== undefined && this.columnTasks.has(columnId)) {
      return columnId
    }
    return this._columns[0]?.id ?? null
  }

  private getPosition(taskId: TaskId): ITaskPosition {
    const columnId = this.taskColumn.get(taskId) ?? null
    const columnTaskIds = columnId !== null ? (this.columnTasks.get(columnId) ?? []) : []
    const index = columnTaskIds.indexOf(taskId)
    return { columnId, beforeId: columnTaskIds[index + 1] ?? null, index }
  }

  private assignToColumn(taskId: TaskId, columnId: CategoryId | null, beforeId: TaskId | null): number {
    const previousColumnId = this.taskColumn.get(taskId)
    if (previousColumnId !== undefined) {
      const previousTaskIds = this.columnTasks.get(previousColumnId)
      if (previousTaskIds) {
        const index = previousTaskIds.indexOf(taskId)
        if (index >= 0) {
          previousTaskIds.splice(index, 1)
        }
      }
    }
    this.taskColumn.delete(taskId)

    if (columnId === null || !this.columnTasks.has(columnId)) {
      return -1
    }

    const targetTaskIds = this.columnTasks.get(columnId)!
    let beforeIndex = beforeId !== null ? targetTaskIds.indexOf(beforeId) : -1
    if (beforeIndex < 0) {
      beforeIndex = targetTaskIds.length
    }

    targetTaskIds.splice(beforeIndex, 0, taskId)
    this.taskColumn.set(taskId, columnId)

    return beforeIndex
  }

  private resetState(): void {
    this.tasks.clear()
    for (const taskIds of this.columnTasks.values()) {
      taskIds.length = 0
    }
    this.taskColumn.clear()
    this._selectedTaskIds.clear()
    this._editingTaskId = null
  }

  private generateId(): TaskId {
    let id: TaskId
    do {
      id = `task_${++this.idCounter}`
    } while (this.tasks.has(id))
    return id
  }
}
