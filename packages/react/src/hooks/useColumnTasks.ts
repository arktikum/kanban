import type { CategoryId, Task } from '@arktikum/kanban-core'

import { useEffect, useReducer } from 'react'

import { useKanban } from './useKanban.ts'

/**
 * Subscribe to the task list of a single column.
 */
export function useColumnTasks(columnId: CategoryId): readonly Task[] {
  const controller = useKanban()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    const unsubColumns = controller.on('columns:changed', forceUpdate)
    const unsubTasks = controller.on('tasks:updated', forceUpdate)
    return () => {
      unsubColumns()
      unsubTasks()
    }
  }, [controller])

  return controller.getColumnTasks(columnId)
}
