/**
 * KanbanController - Facade coordinating the headless Kanban board.
 *
 * The controller owns the task store plus column membership/ordering and
 * exposes a small, framework-agnostic API for building custom UIs.
 */

import type {
  CategoryId,
  ITaskCategory,
  IKanbanEventMap,
  IKanbanOptions,
  ITaskInput,
  ITaskUpdate,
  Task,
  TaskId,
  Unsubscribe,
} from '@/types/index.ts'

import { TaskStore } from '@/core/TaskStore.ts'
import { EventEmitter } from '@/events/EventEmitter.ts'
import { DEFAULT_KANBAN_COLUMNS } from '@/types/index.ts'

export class KanbanController {
  private readonly taskStore: TaskStore
  private readonly events: EventEmitter<IKanbanEventMap>

  private _columns: ITaskCategory[] = []
  private readonly columnTasks = new Map<CategoryId, TaskId[]>()
  private readonly taskColumn = new Map<TaskId, CategoryId>()

  private _selectedTaskIds = new Set<TaskId>()
  private _editingTaskId: TaskId | null = null

  constructor(options: Partial<IKanbanOptions> = {}) {
    this.events = new EventEmitter()
    this.taskStore = options.taskStore ?? new TaskStore()

    const columns = options.columns ?? DEFAULT_KANBAN_COLUMNS
    this._columns = [...columns]
    for (const column of this._columns) {
      this.columnTasks.set(column.id, [])
    }
  }

  get taskCount(): number {
    return this.taskStore.size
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
      const task = this.taskStore.get(id)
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
    return this.taskStore.get(taskId)
  }

  getTaskStore(): TaskStore {
    return this.taskStore
  }

  addColumn(column: ITaskCategory): void {
    if (this.columnTasks.has(column.id)) {
      return
    }

    this._columns = [...this._columns, column]
    this.columnTasks.set(column.id, [])
    this.events.emit('columns:changed', {})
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

  addTask(input: ITaskInput, columnId?: CategoryId): Task {
    const task = this.taskStore.add(input)
    this.assignToColumn(task.id, this.resolveColumnId(columnId), null)

    this.events.emit('tasks:added', { tasks: [task] })
    this.events.emit('columns:changed', {})
    return task
  }

  addTasks(inputs: readonly ITaskInput[], columnId?: CategoryId): readonly Task[] {
    const tasks = this.taskStore.addMany(inputs)
    const targetColumnId = this.resolveColumnId(columnId)
    for (const task of tasks) {
      this.assignToColumn(task.id, targetColumnId, null)
    }

    this.events.emit('tasks:added', { tasks })
    this.events.emit('columns:changed', {})
    return tasks
  }

  updateTask(id: TaskId, updates: ITaskUpdate): Task | undefined {
    const task = this.taskStore.update(id, updates)
    if (task) {
      this.events.emit('tasks:updated', { taskIds: [id] })
    }
    return task
  }

  removeTask(id: TaskId): boolean {
    return this.removeTasks([id]).length > 0
  }

  removeTasks(ids: readonly TaskId[]): readonly TaskId[] {
    const removed = this.taskStore.removeMany(ids)

    for (const taskId of removed) {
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

    if (removed.length > 0) {
      this.events.emit('tasks:removed', { taskIds: removed })
      this.events.emit('columns:changed', {})
      this.events.emit('selection:changed', {})
    }

    return removed
  }

  moveTask(taskId: TaskId, columnId: CategoryId, beforeId: TaskId | null = null): boolean {
    if (!this.taskStore.has(taskId) || !this.columnTasks.has(columnId)) {
      return false
    }

    if (taskId === beforeId) {
      return false
    }

    this.assignToColumn(taskId, columnId, beforeId)
    this.events.emit('tasks:moved', { taskId, columnId, beforeId })
    this.events.emit('columns:changed', {})
    return true
  }

  selectTask(taskId: TaskId, multiSelect = false): void {
    if (!this.taskStore.has(taskId)) {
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
    if (!this.taskStore.has(taskId)) {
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
    this.taskStore.clear()
    for (const taskIds of this.columnTasks.values()) {
      taskIds.length = 0
    }
    this.taskColumn.clear()
    this._selectedTaskIds.clear()
    this._editingTaskId = null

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

  private resolveColumnId(columnId?: CategoryId): CategoryId | null {
    if (columnId !== undefined && this.columnTasks.has(columnId)) {
      return columnId
    }
    return this._columns[0]?.id ?? null
  }

  private assignToColumn(taskId: TaskId, columnId: CategoryId | null, beforeId: TaskId | null): void {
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
      return
    }

    const targetTaskIds = this.columnTasks.get(columnId)!
    let beforeIndex = beforeId !== null ? targetTaskIds.indexOf(beforeId) : -1
    if (beforeIndex < 0) {
      beforeIndex = targetTaskIds.length
    }

    targetTaskIds.splice(beforeIndex, 0, taskId)
    this.taskColumn.set(taskId, columnId)
  }
}
