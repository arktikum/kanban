/**
 * Unique identifier for tags. Also used as the tag's display label.
 */
export type TagId = string | number

/**
 * A board-level tag that tasks can reference by id
 */
export interface ITag {
  readonly id: TagId
  color: string // hex color, e.g. '#8b5cf6'
}
