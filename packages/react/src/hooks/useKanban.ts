import type { KanbanController } from '@arktikum/kanban-core'

import { useKanbanContext } from '@/context/index.ts'

export function useKanban(): KanbanController {
  const { controller } = useKanbanContext()
  return controller
}
