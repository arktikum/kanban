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
import { createKanban, TaskStore } from '@arktikum/kanban-core'
import { Kanban } from '@arktikum/kanban-react'
import '@arktikum/kanban-react/styles.css'

const taskStore = new TaskStore()
const kanban = createKanban({ taskStore })

kanban.addTask({ id: 't1', name: 'Design' }, 'todo')

export function App() {
  return (
    <Kanban
      controller={kanban}
      taskStore={taskStore}
    >
      <Kanban.Board />
    </Kanban>
  )
}
```

The board ships with `To Do`, `In Progress`, and `Done` columns by default. Provide your
own columns via `createKanban({ columns })`.

## Composable and themeable

```tsx
<Kanban
  controller={kanban}
  taskStore={taskStore}
  components={{ Column: MyColumn }}
>
  <Kanban.Board />
</Kanban>
```

Every section (`Board`, `Column`, `Card`) can be replaced through `components`, and
`Board`/`Column` additionally accept `renderColumn`/`renderCard` render props for
per-item customization. Colors and spacing are driven by CSS variables defined on the
`.evk-kanban` scope; override them in your own stylesheet or use the bundled dark theme
by setting `data-theme="dark"` on an ancestor.

## Development

```bash
pnpm install
pnpm build
pnpm test
pnpm lint
pnpm dev
```
