import type { IKanbanOptions } from '@/types/index.ts'

import { KanbanController } from '@/controller/KanbanController.ts'

export function createKanban(options: Partial<IKanbanOptions> = {}): KanbanController {
  return new KanbanController(options)
}

export { createKanban as default }

export { KanbanController } from './controller/KanbanController.ts'

export { bindHistory, bindToHistory, createHistory } from './history/index.ts'
export type { IBoundHistory, IHistory, IHistoryAction, IWritableHistory } from './history/index.ts'

export type {
  TaskId,
  TaskType,
  ITaskBase,
  ITaskHierarchy,
  ITaskStandard,
  ITaskSummary,
  ITaskMilestone,
  Task,
  ITaskInput,
  ITaskUpdate,
} from './types/index.ts'

export type { CategoryId, ITaskCategory, ITaskCategoryUpdate } from './types/index.ts'

export type { ITag, TagId } from './types/index.ts'

export type { ITimeRange } from './types/index.ts'
export { duration } from './types/index.ts'

export type { IKanbanEventMap, IRemovedTask, ITaskPosition, Unsubscribe, IEventEmitter } from './types/index.ts'

export type { IKanbanOptions } from './types/index.ts'
export { DEFAULT_KANBAN_COLUMNS, UNASSIGNED_CATEGORY_ID } from './types/index.ts'

export { EventEmitter } from './events/EventEmitter.ts'
