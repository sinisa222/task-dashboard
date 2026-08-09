# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start              # Dev server on port 3000
npm start:hydrated     # Dev server with sample data pre-loaded
npm test               # Run all tests (Vitest)
npm run build          # Production build
npm run build:hydrated # Production build with sample data
```

To run a single test file:
```bash
npx vitest run src/features/tasks/components/TaskItem.test.jsx
```

## Architecture

### Context Provider Stack

Providers nest in this order in `App.jsx`:
```
TaskProvider → TagProvider → ListProvider → HermesAgentProvider
```

`TagContext` depends on `TaskContext` (`useTaskContext` is called inside `TagProvider`) — `TagProvider` must always be a child of `TaskProvider`. When tags are edited or deleted, `TagContext` calls back into `TaskContext` methods (`updateTasksWithEditedTag`, `updateTasksWithDeletedTag`) to keep tasks in sync.

`ListContext` uses AND logic for filters: a task must match every filter rule (by tag or completion status) to appear in a list.

### Data Hydration

Controlled by the `VITE_ENABLE_DATA_HYDRATION` env var. All three contexts check `DataHydrationService.shouldHydrate()` during their `useState` initializer. Sample data lives in `src/data/initialData.json`. The default list (`id: 'default'`) cannot be deleted.

### Feature Structure

Each feature under `src/features/` is self-contained:
- `tasks/` — `TaskItem`, `TaskList`, `GlobalTaskForm`
- `lists/` — `TaskBoard` (orchestrates all lists), `TaskListConfig` (filter editor), `ListAddTask` (pre-fills tags from the list's filters)
- `tags/` — `TagManager` (modal, opened from `TaskBoard`)
- `hermes/` — standalone AI comparison tab; `HermesAgentContext` drives state, `claudeService` / `ollamaService` call their respective APIs, experience log persisted to `localStorage`

`TaskBoard` is the main coordinator for the task tab: it owns the list-edit, tag-manager, and add-task UI states, and routes bulk operations (complete-all, clear-completed) through `TaskContext` using the filtered task IDs for the targeted list.

### Testing

Tests use Vitest + React Testing Library. All test files sit alongside their component (`ComponentName.test.jsx`). Components expose `data-testid` attributes for targeting. Mocking follows the established pattern in existing test files.

### Hermes Agent

The Hermes tab calls the Anthropic Messages API directly from the browser using `anthropic-dangerous-direct-browser-access: true`. The Claude API key is never persisted — only held in React state for the session lifetime.
