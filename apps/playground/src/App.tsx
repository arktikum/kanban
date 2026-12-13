import { createKanban, TaskStore } from '@arktikum/kanban-core'
import { Kanban } from '@arktikum/kanban-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import styles from './App.module.css'
import { generateMockTasks, MOCK_CATEGORIES } from './data/mockData.ts'

import '@arktikum/kanban-react/styles.css'

export function App() {
  const [sampleSize, setSampleSize] = useState(20)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const { kanban, taskStore } = useMemo(() => {
    const taskStore = new TaskStore()
    const kanban = createKanban({ taskStore, columns: MOCK_CATEGORIES })

    for (const { input, columnId } of generateMockTasks(sampleSize)) {
      kanban.addTask(input, columnId)
    }

    return { kanban, taskStore }
  }, [sampleSize])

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

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>Arktikum Kanban</h1>
        <div className={styles.controls}>
          <label>
            Tasks
            <select
              value={sampleSize}
              onChange={(e) => setSampleSize(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
          <button onClick={addTask}>Add task</button>
          <button onClick={toggleTheme}>{theme === 'light' ? 'Dark' : 'Light'}</button>
        </div>
      </header>

      <div className={styles.kanbanWrapper}>
        <Kanban
          controller={kanban}
          taskStore={taskStore}
        >
          <Kanban.Board />
        </Kanban>
      </div>
    </div>
  )
}
