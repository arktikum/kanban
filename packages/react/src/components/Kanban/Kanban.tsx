import type { KanbanController } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import { TaskStore } from '@arktikum/kanban-core'

import type { KanbanComponents } from '@/types/components.ts'

import { KanbanDragProvider, KanbanProvider, useKanbanContext } from '@/context/index.ts'

import type { BoardProps } from './Board.tsx'
import type { CardProps } from './Card.tsx'
import type { ColumnProps } from './Column.tsx'

import { Board } from './Board.tsx'
import { Card } from './Card.tsx'
import { Column } from './Column.tsx'
import styles from './Kanban.module.css'

export interface KanbanProps {
  controller: KanbanController
  taskStore: TaskStore
  children?: ReactNode
  className?: string
  components?: KanbanComponents
}

export function Kanban({ controller, taskStore, children, className, components }: KanbanProps) {
  return (
    <KanbanProvider
      controller={controller}
      taskStore={taskStore}
      components={components}
    >
      <KanbanDragProvider>
        <div className={`evk-kanban ${styles.kanban} ${className ?? ''}`}>{children}</div>
      </KanbanDragProvider>
    </KanbanProvider>
  )
}

function SlottedBoard(props: BoardProps) {
  const { components } = useKanbanContext()
  const Comp = components?.Board ?? Board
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

Kanban.Board = SlottedBoard
Kanban.Column = SlottedColumn
Kanban.Card = SlottedCard
