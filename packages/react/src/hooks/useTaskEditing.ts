import type { TaskId } from '@arktikum/kanban-core'

import { useCallback, useEffect, useReducer } from 'react'

import { useKanban } from './useKanban.ts'

export interface UseTaskEditingResult {
  editingTaskId: TaskId | null
  startEditing: (taskId: TaskId) => void
  stopEditing: () => void
  commitEdit: (taskId: TaskId, name: string) => void
}

/**
 * Subscribe to inline editing state on the controller.
 */
export function useTaskEditing(): UseTaskEditingResult {
  const controller = useKanban()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    const unsubStarted = controller.on('editing:started', forceUpdate)
    const unsubStopped = controller.on('editing:stopped', forceUpdate)
    return () => {
      unsubStarted()
      unsubStopped()
    }
  }, [controller])

  const startEditing = useCallback(
    (taskId: TaskId) => {
      controller.startEditing(taskId)
    },
    [controller]
  )

  const stopEditing = useCallback(() => {
    controller.stopEditing()
  }, [controller])

  const commitEdit = useCallback(
    (taskId: TaskId, name: string) => {
      controller.updateTask(taskId, { name })
      controller.stopEditing()
    },
    [controller]
  )

  return {
    editingTaskId: controller.editingTaskId,
    startEditing,
    stopEditing,
    commitEdit,
  }
}
