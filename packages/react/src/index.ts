/**
 * @arktikum/kanban-react - React UI components for Kanban boards
 *
 * A React library wrapping @arktikum/kanban-core with composable,
 * themeable board, column, and card components.
 *
 * @example
 * ```tsx
 * import { createKanban, TaskStore } from '@arktikum/kanban-core'
 * import { Kanban } from '@arktikum/kanban-react'
 * import '@arktikum/kanban-react/styles.css'
 *
 * const taskStore = new TaskStore()
 * const kanban = createKanban({ taskStore })
 *
 * function App() {
 *   return (
 *     <Kanban controller={kanban} taskStore={taskStore}>
 *       <Kanban.Board />
 *     </Kanban>
 *   )
 * }
 * ```
 */

// Themes
import '@/styles/theme.css'
import '@/styles/themes/dark.css'

// Components
export { Board, Card, Column, Kanban } from '@/components/index.ts'
export type { BoardProps, CardProps, ColumnProps, KanbanProps } from '@/components/index.ts'

export type { KanbanComponents } from '@/types/components.ts'

// Context
export { KanbanDragProvider, KanbanProvider, useKanbanContext, useKanbanDragContext } from '@/context/index.ts'
export type {
  KanbanContextValue,
  KanbanDragContextValue,
  KanbanDragProviderProps,
  KanbanProviderProps,
} from '@/context/index.ts'

// Hooks
export { useColumnTasks, useColumns, useKanban, useSelection, useTaskEditing, useTaskStore } from '@/hooks/index.ts'
export type { UseSelectionResult, UseTaskEditingResult } from '@/hooks/index.ts'
