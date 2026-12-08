---
name: code-organization
description: Where new code goes, when to create a file or folder, and how to name it; use before adding, moving or splitting files.
---

# Code organization

A reader should be able to find a use case by browsing folders, and know
what a file holds from its name. Most structure problems come from the
opposite: one huge folder (a `lib/` with 200 files) and files named for
their shape instead of their subject. This skill is the procedure to follow
before you add, move or split a file. Language details live in
`references/<language>.md` when the project uses that language.

The fixed numbers:

| Rule | Limit |
| --- | --- |
| Entries per source folder (files and subfolders; tests, stories and index files excluded) | aim for 5-10; no more than about 12 (a convention test fails over 12, with an allowlist that gives a reason) |
| Lines per file | about 600 is a soft guideline; CI fails over 1,000 (generated and vendored code excluded) |
| Banned file and module names | `util`, `utils`, `helpers`, `common`, `misc` and the like |

## 1. Do you need a new file?

Extend an existing file when the new code is part of the concept that file
is named for. Create a new file when the code is a new concept. Ask:

1. **Would a reader look for it here?** Read the file's name, not its
   contents. If someone hunting for "how we round shares" would not open
   `store.ts`, the rounding code does not belong there, even if `store.ts`
   is the only caller today.
2. **Does it change with its neighbours?** Code that changes together should
   live together (Kent C. Dodds, "Colocation"). If two pieces always change
   in the same commit, they belong in one file or one folder. If they never
   do, that is a seam.
3. **Is it one concept?** One component, one hook, one service, one domain
   type with its operations, one RPC group. Small private pieces that only
   serve that concept stay in the file.
4. **Is there a real seam?** Split a big file where it already falls apart:
   per RPC group, per resource, per screen, per state machine, per behaviour
   under test. Never split at an arbitrary line count; a 900-line file with
   no seam is better than three files that each need the other two open.
   Past about 600 lines, look hard for a seam. Past 1,000, CI makes you find
   one.

Do not create a file for a single 5-line function that has one caller. Keep
it next to the caller until a second caller appears.

## 2. Where does it go?

