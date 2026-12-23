import type { CategoryId, ITaskCategory, TaskId } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import { ExpandIcon } from '@arktikum/components-react'
import { UNASSIGNED_CATEGORY_ID } from '@arktikum/kanban-core'
import { Fragment, useEffect, useReducer } from 'react'

import { useKanbanContext, useSidebarCollapseContext } from '@/context/index.ts'
import { useColumns } from '@/hooks/index.ts'

import type { ColumnProps } from './Column.tsx'

import styles from './Board.module.css'
import { Column } from './Column.tsx'

export interface BoardProps {
  className?: string
  columns?: readonly ITaskCategory[]
  onTaskClick?: (taskId: TaskId) => void
  onTaskDoubleClick?: (taskId: TaskId) => void
  /**
   * Called when a task name is clicked. When provided, task names look like
   * links and renaming on double click is disabled.
   */
  onTaskNavigation?: (taskId: TaskId) => void
  /** Called with the new title. When provided, double click on a column title starts an inline rename. */
  onColumnRename?: (columnId: CategoryId, title: string) => void
  /** When provided, a remove button is shown on column hover. */
  onColumnRemove?: (columnId: CategoryId) => void
  renderColumn?: (props: ColumnProps) => ReactNode
}

export function Board({
  className,
  columns: columnsProp,
  onTaskClick,
  onTaskDoubleClick,
  onTaskNavigation,
  onColumnRename,
  onColumnRemove,
  renderColumn,
}: BoardProps) {
  const { controller, components } = useKanbanContext()
  const sidebarCollapse = useSidebarCollapseContext()
  const controllerColumns = useColumns()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    return controller.on('tasks:updated', forceUpdate)
  }, [controller])

  const columns = (columnsProp ?? controllerColumns).filter((column) => column.id !== UNASSIGNED_CATEGORY_ID)
  const ColumnComp = components?.Column ?? Column
  const showSidebarBar = sidebarCollapse?.collapsible === true
  const showExpandButton = showSidebarBar && sidebarCollapse?.collapsed === true

  return (
    <div className={`${styles.board} ${className ?? ''}`}>
      {showSidebarBar && (
        <div className={styles.sidebarBar}>
          {showExpandButton && (
            <button
              className={styles.sidebarToggle}
              type="button"
              onClick={sidebarCollapse?.expand}
              aria-label="Expand tasks"
              title="Expand tasks"
            >
              <ExpandIcon />
            </button>
          )}
        </div>
      )}
      <div className={styles.columns}>
        {columns.map((column) => {
          const props: ColumnProps = {
            column,
            tasks: controller.getColumnTasks(column.id),
            onTaskClick,
            onTaskDoubleClick,
            onTaskNavigation,
            onColumnRename,
            onColumnRemove,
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
    </div>
  )
}
