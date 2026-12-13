/**
 * Unique identifier for columns
 */
export type ColumnId = string | number

/**
 * A vertical lane on the Kanban board
 */
export interface IKanbanColumn {
  readonly id: ColumnId
  title: string
}
