# TypeScript organization

Read `SKILL.md` first; this file covers what is specific to a React app.

## Layout

```
src/
  app/         shell, routes, providers, error boundary
  features/    one folder per feature
  domain/      pure rules and models (no React, no I/O)
  platform/    navigation, press, motion, api, offline, sync, feedback, i18n, web
  ui/          design-system components: buttons, overlay, rows, inputs
  conventions/ source-convention tests (press, scroll area, color literals, folder size)
  gen/         generated (protobuf-es); never edited
```

A feature folder holds that feature's screens, components, hooks, logic and
tests together. Subfolders inside a feature are named for sub-features
(`checkout/payment/`), never for kinds of file (`components/`, `hooks/`,
`utils/`). Feature-Sliced Design: "`components`, `hooks`, and `types` are
bad segment names because they aren't that helpful when you're looking for
code." Imports are checked by eslint-plugin-boundaries.

If the build treats feature modules as free of side effects
(`treeshake.moduleSideEffects`), importing one name from a feature's
`index.ts` does not pull its other modules into that chunk. Do not import a
feature module only for what it runs on load.

## UI components: one folder each

```
ui/chips/pill/
  pill.tsx            component
  pill.test.tsx       unit tests (Vitest + Testing Library)
  pill.stories.tsx    Storybook stories: its meaningful states
  __screenshots__/    committed baselines, <story>-light.png and <story>-dark.png
  index.ts            the folder's public export
```

- Everything for a component lives in its folder, so deleting or moving the
  component is one folder operation.
- Behaviour in `*.test.tsx`, pixels from the stories. A convention test
  fails a component folder without a stories file.
- Stories cover the states that look different (empty, filled, error,
  selected, disabled), not every prop combination, with fixed data.
- A private subcomponent lives in a subfolder of its parent. Once two or
  more components use it, it moves up to its own folder in `ui/`.

## File names

- kebab-case for every file: `order-row.tsx`, `use-orders-list.ts`,
  `money.test.ts` (Angular style guide: "Separate words within a file name
  with hyphens").
- Name the file for its main export: `order-row.tsx` exports `OrderRow`.
- Suffixes say the role: `.test.ts(x)` unit test, `.stories.tsx` stories,
  `.e2e.ts` Playwright spec.

## What goes in which file

- **Component** (`*.tsx`): rendering and event wiring. A computation you
  would want to test without rendering is logic.
- **Hook** (`use-*.ts`): React state, effects and subscriptions for one
  concern. Next to the component that uses it; to `platform/` only when two
  features use it.
- **Logic** (`*.ts`, no React): pure functions and types for one concept,
  named for the concept. Pure rules shared across features go to `domain/`.
- Keep these co-located inside the feature. Splitting a feature into
  `components/`, `hooks/`, `logic/` folders scatters one change across three
  places.

## Exports and index files

- **Named exports everywhere** (Google TypeScript guide). Exceptions: a route
  module loaded with `React.lazy`, and stories files (`export default meta`).
- **Export only what is used outside the file.**
- **`index.ts` only at a public boundary**: a feature other features import,
  and each `ui/` component folder. List names explicitly, never `export *`.
- No barrels elsewhere; they hurt Vite's tree shaking and hide where code
  lives.
- Another feature's internals are off limits: import `@/features/payments`,
  never a file inside it.

## Imports

- Inside a folder, relative (`./order-row`). Across layers or features, the
  `@/` alias. Needing `../../` means the code is probably in the wrong folder.
- Generated wire types stay at the API edge (`platform/api`). Features work
  with domain types (one shape per layer).

## Types

- A type lives with the code that owns it. A shared `types.ts` becomes a
  dumping ground.
- Domain types used by several features live in the `domain/` file of their
  concept, not in a `domain/types.ts`.

## Tests

- Unit tests next to the file.
- Source-convention tests live in `src/conventions/`, because they test the
  whole tree.
- e2e by user journey: a spec sits in the folder of the journey its tests
  tag (`e2e/journeys/<area>-<journey>/`), or `e2e/platform/<journey>/` for a
  cross-cutting check. Shared e2e code is named for what it does
  (`sign-in.ts`), never `helpers.ts`.

## Hooks, effects and state

- A plain function by default. A custom hook only when it calls other hooks.
- `useEffect` only to synchronize with something outside React. Derived
  values are computed during render; reactions to a tap go in the event
  handler. See the `react-useeffect` skill.
- No manual `useMemo` or `useCallback` with the React Compiler on, unless a
  profile shows the need.
- Server data goes through the shared data hooks, never a direct API call in
  a component. Context only for values that rarely change (theme, settings,
  signed-in user).
