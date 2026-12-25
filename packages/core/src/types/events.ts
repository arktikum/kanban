import type { CategoryId } from './category.ts'
import type { Task, TaskId } from './task.ts'

/**
 * Place of a task on the board. `beforeId` is the task right after it, `null` when it is the last one.
 */
export interface ITaskPosition {
  readonly columnId: CategoryId | null
  readonly beforeId: TaskId | null
  readonly index: number
}

export interface IRemovedTask {
  readonly task: Task
  readonly from: ITaskPosition
}

/**
 * Event payload map - maps event types to their payloads
 */
export interface IKanbanEventMap {
  'tasks:added': {
    readonly tasks: readonly Task[]
  }
  'tasks:hydrated': {
    readonly tasks: readonly Task[]
  }
  'tasks:updated': {
    readonly taskIds: readonly TaskId[]
  }
  'tasks:removed': {
    readonly taskIds: readonly TaskId[]
    /**
     * In removal order. Each position is taken right before that task was removed,
     * so restoring in reverse order brings back the original order.
     */
    readonly removed: readonly IRemovedTask[]
  }
  'tasks:moved': ITaskPosition & {
    readonly taskId: TaskId
    readonly from: ITaskPosition
  }
  'columns:changed': {}
  'selection:changed': {}
  'editing:started': {
    readonly taskId: TaskId
  }
  'editing:stopped': {
    readonly taskId: TaskId | null
  }
}

/**
 * Unsubscribe function returned from event subscription
 */
export type Unsubscribe = () => void

/**
 * Event emitter interface
 */
export interface IEventEmitter<TEventMap> {
  on<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): Unsubscribe
  off<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): void
  emit<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void
  once<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): Unsubscribe
}
