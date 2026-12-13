import type { TaskStore } from '@/core/TaskStore.ts'

import type { ITaskCategory } from './category.ts'

export interface IKanbanOptions {
  readonly columns?: readonly ITaskCategory[]
  readonly taskStore?: TaskStore
}

export const DEFAULT_KANBAN_COLUMNS: readonly ITaskCategory[] = [
  { id: 'todo', title: 'To Do', color: '#8b5cf6' },
  { id: 'in-progress', title: 'In Progress', color: '#f59e0b' },
  { id: 'done', title: 'Done', color: '#10b981' },
]
