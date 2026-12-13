import type { IKanbanColumn } from '@arktikum/kanban-core'

import { useEffect, useReducer } from 'react'

import { useKanban } from './useKanban.ts'

/**
 * Subscribe to column changes and return the current column list.
 */
export function useColumns(): readonly IKanbanColumn[] {
  const controller = useKanban()
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)

  useEffect(() => {
    return controller.on('columns:changed', forceUpdate)
  }, [controller])

  return controller.getColumns()
}
