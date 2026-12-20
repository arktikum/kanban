import type { KanbanController } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import type { KanbanComponents } from '@/types/components.ts'

import { KanbanDragProvider, KanbanProvider, SidebarCollapseProvider, useKanbanContext } from '@/context/index.ts'

import type { BoardProps } from './Board.tsx'
import type { CardProps } from './Card.tsx'
import type { ColumnProps } from './Column.tsx'
import type { ContainerProps } from './Container.tsx'
import type { SidebarProps } from './Sidebar.tsx'

import { Board } from './Board.tsx'
import { Card } from './Card.tsx'
import { Column } from './Column.tsx'
import { Container } from './Container.tsx'
import styles from './Kanban.module.css'
import { Sidebar } from './Sidebar.tsx'

export interface KanbanProps {
  controller: KanbanController
  children?: ReactNode
  className?: string
  components?: KanbanComponents
  sidebarCollapsible?: boolean
  defaultSidebarCollapsed?: boolean
}

export function Kanban({
  controller,
  children,
  className,
  components,
  sidebarCollapsible = true,
  defaultSidebarCollapsed = false,
}: KanbanProps) {
  return (
    <KanbanProvider
      controller={controller}
      components={components}
    >
      <KanbanDragProvider>
        <SidebarCollapseProvider
          collapsible={sidebarCollapsible}
          defaultCollapsed={defaultSidebarCollapsed}
        >
          <div className={`evk-kanban ${styles.kanban} ${className ?? ''}`}>{children}</div>
        </SidebarCollapseProvider>
      </KanbanDragProvider>
    </KanbanProvider>
  )
}

function SlottedContainer(props: ContainerProps) {
  const { components } = useKanbanContext()
  const Comp = components?.Container ?? Container
  return <Comp {...props} />
}

function SlottedBoard(props: BoardProps) {
  const { components } = useKanbanContext()
  const Comp = components?.Board ?? Board
  return <Comp {...props} />
}

function SlottedSidebar(props: SidebarProps) {
  const { components } = useKanbanContext()
  const Comp = components?.Sidebar ?? Sidebar
  return <Comp {...props} />
}

function SlottedColumn(props: ColumnProps) {
  const { components } = useKanbanContext()
  const Comp = components?.Column ?? Column
  return <Comp {...props} />
}

function SlottedCard(props: CardProps) {
  const { components } = useKanbanContext()
  const Comp = components?.Card ?? Card
  return <Comp {...props} />
}

Kanban.Container = SlottedContainer
Kanban.Board = SlottedBoard
Kanban.Sidebar = SlottedSidebar
Kanban.Column = SlottedColumn
Kanban.Card = SlottedCard
