import type { ITag, TagId } from '@arktikum/kanban-core'
import type { CSSProperties } from 'react'

import { useKanban } from '@/hooks/index.ts'

import styles from './CardTags.module.css'

const MAX_VISIBLE_TAGS = 2

export interface CardTagsProps {
  tagIds: readonly TagId[]
}

export function CardTags({ tagIds }: CardTagsProps) {
  const controller = useKanban()
  const tags = [...new Set(tagIds)]
    .map((tagId) => controller.getTag(tagId))
    .filter((tag): tag is ITag => tag !== undefined)

  if (tags.length === 0) return null

  const hiddenTags = tags.slice(MAX_VISIBLE_TAGS)

  return (
    <div className={styles.tags}>
      {tags.slice(0, MAX_VISIBLE_TAGS).map((tag) => (
        <span
          key={tag.id}
          className={styles.tag}
          style={{ '--kanban-tag-color': tag.color } as CSSProperties}
          title={String(tag.id)}
        >
          {tag.id}
        </span>
      ))}
      {hiddenTags.length > 0 && (
        <span
          className={styles.more}
          title={hiddenTags.map((tag) => tag.id).join(', ')}
        >
          +{hiddenTags.length} more
        </span>
      )}
    </div>
  )
}
