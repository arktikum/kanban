import type { ColumnId, IKanbanColumn, ITaskInput } from '@arktikum/kanban-core'

export const MOCK_COLUMNS: IKanbanColumn[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
]

const SCROLLABLE_COLUMN_ID: ColumnId = 'todo'
const OTHER_COLUMN_IDS: ColumnId[] = ['in-progress', 'done']
const SCROLLABLE_COLUMN_TASK_COUNT = 25
const LONG_TASK_EVERY = 4
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const TASK_NAMES = [
  'Design landing page',
  'Update documentation',
  'Fix login bug',
  'Review pull request',
  'Write unit tests',
  'Refactor task store',
  'Prepare release notes',
  'Set up CI pipeline',
  'Research competitors',
  'Create wireframes',
  'Improve accessibility',
  'Optimize bundle size',
  'Plan sprint 42',
  'Interview users',
  'Update dependencies',
]

const LONG_TASK_NAMES = [
  'Implement drag and drop ordering for kanban cards with a visual drop indicator',
  'Refactor column layout to support full-height columns and independent card scrolling',
  'Investigate virtualization options for rendering thousands of tasks without jank',
  'Update onboarding flow and add analytics events to track user activation',
  'Coordinate with design and product on the new board interaction patterns',
]

function getTaskName(index: number): string {
  if (index % LONG_TASK_EVERY === 0) {
    return LONG_TASK_NAMES[Math.floor(index / LONG_TASK_EVERY) % LONG_TASK_NAMES.length]!
  }
  return TASK_NAMES[index % TASK_NAMES.length]!
}

export interface MockTask {
  input: ITaskInput
  columnId: ColumnId
}

export function generateMockTasks(size: number): MockTask[] {
  const now = Date.now()
  const tasks: MockTask[] = []

  const pushTask = (index: number, columnId: ColumnId) => {
    const startDate = new Date(now + index * HOUR)
    tasks.push({
      input: {
        id: `task_${index + 1}`,
        name: getTaskName(index),
        startDate,
        endDate: new Date(startDate.getTime() + DAY),
        progress: (index * 7) % 101,
      },
      columnId,
    })
  }

  for (let index = 0; index < SCROLLABLE_COLUMN_TASK_COUNT; index++) {
    pushTask(index, SCROLLABLE_COLUMN_ID)
  }

  for (let index = 0; index < size; index++) {
    const offset = SCROLLABLE_COLUMN_TASK_COUNT + index
    const columnId = OTHER_COLUMN_IDS[index % OTHER_COLUMN_IDS.length] ?? OTHER_COLUMN_IDS[0]!
    pushTask(offset, columnId)
  }

  return tasks
}
