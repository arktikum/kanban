import { useCallback, useState } from 'react'

export interface UseSidebarCollapseOptions {
  defaultCollapsed?: boolean
}

export interface UseSidebarCollapseResult {
  collapsed: boolean
  toggle: () => void
  expand: () => void
  collapse: () => void
  setCollapsed: (collapsed: boolean) => void
}

/**
 * Reusable state handling for the collapsible sidebar.
 */
export function useSidebarCollapse(options: UseSidebarCollapseOptions = {}): UseSidebarCollapseResult {
  const [collapsed, setCollapsed] = useState(options.defaultCollapsed ?? false)

  const toggle = useCallback(() => setCollapsed((previous) => !previous), [])
  const expand = useCallback(() => setCollapsed(false), [])
  const collapse = useCallback(() => setCollapsed(true), [])
  const set = useCallback((value: boolean) => setCollapsed(value), [])

  return { collapsed, toggle, expand, collapse, setCollapsed: set }
}
