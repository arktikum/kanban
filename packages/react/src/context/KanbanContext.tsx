import type { KanbanController } from '@arktikum/kanban-core'
import type { ReactNode } from 'react'

import { createContext, useContext, useMemo } from 'react'

import type { KanbanComponents } from '@/types/components.ts'

export interface KanbanContextValue {
  controller: KanbanController
  components?: KanbanComponents
}

const KanbanContext = createContext<KanbanContextValue | null>(null)

export interface KanbanProviderProps {
  controller: KanbanController
  components?: KanbanComponents
  children: ReactNode
}

export function KanbanProvider({ controller, components, children }: KanbanProviderProps) {
  const value = useMemo(() => ({ controller, components }), [controller, components])

  return <KanbanContext.Provider value={value}>{children}</KanbanContext.Provider>
}

export function useKanbanContext(): KanbanContextValue {
  const context = useContext(KanbanContext)
  if (!context) {
    throw new Error('useKanbanContext must be used within a KanbanProvider')
  }
  return context
}
