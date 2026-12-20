import type { ITaskCategory, TaskId } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import { ExpandIcon } from '@arktikum/components-react'
import { UNASSIGNED_CATEGORY_ID } from '@arktikum/kanban-core'
import { Fragment, useCallback, useEffect, useReducer, useState } from 'react'

import { useKanbanContext } from '@/context/index.ts'
import { useColumns } from '@/hooks/index.ts'

import type { ColumnProps } from './Column.tsx'

import styles from './Board.module.css'
import { Column } from './Column.tsx'
import { Sidebar } from './Sidebar.tsx'

export interface BoardProps {
  className?: string
  columns?: readonly ITaskCategory[]
  onTaskClick?: (taskId: TaskId) => void
  onTaskDoubleClick?: (taskId: TaskId) => void
  renderColumn?: (props: ColumnProps) => ReactNode
  showSidebar?: boolean
  showCollapsibleIcons?: boolean
}

export function Board({
  className,
  columns: columnsProp,
  onTaskClick,
  onTaskDoubleClick,
  renderColumn,
  showSidebar = true,
  showCollapsibleIcons = true,
}: BoardProps) {
  const { controller, components } = useKanbanContext()
  const controllerColumns = useColumns()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const collapseSidebar = useCallback(() => {
    setSidebarCollapsed(true)
  }, [])

  const expandSidebar = useCallback(() => {
    setSidebarCollapsed(false)
  }, [])

  const sidebarHidden = showCollapsibleIcons && sidebarCollapsed

  useEffect(() => {
    return controller.on('tasks:updated', forceUpdate)
  }, [controller])

  const columns = (columnsProp ?? controllerColumns).filter((column) => column.id !== UNASSIGNED_CATEGORY_ID)
  const ColumnComp = components?.Column ?? Column
  const SidebarComp = components?.Sidebar ?? Sidebar

  return (
    <div className={`${styles.board} ${className ?? ''}`}>
      {showSidebar && !sidebarHidden && (
        <SidebarComp
          onCollapse={collapseSidebar}
          showCollapsibleIcons={showCollapsibleIcons}
          onTaskClick={onTaskClick}
          onTaskDoubleClick={onTaskDoubleClick}
        />
      )}
      <div className={styles.columnsArea}>
        {showSidebar && showCollapsibleIcons && (
          <div className={styles.sidebarBar}>
            {sidebarCollapsed && (
              <button
                className={styles.sidebarToggle}
                type="button"
                onClick={expandSidebar}
                aria-label="Expand tasks"
                title="Expand tasks"
              >
                <ExpandIcon />
              </button>
            )}
          </div>
        )}
        <div className={`${styles.columns} ${showSidebar && showCollapsibleIcons ? styles.columnsWithSidebar : ''}`}>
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
      </div>
    </div>
  )
}
