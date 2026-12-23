/**
 * Unique identifier for task categories
 */
export type CategoryId = string | number

/**
 * Synthetic category used for tasks that have not been assigned to a board column.
 */
export const UNASSIGNED_CATEGORY_ID: CategoryId = 'unassigned'

/**
 * A category that groups tasks on the Kanban board
 */
export interface ITaskCategory {
  readonly id: CategoryId
  title: string
  color: string // hex color, e.g. '#8b5cf6'
}

export type ITaskCategoryUpdate = Partial<Omit<ITaskCategory, 'id'>>
