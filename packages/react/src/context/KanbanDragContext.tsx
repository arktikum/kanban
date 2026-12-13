import type { TaskId } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'

export interface KanbanDragContextValue {
  draggedTaskId: TaskId | null
  draggedCardHeight: number | null
  startDrag: (taskId: TaskId, height: number) => void
  endDrag: () => void
}

const KanbanDragContext = createContext<KanbanDragContextValue | null>(null)

export interface KanbanDragProviderProps {
  children: ReactNode
}

export function KanbanDragProvider({ children }: KanbanDragProviderProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<TaskId | null>(null)
  const [draggedCardHeight, setDraggedCardHeight] = useState<number | null>(null)

  const startDrag = useCallback((taskId: TaskId, height: number) => {
    setDraggedTaskId(taskId)
    setDraggedCardHeight(height)
  }, [])

  const endDrag = useCallback(() => {
    setDraggedTaskId(null)
    setDraggedCardHeight(null)
  }, [])

  const value = useMemo(
    () => ({ draggedTaskId, draggedCardHeight, startDrag, endDrag }),
    [draggedTaskId, draggedCardHeight, startDrag, endDrag]
  )

  return <KanbanDragContext.Provider value={value}>{children}</KanbanDragContext.Provider>
}

export function useKanbanDragContext(): KanbanDragContextValue {
  const context = useContext(KanbanDragContext)
  if (!context) {
    throw new Error('useKanbanDragContext must be used within a KanbanDragProvider')
  }
  return context
}
