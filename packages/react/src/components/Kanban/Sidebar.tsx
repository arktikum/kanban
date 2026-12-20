import type { DropIndicator } from '@arktikum/components-react'
import type { TaskId } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import { CollapseIcon, List, ListItem } from '@arktikum/components-react'
import { UNASSIGNED_CATEGORY_ID } from '@arktikum/kanban-core'
import { useCallback, useEffect, useState } from 'react'

import { useKanbanDragContext } from '@/context/index.ts'
import { useColumnTasks, useKanban, useSelection, useTaskEditing } from '@/hooks/index.ts'

import styles from './Sidebar.module.css'

import '@/styles/components-react.css'

export interface SidebarProps {
  className?: string
  title?: ReactNode
  headerActions?: ReactNode
  onCollapse?: () => void
  showCollapsibleIcons?: boolean
  onTaskClick?: (taskId: TaskId) => void
  onTaskDoubleClick?: (taskId: TaskId) => void
}

export function Sidebar({
  className,
  title = 'Tasks',
  headerActions,
  onCollapse,
  showCollapsibleIcons = true,
  onTaskClick,
  onTaskDoubleClick,
}: SidebarProps) {
  const controller = useKanban()
  const tasks = useColumnTasks(UNASSIGNED_CATEGORY_ID)
  const { selectedTaskIds, selectTask } = useSelection()
  const { editingTaskId, startEditing, stopEditing, commitEdit } = useTaskEditing()
  const { draggedTaskId, startDrag, endDrag } = useKanbanDragContext()
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null)

  useEffect(() => {
    if (draggedTaskId === null) {
      setDropIndicator(null)
    }
  }, [draggedTaskId])

  const getDropPosition = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
  }, [])

  const handleDragStart = useCallback(
    (taskId: TaskId, event: React.DragEvent<HTMLDivElement>) => {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', String(taskId))
      startDrag(taskId, event.currentTarget.getBoundingClientRect().height)
    },
    [startDrag]
  )

  const handleDragOver = useCallback(
    (taskId: TaskId, event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'

      const position = getDropPosition(event)
      setDropIndicator((previous) =>
        previous?.itemId === taskId && previous.position === position ? previous : { itemId: taskId, position }
      )
    },
    [getDropPosition]
  )

  const handleDrop = useCallback(
    (targetId: TaskId, event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.stopPropagation()

      const sourceId = event.dataTransfer.getData('text/plain')
      if (!sourceId) {
        return
      }

      const position = getDropPosition(event)
      const targetIndex = tasks.findIndex((task) => task.id === targetId)
      const beforeId =
        position === 'before'
          ? targetId
          : targetIndex >= 0 && targetIndex + 1 < tasks.length
            ? (tasks[targetIndex + 1]?.id ?? null)
            : null

      controller.moveTask(sourceId, UNASSIGNED_CATEGORY_ID, beforeId)
      setDropIndicator(null)
      endDrag()
    },
    [controller, endDrag, getDropPosition, tasks]
  )

  const handleDragEnd = useCallback(() => {
    setDropIndicator(null)
    endDrag()
  }, [endDrag])

  return (
    <List
      className={`${styles.sidebar} ${className ?? ''}`}
      items={tasks}
      getItemId={(task) => task.id}
      title={title}
      headerActions={headerActions}
      collapsible={showCollapsibleIcons}
      collapseIcon={showCollapsibleIcons ? <CollapseIcon /> : undefined}
      onCollapse={onCollapse}
      dropIndicator={dropIndicator}
      renderItem={(task, _index, meta) => (
        <div
          onDoubleClick={() => {
            startEditing(task.id)
            onTaskDoubleClick?.(task.id)
          }}
        >
          <ListItem
            id={task.id}
            level={0}
            name={task.name}
            isSelected={selectedTaskIds.has(task.id)}
            isEditing={editingTaskId === task.id}
            isCollapsed={false}
            hasChildren={false}
            dropPosition={meta.dropPosition}
            draggable
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onDragEnd={handleDragEnd}
            onClick={(taskId, event) => {
              selectTask(taskId, event.ctrlKey || event.metaKey)
              onTaskClick?.(taskId)
            }}
            onToggleCollapse={() => undefined}
            onCommitEdit={(taskId, name) => commitEdit(taskId, name)}
            onCancelEdit={(taskId) => {
              if (taskId === editingTaskId) {
                stopEditing()
              }
            }}
          />
        </div>
      )}
    />
  )
}