Organize by feature, not by type (Robert C. Martin, "Screaming
Architecture"; Bulletproof React; Angular style guide). The top level should
say what the product does, not "components, hooks, services".

A typical client is layered like this (names vary per stack; record the
project's in `docs/ARCHITECTURE.md`):

| Layer | Holds |
| --- | --- |
| `app/` | shell: routes, providers, error boundary |
| `features/` | one folder per feature with its screens, components, hooks and logic |
| `ui/` | design-system components with no feature knowledge |
| `platform/` | infrastructure every feature leans on: navigation, API client, offline, i18n, feedback |
| `domain/` | pure rules with no UI and no I/O: money, the core model, math |

A typical server: `transport` (handlers, wire conversion), `application`
(use cases, transactions, outbound calls), `domain` (pure types and rules),
`persistence` (SQL).

Work through this list and stop at the first match:

1. **Used by one feature?** It goes in that feature's folder, next to the
   code that uses it: component, hook, logic and test together.
2. **Pure domain rule with no I/O and no UI?** `domain/`.
3. **Infrastructure the whole app leans on?** `platform/`.
4. **A design-system component with no feature knowledge?** `ui/`. Check
   `ui/` first; extend a component that almost fits instead of forking it.
5. **App shell?** `app/`.

Shared layers only take code that two or more features actually use. Moving
a helper to a shared place "in case" creates dead code later: the shared
copy outlives its callers and nobody notices. When a second feature needs
something, move it down then.

### The dependency rule

Imports point down only:

```
app  ->  features  ->  ui  ->  platform  ->  domain
```

- `domain` imports nothing from the other layers.
- A feature may import another feature only through that feature's public
  entry point, which lists what other features use. Everything else in a
  feature folder is private.
- Make these rules lint errors (eslint-plugin-boundaries, Rust crate or
  module visibility, Dart import lints). Tests and stories are exempt.
- Never import "up". If `domain` code wants something from a feature, the
  code is in the wrong place or needs to take the value as a parameter.

### One shape per layer

Each layer works with one representation of a thing and converts only at
its edge. Transport speaks wire types, application and domain speak domain
types, persistence speaks rows. A second shape of the same thing inside one
layer (raw JSON carried through handlers next to the typed model) is a bug
magnet: fields get dropped in hand-written hops. If you need a new shape,
you probably need a new layer boundary or a conversion function at an
existing one.

## 3. What do you call it?

Name a file for what it is: a domain noun (`money`, `invoice`, `edit_key`),
a screen (`home-screen`), a service (`order_service`), a behaviour
(`watch_order`). A good name makes the contents predictable and makes wrong
additions look wrong.

Grab-bag names (`utils`, `helpers`, `common`, `misc`) say nothing about the
contents, so everything ends up in them and the file grows forever. The Go
team's advice applies to every language: find the theme the functions share
and name the file for it (Go blog, "Package names"; Angular: "Avoid overly
generic file names like `helpers.ts`, `utils.ts`, or `common.ts`").

| Instead of | Do |
| --- | --- |
| `utils.ts` with `formatCents`, `parseAmount` | `domain/money.ts` |
| `helpers.rs` with etag parsing | `domain/etag.rs` |
| `common.proto` with every shared message | one file per resource (`money.proto`, `invoice.proto`) |
| `tests/common/` setup | `tests/support/`, with files named for what they set up |
| `lib/` folder of everything | feature folders plus `domain/`, `platform/`, `ui/` |
| `types.ts` holding every type | each type next to the code that owns it |

A product feature that happens to have a generic word in its name (a "pay
helper" screen) is fine: that is the name of the thing.

Casing per language: kebab-case in TypeScript (`order-row.tsx`), snake_case
in Rust, Python, Dart and proto (`order_service.rs`).

## 4. Folders

- **Size.** Aim for 5-10 source files per folder. At 10, look for a group
  that forms its own concept and give it a subfolder named for that concept.
- **When to add a subfolder.** When three or more files share a concept that
  the folder name does not already say. Not for one file, and not by type
  (`components/`, `hooks/`, `types/` say nothing a reader can search for).
- **Flat beats deep.** Do not nest more than needed to stay under the folder
  limit (matklad, "Large Rust workspaces").
- **One folder per UI component**, holding the component, its unit test, its
  stories, its screenshot baselines and its entry point. That folder counts
  as one entry toward its parent's limit. A child used only by its parent
  lives in a subfolder of the parent; one used by two or more moves up.
- **Public entry points.** A feature folder and a UI component folder expose
  one entry point; other folders do not get one, and nothing re-exports a
  whole layer (barrels hurt tree shaking).
- **Messages sit in the code that shows them.** UI text is written where it
  is used, through the i18n library; do not collect copy into a strings file.
  Catalogs are generated.
- **Tests sit next to the code they test.** Tests in a separate tree go stale
  unnoticed. Exceptions: integration tests in the language's `tests/` folder,
  and e2e specs organized by user journey.

## 5. Checklist before you commit

- [ ] Each new file is one concept and is named for it; no banned names.
- [ ] It sits in the narrowest folder that covers all its callers.
- [ ] No import goes up a layer or into another feature's internals.
- [ ] No folder went over 12 source files, no file over 1,000 lines.
- [ ] Tests moved or were added next to the code.
- [ ] A new top-level folder, layer or boundary is added to the codemap in
      `docs/ARCHITECTURE.md` (matklad, "ARCHITECTURE.md": name the modules
      and call out the invariants a reader cannot see in the code).
- [ ] Moves are pure moves in their own commit (no edits mixed in), so
      `git log --follow` and blame keep working.

## Worked example

Four files sat in a 200-file `lib/` folder: `money.ts` (currency codes,
exponents), `share-math.ts` (largest-remainder shares, totals),
`currency-default.ts` (guesses a currency from the device locale) and
`use-money.tsx` (a React provider and hook).

- `money.ts` and `share-math.ts` are pure rules with no React and no I/O, so
  they go to `domain/`. Every feature that shows a price uses them, which is
  what earns them a shared layer.
- `currency-default.ts` reads the device, so it is not pure domain even
  though it is about money; it belongs with the code that owns the user's
  default currency (`platform/settings/`).
- `use-money.tsx` cannot live in `domain/` (no React there), so it sits in
  `platform/settings/` too, named for what it provides
  (`currency-provider.tsx`).

On a server, a 2,000-line service file splits at its RPC groups: each group
(people, links, watch) to its own file named for the group. Business logic
found along the way goes down to `application/`, not into another transport
file.

## Sources

Full list with dates in `.claude/skills/SOURCES.md`, section
"code-organization".
