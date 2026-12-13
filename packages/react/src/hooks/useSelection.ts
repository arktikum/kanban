import type { TaskId } from '@arktikum/kanban-core'

import { useCallback, useEffect, useReducer, useRef } from 'react'

import { useKanban } from './useKanban.ts'

export interface UseSelectionResult {
  selectedTaskIds: ReadonlySet<TaskId>
  selectTask: (taskId: TaskId, multiSelect?: boolean) => void
  deselectTask: (taskId: TaskId) => void
  clearSelection: () => void
}

/**
 * Subscribe to selection changes and handle Backspace/Delete to remove selected tasks.
 */
export function useSelection(): UseSelectionResult {
  const controller = useKanban()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)
  const selectedRef = useRef<ReadonlySet<TaskId>>(new Set())

  useEffect(() => {
    return controller.on('selection:changed', () => {
      selectedRef.current = controller.getSelectedTaskIds()
      forceUpdate()
    })
  }, [controller])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedRef.current.size === 0) return
      if (e.key !== 'Backspace' && e.key !== 'Delete') return

      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return

      e.preventDefault()
      controller.removeTasks([...selectedRef.current])
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [controller])

  const selectTask = useCallback(
    (taskId: TaskId, multiSelect = false) => {
      controller.selectTask(taskId, multiSelect)
    },
    [controller]
  )

  const deselectTask = useCallback(
    (taskId: TaskId) => {
      controller.deselectTask(taskId)
    },
    [controller]
  )

  const clearSelection = useCallback(() => {
    controller.clearSelection()
  }, [controller])

  return {
    selectedTaskIds: controller.getSelectedTaskIds(),
    selectTask,
    deselectTask,
    clearSelection,
  }
}
