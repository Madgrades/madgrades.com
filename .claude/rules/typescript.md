---
paths:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.mts"
  - "**/package.json"
---

# TypeScript

The general rules are in `principles/code.md`; this is what is specific to
TypeScript and React.

## Toolchain

- Node LTS, pinned in `.nvmrc` and CI. npm with a committed lockfile;
  `npm ci` in CI.
- Vite for builds and dev server. Vitest for unit tests. Playwright for e2e
  and screenshots.
- Prettier on every edit (PostToolUse hook). For a large unformatted
  codebase, keep a baseline of unformatted files so edits do not reformat a
  whole file.
- `npm run typecheck` covers the app, its build config and the e2e specs.

## tsconfig

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "verbatimModuleSyntax": true,
    "noEmit": true
  }
}
```

## ESLint

- `typescript-eslint` `strictTypeChecked` and `stylisticTypeChecked`, with
  type-aware linting (`parserOptions.projectService: true`).
- `eslint-plugin-react-hooks` recommended, and its React Compiler rules as
  errors when the compiler is on.
- `eslint-plugin-jsx-a11y`.
- `eslint-plugin-boundaries` (or similar) for layer imports: `app ->
  features -> ui -> platform -> domain`, never up.
- Mechanism rules: `no-restricted-imports` and `no-restricted-syntax` keep
  each concern in its one module (no `history.pushState` outside navigation,
  no raw `fetch` outside the API client).
- Lingui's lint plugin with `no-unlocalized-strings` from day one.
- Existing errors in an inherited codebase go in an ESLint suppressions file,
  so only new ones fail.

## React

- Follow the React docs, especially "You Might Not Need an Effect". The
  `react-useeffect` skill has the rules: derive values during render, handle
  events in handlers, fetch through the data layer, effects only to sync with
  something outside React.
- React Compiler on; no hand-written `useMemo`/`useCallback` unless measured.
- Routes and feature-flagged UI load as lazy chunks.
- State: server state through one data layer; client state local or in a
  small store read with `useSyncExternalStore`. No global grab-bag store.
- Discriminated unions for state (`{ kind: "loading" } | { kind: "ready",
  data }`), never several booleans.
- Named exports only, except a lazy route module's default.
- File names in kebab-case. One component per folder with its story and test.

## Mobile web (Capacitor WebView)

- Animate only `opacity` and whole `transform` strings; those run on the
  compositor. No `backdrop-filter` on anything that animates.
- No layout reads (`getBoundingClientRect`, `offsetWidth`) during render or
  per frame.
- Profile with CPU throttled 4x at a phone viewport; compare medians.

## Wire and storage

- Generated API code (protobuf-es) is gitignored and regenerated; never
  edited or committed. A hook blocks edits to it.
- Binary protos on the wire and in client storage; never proto JSON in the
  app (a lint rule enforces it).

## Dependencies

- `npm audit` for production dependencies in CI; high or critical fails
  unless an allowlist entry says why it cannot reach users.

## Testing (see principles/testing.md for the map)

- **Unit:** Vitest, files beside the code (`money.test.ts`). React components
  with Testing Library, queried by role and label, not by class.
- **Property:** `fast-check` for invariants (formatting round trips, sorting,
  money splits).
- **API client:** test the conversion from wire types against saved real
  server responses (binary protos written by the server's golden tests), so
  client and server are held to the same bytes. A Connect router transport
  (`createRouterTransport`) for client logic that needs a fake server.
- **Components:** Storybook stories for every state, shot by Playwright's
  `toHaveScreenshot` in a pinned `mcr.microsoft.com/playwright` Docker image,
  light and dark, at a Pixel 7 viewport. Baselines committed beside the
  component.
- **E2E:** Playwright against the hermetic stack (Docker Compose for
  Postgres and the auth emulator, the real server, `vite preview` of a test
  build). Each test tagged with its journey
  (`test("...", { tag: ["@cuj:checkout.pay"] }, ...)`), and a script that
  fails on untagged tests or uncovered journeys. Two browser contexts for
  multi-device and sync tests; `context.setOffline(true)` for offline.
- **Convention tests:** Vitest tests that walk the source tree and fail on
  rule breaks (press feedback, color literals, raw scroll containers,
  untranslated text, folder size), each with a baseline that only shrinks.
- **Performance:** a Playwright and CDP profiler run of key interactions
  with CPU throttled 4x; bundle size budget in CI (`size-limit` or a script
  over the Vite manifest).
- **Coverage:** Vitest's v8 coverage with `thresholds` that only rise.
