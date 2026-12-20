/**
 * @arktikum/kanban-react - React UI components for Kanban boards
 *
 * A React library wrapping @arktikum/kanban-core with composable,
 * themeable board, column, and card components.
 *
 * @example
 * ```tsx
 * import { createKanban } from '@arktikum/kanban-core'
 * import { Kanban } from '@arktikum/kanban-react'
 * import '@arktikum/kanban-react/styles.css'
 *
 * const kanban = createKanban()
 *
 * function App() {
 *   return (
 *     <Kanban controller={kanban}>
 *       <Kanban.Container>
 *         <Kanban.Sidebar />
 *         <Kanban.Board />
 *       </Kanban.Container>
 *     </Kanban>
 *   )
 * }
 * ```
 */

// Themes
import '@/styles/theme.css'
import '@/styles/themes/dark.css'

// Components
export { Board, Card, Column, Container, Kanban, Sidebar } from '@/components/index.ts'
export type {
  BoardProps,
  CardProps,
  ColumnProps,
  ContainerProps,
  KanbanProps,
  SidebarProps,
} from '@/components/index.ts'

export type { KanbanComponents } from '@/types/components.ts'

// Context
export {
  KanbanDragProvider,
  KanbanProvider,
  SidebarCollapseProvider,
  useKanbanContext,
  useKanbanDragContext,
  useSidebarCollapseContext,
} from '@/context/index.ts'
export type {
  KanbanContextValue,
  KanbanDragContextValue,
  KanbanDragProviderProps,
  KanbanProviderProps,
  SidebarCollapseContextValue,
  SidebarCollapseProviderProps,
} from '@/context/index.ts'

// Hooks
export {
  useColumnTasks,
  useColumns,
  useKanban,
  useSelection,
  useSidebarCollapse,
  useTaskEditing,
} from '@/hooks/index.ts'
export type {
  UseSelectionResult,
  UseSidebarCollapseOptions,
  UseSidebarCollapseResult,
  UseTaskEditingResult,
} from '@/hooks/index.ts'
