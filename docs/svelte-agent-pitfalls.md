# Svelte 5 / SvelteKit review pitfalls

Common correctness mistakes in agent-authored SvelteKit changes. Prefer high-confidence findings over style nits.

## Reactivity (Svelte 5)

- Keep mutable UI lists in `$state`, or replace them through the owning component. Mutating plain load data or props does not invalidate the UI.
- Prefer `$derived` for computed views of state. Do not mutate `$derived` results.
- Avoid `$effect` that clears `loading` in `finally` and re-enters itself. One automatic fetch per key; later attempts go through Retry.
- After `invalidateAll()`, reset local pagination / cache markers on keyed children so page one is fetched again.
- Prefer runes and `$app/state`. Do not introduce `export let`, `on:click`, or `$app/stores` in new code.

## Lists

- Use stable `{#each}` keys (`item.id`). Never key editable or bindable lists by array index.
- Always provide an `#each` key when the list can reorder, insert, or delete.

## Async UI

- Guard search, modal detail, and load-more fetches with a request generation or ownership token so a stale response cannot overwrite newer UI.
- Pagination must fetch on every page change, including Previous back to page 1.

## SvelteKit load and routes

- In `load`, `throw error(status, …)` or `redirect()`. Never `return { status, error }` as page data.
- Keep secrets and database access in `+page.server` / `+layout.server`, not universal `+page.ts`.
- Align `+server` error body shapes across status codes.
- Use `resolve()` for `href` / `goto` paths.

## Modals and a11y

- Hand-rolled modals need `role="dialog"`, `aria-modal="true"`, a labelled title, and Escape to close.
- Prefer Skeleton UI v5 primitives (`Dialog`, `Popover`, etc.) when building interactive overlays.
- Touch targets should be at least 44px.
