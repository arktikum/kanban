import type { TaskStore } from '@/core/TaskStore.ts'

import type { IKanbanColumn } from './column.ts'

export interface IKanbanOptions {
  readonly columns?: readonly IKanbanColumn[]
  readonly taskStore?: TaskStore
}

export const DEFAULT_KANBAN_COLUMNS: readonly IKanbanColumn[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
]
