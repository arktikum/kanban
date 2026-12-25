import type { CategoryId } from '@arktikum/kanban-core'

import { Button, Select } from '@arktikum/components-react'
import {
  Body,
  Favicon,
  FloatingToolbar,
  FloatingToolbarDivider,
  FloatingToolbarField,
  FloatingToolbarSection,
  Header,
  Layout,
} from '@arktikum/components-site'
import { bindHistory, createKanban } from '@arktikum/kanban-core'
import { Kanban } from '@arktikum/kanban-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { generateMockTasks, MOCK_CATEGORIES, MOCK_TAGS } from './data/mockData.ts'
import { useHistoryShortcuts } from './hooks/useHistoryShortcuts.ts'

import '@arktikum/components-react/styles.css'
import '@arktikum/components-site/styles.css'
import '@arktikum/kanban-react/styles.css'

export function App() {
  const [sampleSize, setSampleSize] = useState(20)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const { kanban, history } = useMemo(() => {
    const kanban = createKanban({ columns: MOCK_CATEGORIES, tags: MOCK_TAGS })

    for (const { input, columnId } of generateMockTasks(sampleSize)) {
      kanban.addTask(input, columnId)
    }

    // Bound after the mock tasks are added, so undo doesn't remove them.
    return { kanban, history: bindHistory(kanban) }
  }, [sampleSize])

  useHistoryShortcuts(history)

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const addTask = useCallback(() => {
    const index = kanban.taskCount + 1
    const startDate = new Date()
    kanban.addTask(
      {
        name: `Task ${index}`,
        startDate,
        endDate: new Date(startDate.getTime() + 24 * 60 * 60 * 1000),
        progress: 0,
      },
      'todo'
    )
  }, [kanban])

  const renameColumn = useCallback(
    (columnId: CategoryId, title: string) => {
      kanban.updateColumn(columnId, { title })
    },
    [kanban]
  )

  const removeColumn = useCallback(
    (columnId: CategoryId) => {
      kanban.removeColumn(columnId)
    },
    [kanban]
  )

  return (
    <Layout>
      <Favicon />
      <Header title="Arktikum Kanban" />
      <Body>
        <Kanban controller={kanban}>
          <Kanban.Container>
            <Kanban.Sidebar />
            <Kanban.Board
              onColumnRename={renameColumn}
              onColumnRemove={removeColumn}
            />
          </Kanban.Container>
        </Kanban>
        <FloatingToolbar>
          <FloatingToolbarSection>
            <FloatingToolbarField label="Tasks">
              <Select
                value={sampleSize}
                onChange={(event) => setSampleSize(Number(event.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </Select>
            </FloatingToolbarField>
            <FloatingToolbarDivider />
            <Button onClick={() => history.back()}>Undo</Button>
            <Button onClick={() => history.forward()}>Redo</Button>
            <Button onClick={addTask}>Add task</Button>
            <Button onClick={toggleTheme}>{theme === 'light' ? 'Dark' : 'Light'}</Button>
          </FloatingToolbarSection>
        </FloatingToolbar>
      </Body>
    </Layout>
  )
}
