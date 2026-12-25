import type { CategoryId, Task, TaskId } from '@arktikum/kanban-core'

import { memo, useCallback, useEffect, useRef, useState } from 'react'

import { useKanbanDragContext } from '@/context/index.ts'

import styles from './Card.module.css'
import { CardTags } from './CardTags.tsx'

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

function formatDate(date: Date): string {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`
}

export interface CardProps {
  task: Task
  columnId: CategoryId
  isSelected: boolean
  isEditing: boolean
  onClick: (taskId: TaskId, e: React.MouseEvent) => void
  onDoubleClick: (taskId: TaskId) => void
  onNavigation?: (taskId: TaskId) => void
  onCommitEdit: (taskId: TaskId, name: string) => void
  onCancelEdit: (taskId: TaskId) => void
  onDragStart?: (taskId: TaskId, e: React.DragEvent<HTMLDivElement>) => void
  onDragEnd?: () => void
}

export const Card = memo(function Card({
  task,
  columnId,
  isSelected,
  isEditing,
  onClick,
  onDoubleClick,
  onNavigation,
  onCommitEdit,
  onCancelEdit,
  onDragStart,
  onDragEnd,
}: CardProps) {
  const { startDrag, endDrag } = useKanbanDragContext()
  const inputRef = useRef<HTMLInputElement>(null)
  const dragImageRef = useRef<HTMLElement | null>(null)
  const startDragTimerRef = useRef<number | undefined>(undefined)
  const [editValue, setEditValue] = useState(task.name)

  useEffect(() => {
    if (isEditing) {
      setEditValue(task.name)
      requestAnimationFrame(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      })
    }
  }, [isEditing, task.name])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        onCommitEdit(task.id, (e.target as HTMLInputElement).value)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onCancelEdit(task.id)
      }
    },
    [task.id, onCommitEdit, onCancelEdit]
  )

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      onCommitEdit(task.id, e.target.value)
    },
    [task.id, onCommitEdit]
  )

  const handleNameClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      onNavigation?.(task.id)
    },
    [task.id, onNavigation]
  )

  const handleNameKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        onNavigation?.(task.id)
      }
    },
    [task.id, onNavigation]
  )

  const removeDragImage = useCallback(() => {
    if (dragImageRef.current) {
      dragImageRef.current.remove()
      dragImageRef.current = null
    }
  }, [])

  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', String(task.id))

      const source = e.currentTarget
      const rect = source.getBoundingClientRect()

      // startDrag hides the card. Older Chromium cancels the drag if the card is hidden during dragstart.
      startDragTimerRef.current = window.setTimeout(() => startDrag(task.id, rect.height))

      const clone = source.cloneNode(true) as HTMLElement
      clone.style.position = 'fixed'
      clone.style.top = '-9999px'
      clone.style.left = '-9999px'
      clone.style.width = `${rect.width}px`
      clone.style.pointerEvents = 'none'
      const scope = source.closest('.evk-kanban') ?? document.body
      scope.appendChild(clone)
      dragImageRef.current = clone
      e.dataTransfer.setDragImage(clone, e.clientX - rect.left, e.clientY - rect.top)

      window.addEventListener('dragend', removeDragImage, { once: true })

      onDragStart?.(task.id, e)
    },
    [task.id, onDragStart, startDrag, removeDragImage]
  )

  const handleDragEnd = useCallback(() => {
    window.clearTimeout(startDragTimerRef.current)
    removeDragImage()
    endDrag()
    onDragEnd?.()
  }, [removeDragImage, endDrag, onDragEnd])

  const classNames = [styles.card]
  if (isSelected) classNames.push(styles.selected)

  return (
    <div
      className={classNames.join(' ')}
      draggable={!isEditing}
      data-card-id={String(task.id)}
      data-column-id={String(columnId)}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={(e) => onClick(task.id, e)}
      onDoubleClick={() => onDoubleClick(task.id)}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          className={styles.editInput}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
      ) : onNavigation ? (
        <span
          className={`${styles.name} ${styles.nameLink}`}
          role="link"
          tabIndex={0}
          onClick={handleNameClick}
          onKeyDown={handleNameKeyDown}
        >
          {task.name}
        </span>
      ) : (
        <span className={styles.name}>{task.name}</span>
      )}

      {task.tags && <CardTags tagIds={task.tags} />}

      {task.type === 'task' && (
        <div className={styles.footer}>
          {task.progress > 0 && (
            <div
              className={styles.progress}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={task.progress}
            >
              <div className={styles.progressFill} style={{ width: `${task.progress}%` }} />
            </div>
          )}
          <div className={styles.dates}>
            <span>{formatDate(task.startDate)}</span>
            <span>{formatDate(task.endDate)}</span>
          </div>
        </div>
      )}

      {task.type === 'milestone' && (
        <div className={styles.footer}>
          <div className={styles.dates}>
            <span>{formatDate(task.date)}</span>
          </div>
        </div>
      )}
    </div>
  )
})
