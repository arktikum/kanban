import type { IKanbanColumn, TaskId } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import { Fragment, useEffect, useReducer } from 'react'

import { useKanbanContext } from '@/context/index.ts'
import { useColumns } from '@/hooks/index.ts'

import type { ColumnProps } from './Column.tsx'

import styles from './Board.module.css'
import { Column } from './Column.tsx'

export interface BoardProps {
  className?: string
  columns?: readonly IKanbanColumn[]
  onTaskClick?: (taskId: TaskId) => void
  onTaskDoubleClick?: (taskId: TaskId) => void
  renderColumn?: (props: ColumnProps) => ReactNode
}

export function Board({ className, columns: columnsProp, onTaskClick, onTaskDoubleClick, renderColumn }: BoardProps) {
  const { controller, components } = useKanbanContext()
  const controllerColumns = useColumns()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    return controller.on('tasks:updated', forceUpdate)
  }, [controller])

  const columns = columnsProp ?? controllerColumns
  const ColumnComp = components?.Column ?? Column

  return (
    <div className={`${styles.board} ${className ?? ''}`}>
      {columns.map((column) => {
        const props: ColumnProps = {
          column,
          tasks: controller.getColumnTasks(column.id),
          onTaskClick,
          onTaskDoubleClick,
        }

        return renderColumn ? (
          <Fragment key={column.id}>{renderColumn(props)}</Fragment>
        ) : (
          <ColumnComp
            key={column.id}
            {...props}
          />
        )
      })}
    </div>
  )
}
