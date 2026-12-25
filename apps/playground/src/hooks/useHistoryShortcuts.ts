import type { IHistory } from '@arktikum/kanban-core'

import { useEffect } from 'react'

function isTextField(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.matches('input, textarea') || target.isContentEditable)
}

/**
 * Undo: Ctrl/Cmd+Z. Redo: Ctrl/Cmd+Shift+Z or Ctrl+Y.
 */
export function useHistoryShortcuts(history: IHistory): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Text fields keep the browser's own undo.
      if (!(e.ctrlKey || e.metaKey) || e.altKey || isTextField(e.target)) return

      const key = e.key.toLowerCase()
      const isRedo = (key === 'z' && e.shiftKey) || (key === 'y' && e.ctrlKey)
      if (!isRedo && key !== 'z') return

      e.preventDefault()
      if (isRedo) history.forward()
      else history.back()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [history])
}
