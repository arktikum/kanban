/**
 * Task type definitions for the Kanban board library.
 * The task model is intentionally shared with the Gantt project model.
 */

import type { CategoryId } from './category.ts'
import type { TagId } from './tag.ts'

/**
 * Unique identifier for tasks
 */
export type TaskId = string | number

/**
 * Base properties every task must have
 */
export interface ITaskBase {
  readonly id: TaskId
  name: string
  categoryId?: CategoryId
  tags?: readonly TagId[]
}

/**
 * Hierarchical structure capability
 */
export interface ITaskHierarchy {
  parentId: TaskId | null
}

/**
 * Standard task with duration
 */
export interface ITaskStandard extends ITaskBase, ITaskHierarchy {
  readonly type: 'task'
  progress: number // 0-100
  finished: boolean
  startDate: Date
  endDate: Date
}

/**
 * Summary/parent task that rolls up dates from children
 */
export interface ITaskSummary extends ITaskBase, ITaskHierarchy {
  readonly type: 'summary'
}

/**
 * Milestone - a point-in-time marker with no duration
 */
export interface ITaskMilestone extends ITaskBase {
  readonly type: 'milestone'
  date: Date
  parentId: TaskId | null
}

/**
 * Union type for all task variants
 */
export type Task = ITaskStandard | ITaskSummary | ITaskMilestone

/**
 * Task type discriminator
 */
export type TaskType = Task['type']

/**
 * Input format for creating/updating tasks - flexible with defaults
 */
export interface ITaskInput {
  id?: TaskId
  name: string
  type?: TaskType
  startDate?: Date | string | number
  endDate?: Date | string | number
  duration?: number // alternative to endDate (in days)
  progress?: number
  finished?: boolean
  parentId?: TaskId | null
  tags?: readonly TagId[]
}

export interface ITaskInitial extends ITaskInput {
  lexoRank?: string
  categoryId?: CategoryId
}

export type ITaskUpdate = {
  name?: string
  startDate?: Date | string | number
  endDate?: Date | string | number
  duration?: number
  progress?: number
  finished?: boolean
  categoryId?: CategoryId | null
  tags?: readonly TagId[]
}
