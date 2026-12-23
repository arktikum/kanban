<div align="center">

# Arktikum Kanban

**Headless, zero-dependency Kanban board engine with a composable React UI.**

[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)

</div>

---

## Packages

| Package                                      | Description                             |
| -------------------------------------------- | --------------------------------------- |
| [`@arktikum/kanban-core`](./packages/core)   | Headless engine — no DOM, no framework. |
| [`@arktikum/kanban-react`](./packages/react) | Composable, themeable React components. |

## Quick start

```bash
pnpm add @arktikum/kanban-core @arktikum/kanban-react
```

```tsx
import { createKanban } from '@arktikum/kanban-core'
import { Kanban } from '@arktikum/kanban-react'
import '@arktikum/kanban-react/styles.css'

const kanban = createKanban()

kanban.addTask({ id: 't1', name: 'Design' }, 'todo')

export function App() {
  return (
    <Kanban controller={kanban}>
      <Kanban.Container>
        <Kanban.Sidebar />
        <Kanban.Board />
      </Kanban.Container>
    </Kanban>
  )
}
```

The board ships with `To Do`, `In Progress`, and `Done` columns by default. Provide your
own columns via `createKanban({ columns })`. Tasks without a category are kept in an
unassigned-task sidebar on the left; drag them into a column to assign them. Omit
`<Kanban.Sidebar />` to hide the sidebar.

## Composable and themeable

```tsx
<Kanban
  controller={kanban}
  components={{ Column: MyColumn }}
>
  <Kanban.Container>
    <Kanban.Sidebar />
    <Kanban.Board />
  </Kanban.Container>
</Kanban>
```

Every section (`Container`, `Board`, `Column`, `Card`, `Sidebar`) can be replaced through `components`, and
`Board`/`Column` additionally accept `renderColumn`/`renderCard` render props for
per-item customization. Colors and spacing are driven by CSS variables defined on the
`.evk-kanban` scope; override them in your own stylesheet or use the bundled dark theme
by setting `data-theme="dark"` on an ancestor.

## Task navigation

Double-clicking a card renames the task. Pass `onTaskNavigation` to `Kanban.Board` to turn
card names into links instead; this disables renaming cards on double click.

```tsx
<Kanban.Board onTaskNavigation={(taskId) => navigate(`/tasks/${taskId}`)} />
```

## Renaming and removing columns

Both are opt-in through `Kanban.Board` props. `onColumnRename` enables inline rename on
double click on a column title, `onColumnRemove` shows a remove button on column hover.

```tsx
<Kanban.Board
  onColumnRename={(columnId, title) => kanban.updateColumn(columnId, { title })}
  onColumnRemove={(columnId) => kanban.removeColumn(columnId)}
/>
```

`removeColumn` moves the tasks of the removed column to the first remaining column.

## Development

```bash
pnpm install
pnpm build
pnpm test
pnpm lint
pnpm dev
```
