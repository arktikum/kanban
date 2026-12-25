import type { CategoryId, ITaskCategory } from '@arktikum/kanban-core'
import type { CSSProperties } from 'react'

import { IconButton } from '@arktikum/components-react'
import { useRef, useState } from 'react'

import styles from './ColumnHeader.module.css'
import { RemoveIcon } from './RemoveIcon.tsx'

interface ColumnHeaderProps {
  column: ITaskCategory
  taskCount: number
  onRename?: (columnId: CategoryId, title: string) => void
  onRemove?: (columnId: CategoryId) => void
}

export function ColumnHeader({ column, taskCount, onRename, onRemove }: ColumnHeaderProps) {
  const [isEditing, setIsEditing] = useState(false)
  const isCancelledRef = useRef(false)

  const startEditing = () => {
    isCancelledRef.current = false
    setIsEditing(true)
  }

  // Enter and Escape only blur the input, so every edit ends exactly once in handleBlur.
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' && e.key !== 'Escape') return
    e.preventDefault()
    isCancelledRef.current = e.key === 'Escape'
    e.currentTarget.blur()
  }

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const title = e.target.value.trim()
    setIsEditing(false)
    if (!isCancelledRef.current && title && title !== column.title) {
      onRename?.(column.id, title)
    }
  }

  return (
    <div className={styles.header}>
      <span
        className={styles.marker}
        style={{ '--kanban-column-color': column.color } as CSSProperties}
      />
      {isEditing ? (
        <input
          className={styles.titleInput}
          defaultValue={column.title}
          aria-label="Column title"
          autoFocus
          onFocus={(e) => e.target.select()}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
      ) : (
        <div className={styles.heading}>
          <span
            className={styles.title}
            title={column.title}
            onDoubleClick={onRename && startEditing}
          >
            {column.title}
          </span>
          <span className={styles.count}>{` · ${taskCount}`}</span>
        </div>
      )}
      {onRemove && (
        <IconButton
          className={styles.removeButton}
          aria-label={`Remove column ${column.title}`}
          title="Remove column"
          onClick={() => onRemove(column.id)}
        >
          <RemoveIcon />
        </IconButton>
      )}
    </div>
  )
}
