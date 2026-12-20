import type { ReactNode } from 'react'

import { createContext, useContext, useMemo } from 'react'

import type { UseSidebarCollapseResult } from '@/hooks/useSidebarCollapse.ts'

import { useSidebarCollapse } from '@/hooks/useSidebarCollapse.ts'

export interface SidebarCollapseContextValue extends UseSidebarCollapseResult {
  collapsible: boolean
}

const SidebarCollapseCtx = createContext<SidebarCollapseContextValue | null>(null)

export interface SidebarCollapseProviderProps {
  collapsible?: boolean
  defaultCollapsed?: boolean
  children: ReactNode
}

export function SidebarCollapseProvider({
  collapsible = true,
  defaultCollapsed = false,
  children,
}: SidebarCollapseProviderProps) {
  const state = useSidebarCollapse({ defaultCollapsed })
  const value = useMemo<SidebarCollapseContextValue>(
    () => ({ ...state, collapsible }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.collapsed, state.toggle, state.expand, state.collapse, state.setCollapsed, collapsible]
  )

  return <SidebarCollapseCtx.Provider value={value}>{children}</SidebarCollapseCtx.Provider>
}

export function useSidebarCollapseContext(): SidebarCollapseContextValue | null {
  return useContext(SidebarCollapseCtx)
}
