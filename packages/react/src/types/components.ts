import type { ComponentType } from 'react'

import type { BoardProps, CardProps, ColumnProps, SidebarProps } from '@/components/Kanban/index.ts'

/**
 * Section-level components that can be replaced on a per-instance basis via
 * `<Kanban components={...} />`.
 */
export interface KanbanComponents {
  Board?: ComponentType<BoardProps>
  Column?: ComponentType<ColumnProps>
  Card?: ComponentType<CardProps>
  Sidebar?: ComponentType<SidebarProps>
}
