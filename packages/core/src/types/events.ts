import type { CategoryId } from './category.ts'
import type { Task, TaskId } from './task.ts'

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
  }
  'tasks:moved': {
    readonly taskId: TaskId
    readonly columnId: CategoryId | null
    readonly beforeId: TaskId | null
    readonly index: number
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
