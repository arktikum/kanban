import type { CategoryId, ITaskCategory, Task, TaskId } from '@arktikum/kanban-core'
import type { CSSProperties, ReactNode } from 'react'

import { EmptyPlaceholder } from '@arktikum/components-react'
import { useCallback, useRef, useState } from 'react'

import { useKanbanContext, useKanbanDragContext } from '@/context/index.ts'
import { useColumnTasks, useSelection, useTaskEditing } from '@/hooks/index.ts'

import type { CardProps } from './Card.tsx'

import { Card } from './Card.tsx'
import styles from './Column.module.css'
import { ColumnHeader } from './ColumnHeader.tsx'

export interface ColumnProps {
  column: ITaskCategory
  className?: string
  tasks?: readonly Task[]
  onTaskClick?: (taskId: TaskId) => void
  onTaskDoubleClick?: (taskId: TaskId) => void
  onTaskNavigation?: (taskId: TaskId) => void
  /** Called with the new title. When provided, double click on a column title starts an inline rename. */
  onColumnRename?: (columnId: CategoryId, title: string) => void
  /** When provided, a remove button is shown on column hover. */
  onColumnRemove?: (columnId: CategoryId) => void
  renderCard?: (props: CardProps) => ReactNode
}

function getDropBeforeId(container: HTMLElement | null, clientY: number): TaskId | null {
  if (!container) return null

  const cards = container.querySelectorAll<HTMLElement>('[data-card-id]')
  for (const card of cards) {
    const rect = card.getBoundingClientRect()
    if (clientY < rect.top + rect.height / 2) {
      return card.getAttribute('data-card-id') as TaskId | null
    }
  }

  return null
}

export function Column({
  column,
  className,
  tasks: tasksProp,
  onTaskClick,
  onTaskDoubleClick,
  onTaskNavigation,
  onColumnRename,
  onColumnRemove,
  renderCard,
}: ColumnProps) {
  const { controller, components } = useKanbanContext()
  const { draggedTaskId, draggedCardHeight, endDrag } = useKanbanDragContext()
  const columnTasks = useColumnTasks(column.id)
  const tasks = tasksProp ?? columnTasks
  const { selectedTaskIds, selectTask } = useSelection()
  const { editingTaskId, startEditing, stopEditing, commitEdit } = useTaskEditing()
  const [isDragOver, setIsDragOver] = useState(false)
  const [dropBeforeId, setDropBeforeId] = useState<TaskId | null>(null)
  const cardsRef = useRef<HTMLDivElement>(null)
  const CardComp = components?.Card ?? Card
  const isRenameEnabled = onTaskNavigation === undefined

  const handleCardClick = useCallback(
    (taskId: TaskId, e: React.MouseEvent) => {
      selectTask(taskId, e.ctrlKey || e.metaKey)
      onTaskClick?.(taskId)
    },
    [selectTask, onTaskClick]
  )

  const handleCardDoubleClick = useCallback(
    (taskId: TaskId) => {
      if (isRenameEnabled) startEditing(taskId)
      onTaskDoubleClick?.(taskId)
    },
    [isRenameEnabled, startEditing, onTaskDoubleClick]
  )

  const handleCommitEdit = useCallback(
    (taskId: TaskId, name: string) => {
      commitEdit(taskId, name)
    },
    [commitEdit]
  )

  const handleCancelEdit = useCallback(
    (taskId: TaskId) => {
      if (taskId === editingTaskId) {
        stopEditing()
      }
    },
    [editingTaskId, stopEditing]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      const taskId = e.dataTransfer.getData('text/plain')
      if (taskId) {
        const beforeId = getDropBeforeId(cardsRef.current, e.clientY)
        if (taskId !== beforeId) {
          controller.moveTask(taskId, column.id, beforeId)
        }
      }
      setIsDragOver(false)
      setDropBeforeId(null)
      endDrag()
    },
    [controller, column.id, endDrag]
  )

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setIsDragOver(true)
    setDropBeforeId((prev) => {
      const beforeId = getDropBeforeId(cardsRef.current, e.clientY)
      return prev === beforeId ? prev : beforeId
    })
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragOver(false)
      setDropBeforeId(null)
    }
  }, [])

  const draggedIndex = draggedTaskId !== null ? tasks.findIndex((task) => task.id === draggedTaskId) : -1
  const dropIndex = dropBeforeId !== null ? tasks.findIndex((task) => task.id === dropBeforeId) : tasks.length

  const getCardShift = (index: number): 'up' | 'down' | null => {
    if (!isDragOver || draggedCardHeight === null || dropIndex < 0 || draggedIndex === index) {
      return null
    }

    if (draggedIndex === -1) {
      return index >= dropIndex ? 'down' : null
    }

    if (draggedIndex < dropIndex) {
      return index > draggedIndex && index < dropIndex ? 'up' : null
    }

    if (draggedIndex > dropIndex) {
      return index >= dropIndex && index < draggedIndex ? 'down' : null
    }

    return null
  }

  const classNames = [styles.column]
  if (isDragOver) classNames.push(styles.dragOver)
  if (className) classNames.push(className)

  const cardsClassNames = [styles.cards]
  if (isDragOver) cardsClassNames.push(styles.dragActive)

  const dragHeightStyle =
    draggedCardHeight !== null
      ? ({ '--kanban-drag-height': `${draggedCardHeight}px` } as CSSProperties)
      : undefined

  return (
    <div
      className={classNames.join(' ')}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        borderColor: column.color
      }}
    >
      <ColumnHeader
        column={column}
        taskCount={tasks.length}
        onRename={onColumnRename}
        onRemove={onColumnRemove}
      />
      <div
        ref={cardsRef}
        className={cardsClassNames.join(' ')}
        style={dragHeightStyle}
      >
        {tasks.map((task, index) => {
          const props: CardProps = {
            task,
            columnId: column.id,
            isSelected: selectedTaskIds.has(task.id),
            isEditing: editingTaskId === task.id,
            onClick: handleCardClick,
            onDoubleClick: handleCardDoubleClick,
            onNavigation: onTaskNavigation,
            onCommitEdit: handleCommitEdit,
            onCancelEdit: handleCancelEdit,
          }

          const shift = getCardShift(index)
          const wrapperClassNames = [styles.cardWrapper]
          if (draggedIndex === index) {
            wrapperClassNames.push(styles.ghost)
          } else if (shift === 'down') {
            wrapperClassNames.push(styles.shiftedDown)
          } else if (shift === 'up') {
            wrapperClassNames.push(styles.shiftedUp)
          }

          return (
            <div
              key={task.id}
              className={wrapperClassNames.join(' ')}
            >
              {renderCard ? renderCard(props) : <CardComp {...props} />}
            </div>
          )
        })}
        {tasks.length === 0 && <EmptyPlaceholder className={styles.empty}>Drop tasks here</EmptyPlaceholder>}
      </div>
    </div>
  )
}
