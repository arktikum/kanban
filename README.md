<div align="center">

<h1><img src="assets/logo.svg" width="40" height="40" align="absmiddle" alt=""> Arktikum Kanban</h1>

### Just the board.

Drag and drop, inline editing, light and dark themes.<br>
Ready to use in React, or headless for everything else.

**No third-party dependencies · TypeScript · MIT**

[![@arktikum/kanban-core](https://img.shields.io/npm/v/%40arktikum%2Fkanban-core?style=flat-square&label=%40arktikum%2Fkanban-core&color=6366f1)](https://www.npmjs.com/package/@arktikum/kanban-core)
[![@arktikum/kanban-react](https://img.shields.io/npm/v/%40arktikum%2Fkanban-react?style=flat-square&label=%40arktikum%2Fkanban-react&color=6366f1)](https://www.npmjs.com/package/@arktikum/kanban-react)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/arktikum/kanban?style=flat-square&color=6366f1)](https://github.com/arktikum/kanban)

**[Live demo](https://arktikum.github.io/kanban/)** · [Quick start](#quick-start) · [Make it yours](#make-it-yours) · [Report a bug](https://github.com/arktikum/kanban/issues)

<img src="assets/kanban.png" width="100%" alt="Arktikum Kanban board in the dark theme with To Do, In Progress and Done columns">

</div>

## Just the board

You need a board in your app, not a project management suite. Arktikum Kanban gives you the board and leaves the rest to you: your data, your backend, your design.

🪶 **Light.** 9 KB of JavaScript, gzipped, for the engine and the React UI together. React itself is not included.

🎨 **Yours to restyle.** Change the colors with CSS variables, or replace the cards, columns and sidebar with your own components.

🧠 **Works without React.** The engine knows nothing about the DOM. Use it with Vue, Svelte or plain JavaScript.

📅 **Ready for a timeline.** Tasks have dates and progress, like in [Arktikum Gantt](https://github.com/arktikum/gantt), so one project can have both views.

It runs in a real product: the Kanban view of [Arktikum for Obsidian](https://github.com/arktikum/arktikum).

---

## Quick start

```bash
npm install @arktikum/kanban-core @arktikum/kanban-react @arktikum/components-react
```

```tsx
import { createKanban } from '@arktikum/kanban-core'
import { Kanban } from '@arktikum/kanban-react'
import '@arktikum/kanban-react/styles.css'

const kanban = createKanban()

kanban.addTask({ id: 'design', name: 'Design the homepage' }, 'todo')
kanban.addTask({ id: 'copy', name: 'Write the copy', progress: 60 }, 'in-progress')

export function App() {
  return (
    <Kanban controller={kanban}>
      <Kanban.Container>
        <Kanban.Board />
      </Kanban.Container>
    </Kanban>
  )
}
```

You get three columns: To Do, In Progress and Done. Use strings for task ids.

### Save changes

Listen to events and send them to your backend:

```ts
kanban.on('tasks:moved', ({ taskId, columnId, index }) => {
  saveTask(taskId, { columnId, index })
})
```

## Make it yours

**Columns.** Pass your own:

```ts
const kanban = createKanban({
  columns: [
    { id: 'ideas', title: 'Ideas', color: '#8b5cf6' },
    { id: 'shipped', title: 'Shipped', color: '#10b981' },
  ],
})
```

**Tags.** Define them on the board and reference them by id. A card shows the first two, then `+2 more`:

```ts
const kanban = createKanban({
  tags: [
    { id: 'Bug', color: '#ef4444' },
    { id: 'Design', color: '#ec4899' },
  ],
})

kanban.addTask({ id: 'login', name: 'Fix the login form', tags: ['Bug', 'Design'] })
```

**Theme.** Set `data-theme="dark"` on any parent element, or override the variables:

```css
.evk-kanban {
  --kanban-column-width: 320px;
  --kanban-radius: 12px;
}
```

<details>
<summary><b>Rename and remove columns</b></summary>

Both are off until you pass a handler. A double click on the title starts renaming, and the remove button appears on hover.

```tsx
<Kanban.Board
  onColumnRename={(columnId, title) => kanban.updateColumn(columnId, { title })}
  onColumnRemove={(columnId) => kanban.removeColumn(columnId)}
/>
```

`removeColumn` moves the tasks to the first remaining column.

</details>

<details>
<summary><b>Open a task on click</b></summary>

With `onTaskNavigation`, task names become links. This turns off renaming tasks by double click. `Kanban.Sidebar` accepts it too.

```tsx
<Kanban.Board onTaskNavigation={(taskId) => navigate(`/tasks/${taskId}`)} />
```

</details>

<details>
<summary><b>Sidebar for unassigned tasks</b></summary>

Add a column with the id `UNASSIGNED_CATEGORY_ID`. The board hides it, and the sidebar shows its tasks.

```tsx
import { createKanban, DEFAULT_KANBAN_COLUMNS, UNASSIGNED_CATEGORY_ID } from '@arktikum/kanban-core'

const kanban = createKanban({
  columns: [...DEFAULT_KANBAN_COLUMNS, { id: UNASSIGNED_CATEGORY_ID, title: 'Unassigned', color: '#64748b' }],
})

kanban.addTask({ id: 'video', name: 'Record a video' }, UNASSIGNED_CATEGORY_ID)
```

Then put `<Kanban.Sidebar />` before `<Kanban.Board />`.

</details>

<details>
<summary><b>Your own components</b></summary>

Replace `Container`, `Board`, `Column`, `Card` or `Sidebar`:

```tsx
<Kanban controller={kanban} components={{ Card: MyCard }}>
```

The built-in card starts the drag itself. In your own card, call `startDrag` and `endDrag` from `useKanbanDragContext()`, and put the task id into `dataTransfer` as `text/plain`.

</details>

## Packages

| Package | What it is |
|---|---|
| [`@arktikum/kanban-core`](packages/core) | The headless engine: tasks, columns, order, selection and events |
| [`@arktikum/kanban-react`](packages/react) | The React components |

## Development

```bash
pnpm install
pnpm build
pnpm test
pnpm dev
```

## License

[MIT](LICENSE)
