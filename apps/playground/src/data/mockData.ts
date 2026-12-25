import type { CategoryId, ITag, ITaskCategory, ITaskInput, TagId } from '@arktikum/kanban-core'

import { UNASSIGNED_CATEGORY_ID } from '@arktikum/kanban-core'

export const MOCK_CATEGORIES: ITaskCategory[] = [
  { id: 'todo', title: 'To Do', color: '#8b8b8b' },
  { id: 'in-progress', title: 'In Progress', color: '#8b5cf6' },
  { id: 'done', title: 'Done', color: '#10b981' },
  { id: UNASSIGNED_CATEGORY_ID, title: 'Unassigned', color: '#64748b' },
]

export const MOCK_TAGS: ITag[] = [
  { id: 'Feature', color: '#3b82f6' },
  { id: 'Bug', color: '#ef4444' },
  { id: 'Design system', color: '#ec4899' },
  { id: 'User research', color: '#f59e0b' },
]

const SCROLLABLE_COLUMN_ID: CategoryId = 'todo'
const OTHER_COLUMN_IDS: CategoryId[] = ['in-progress', 'done']
const SCROLLABLE_COLUMN_TASK_COUNT = 25
const LONG_TASK_EVERY = 4
const PROGRESS_PROBABILITY = 0.35 // ~35% of tasks get a progress value
const UNASSIGNED_TASK_EVERY = 20 // ~35% of generated tasks stay unassigned (7 out of 20)
const UNASSIGNED_TASK_COUNT = 7
// Tags per task, repeated over the task list: 50% get 1-2 tags, 10% get 3-4, the rest none
const TAG_COUNTS = [1, 0, 2, 3, 0, 1, 0, 2, 1, 0, 0, 2, 4, 0, 1, 1, 0, 2, 0, 1]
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

function getProgress(index: number): number {
  if (Math.random() >= PROGRESS_PROBABILITY) return 0
  return (index * 7) % 101
}

function getTags(index: number): TagId[] | undefined {
  const count = TAG_COUNTS[index % TAG_COUNTS.length]!
  if (count === 0) return undefined
  return Array.from({ length: count }, (_, offset) => MOCK_TAGS[(index + offset) % MOCK_TAGS.length]!.id)
}

export interface MockTask {
  input: ITaskInput
  columnId: CategoryId
}

export function generateMockTasks(size: number): MockTask[] {
  const now = Date.now()
  const tasks: MockTask[] = []

  const pushTask = (index: number, columnId: CategoryId) => {
    const startDate = new Date(now + index * HOUR)
    tasks.push({
      input: {
        id: `task_${index + 1}`,
        name: getTaskName(index),
        startDate,
        endDate: new Date(startDate.getTime() + DAY),
        progress: getProgress(index),
        tags: getTags(index),
      },
      columnId,
    })
  }

  for (let index = 0; index < SCROLLABLE_COLUMN_TASK_COUNT; index++) {
    pushTask(index, SCROLLABLE_COLUMN_ID)
  }

  for (let index = 0; index < size; index++) {
    const offset = SCROLLABLE_COLUMN_TASK_COUNT + index
    const columnId: CategoryId =
      index % UNASSIGNED_TASK_EVERY < UNASSIGNED_TASK_COUNT
        ? UNASSIGNED_CATEGORY_ID
        : (OTHER_COLUMN_IDS[index % OTHER_COLUMN_IDS.length] ?? OTHER_COLUMN_IDS[0]!)
    pushTask(offset, columnId)
  }

  return tasks
}
