# Agent skill sources

Every skill in the table below is vendored from a third-party repo at a pinned
commit, then adapted for this template. `bin/new-project.sh` copies the base
skills into every project and the language skills (rust-skills, react-useeffect,
postgres-best-practices, protobuf) only with their `--lang` layer. Each vendored skill directory keeps its upstream
`LICENSE`. Skills written for the template are listed after it with the sources they
cite. Scripts, hooks and other executables are never vendored.

| Skill | Upstream repo | Path | SHA | License | Local changes |
|---|---|---|---|---|---|
| systematic-debugging | obra/superpowers | skills/systematic-debugging/ | 22f0b463e7a5e579904dd6211a520321035526f7 | MIT | Dropped `find-polluter.sh` and `condition-based-waiting-example.ts`, and reworded the lines that pointed at them. Cross-references point at the local `tdd` skill and CLAUDE.md "Before you say done". `disable-model-invocation: true` (user-invoked only, because Opus 5 already verifies and debugs methodically and the process made it over-verify). Rewrote the Iron Law, ALL-CAPS and STOP emphasis as plain sentences with reasons. |
| verification-before-completion | obra/superpowers | skills/verification-before-completion/ | 22f0b463e7a5e579904dd6211a520321035526f7 | MIT | Added a section that points the gate at CLAUDE.md "Before you say done". `disable-model-invocation: true` for the same over-verification reason. Rewrote the Iron Law and ALL-CAPS emphasis as plain sentences with reasons. |
| tdd | mattpocock/skills | skills/engineering/tdd/ | 5863806dd4e15c63174bee4e7515a4256792ecfa | MIT | Seams come from the GitHub issue; ask the owner only if the issue doesn't settle them. Reads codebase-design by path. Dropped `agents/openai.yaml`. |
| to-tickets | mattpocock/skills | skills/engineering/to-tickets/ | 5863806dd4e15c63174bee4e7515a4256792ecfa | MIT | Replaced tracker setup and the local-file option with GitHub issues on the project's repo via `gh`: issue type, area and priority labels, native blocked-by links, sub-issues. ALL-CAPS COMPLETE/NOT lowercased. Dropped `agents/openai.yaml`. |
| codebase-design | mattpocock/skills | skills/engineering/codebase-design/ | 5863806dd4e15c63174bee4e7515a4256792ecfa | MIT | Added `disable-model-invocation: true`; other skills read it by path. Dropped `agents/openai.yaml`. |
| rust-skills | leonardomso/rust-skills | SKILL.md, rules/ | fd2a861ab0406a4ac536a55274d14ea6fd1ca9c9 | MIT | One-line description, `disable-model-invocation: true`. Added project notes: CLAUDE.md wins (no unwrap/expect/panic outside tests, no grab-bag modules) and a tokio Mutex held across `.await` is fine when needed. Removed `proj-mod-rs-dir`; module examples use self-named files (`foo.rs` + `foo/`), never `mod.rs`; `test-integration-dir` teaches the single `tests/it/main.rs` test crate. `checks/` not vendored. |
| protobuf | bufbuild/claude-plugins | plugins/protobuf/skills/protobuf/ | c4766e5fff1b52283f38bd61122103efe58c60fd | Apache-2.0 | Removed the "protovalidate on every field" mandate. Added project rules (additive by default, `buf lint` and `buf breaking` pass, regenerate the client code, which is never committed). Dropped Go, Java and Python codegen templates, the generic `buf.gen.yaml`, `buf.lock` and `Makefile.example`. Replaced the undocumented `filePatterns` frontmatter with `paths: **/*.proto`. |
| postgres-best-practices | supabase/agent-skills | skills/supabase-postgres-best-practices/ | c9be0e931b7930f7d02126d04774d904c381e7d7 | MIT | Renamed, shorter description, RLS note (authz lives in the Rust server). Dropped the RLS rules, contributor files (`_contributing.md`, `_template.md`, `_sections.md`) and Supabase-specific bits. `paths:` limits auto-loading to `**/migrations/**` and `**/*.sql`. |
| react-useeffect | softaworks/agent-toolkit | skills/react-useeffect/ | 3027f20f3181758385a1bb8c022d4041dfb4de84 | MIT | `paths: **/*.tsx`. Table headers and headings no longer use ALL-CAPS DON'T/DO/NOT. `README.md` not vendored. |
| github-actions-hardening | github/awesome-copilot | skills/github-actions-hardening/ | 8ecd5b17f02fe5fbebf35eccd1867265eded811f | MIT | Added `disable-model-invocation: true`. "MUST", **Always** and **Never** emphasis rewritten as plain sentences (CRITICAL/HIGH stay, they are severity labels). |

All skills: em-dashes rewritten as plain punctuation (template rule), and each
frontmatter `description` kept to one line. ALL-CAPS emphasis, "IMPORTANT"
and "YOU MUST" are rewritten as plain sentences that give the reason, per
Anthropic's guidance that emphasis does not fix a rule Claude misses
(https://code.claude.com/docs/en/best-practices). Capitalized severity labels
(CRITICAL, HIGH) stay, since they are categories rather than emphasis. When
updating a skill, carry these rewrites forward.

## Written for the template

### code-organization

Written for the production app this template came from, then made stack neutral, so it has no upstream `LICENSE`. No
existing skill fit: the skill repos checked (anthropics/skills,
mattpocock/skills, obra/superpowers, vercel-labs/agent-skills) had none on
file and folder organization; mattpocock's in-progress `setup-ts-deep-modules`
installs dependency-cruiser rules rather than teaching placement and naming.
Pages read 2026-11-15:

| Source | URL | Date | Used for |
|---|---|---|---|
| Rust Reference, Modules (module source filenames) | https://doc.rust-lang.org/reference/items/modules.html | current | `foo.rs` + `foo/`, never `mod.rs`; `#[path]` caveats |
| Rust Reference, Visibility and privacy | https://doc.rust-lang.org/reference/visibility-and-privacy.html | current | `pub(crate)`, `pub(super)` |
| Cargo Book, Package layout | https://doc.rust-lang.org/cargo/guide/project-layout.html | current | `tests/`, multi-file targets, naming |
| Rust Book ch. 11.3, Test organization | https://doc.rust-lang.org/book/ch11-03-test-organization.html | current | `#[cfg(test)] mod tests`; `tests/` files are separate crates |
| matklad, "Delete Cargo Integration Tests" | https://matklad.github.io/2021/02/27/delete-cargo-integration-tests.html | 2021-02-27 | one integration-test crate, `tests/it/main.rs` plus its modules in `tests/it/`: one binary links once, builds faster, no `mod.rs` |
| Rust by Example, File hierarchy | https://doc.rust-lang.org/rust-by-example/mod/split.html | current | `my.rs` + `my/` layout |
| Rust API Guidelines, Naming | https://rust-lang.github.io/api-guidelines/naming.html | current | C-CASE, C-CONV, C-GETTER, C-WORD-ORDER |
| matklad, "ARCHITECTURE.md" | https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html | 2021-02-06 | codemap, call out invariants and boundaries |
| matklad, "Large Rust Workspaces" | https://matklad.github.io/2021/08/22/large-rust-workspaces.html | 2021-08-22 | flat layout, folder name equals crate name |
| rust-analyzer, Architecture | https://rust-analyzer.github.io/book/contributing/architecture.html | current | API-boundary crates as an example of enforced layers |
| Sameer Ajmani, "Package names" (Go blog) | https://go.dev/blog/package-names | 2015-02-04 | why `util`/`common`/`misc` fail and what to do instead |
| Google TypeScript Style Guide | https://google.github.io/styleguide/tsguide.html | current | named exports only, minimal exports, no namespace containers |
| Angular style guide | https://angular.dev/style-guide | current (v22 docs) | hyphenated file names, no `helpers.ts`/`utils.ts`/`common.ts`, tests beside code, feature folders, one concept per file |
| Bulletproof React, Project structure | https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md | current | `features/`, shared -> features -> app, no barrels |
| Feature-Sliced Design, Overview | https://feature-sliced.design/docs/get-started/overview | current | layers import only downward |
| Feature-Sliced Design, Slices and segments | https://feature-sliced.design/docs/reference/slices-segments | current | name segments by purpose; public API per slice |
| Kent C. Dodds, "Colocation" | https://kentcdodds.com/blog/colocation | 2019-06-17 | keep code and tests near their use; shared utils outlive callers |
| Robert C. Martin, "Screaming Architecture" | https://blog.cleancoder.com/uncle-bob/2011/09/30/Screaming-Architecture.html | 2011-09-30 | structure shows use cases, not frameworks |
| React, `lazy` | https://react.dev/reference/react/lazy | current | why lazy route modules keep a default export |
| Google AIP-191, File and directory structure | https://google.aip.dev/191 | current | proto directories, file names, service plus messages in one file, ordering |
| Buf style guide | https://buf.build/docs/best-practices/style-guide/ | current | `lower_snake_case.proto`, directory matches package, shared file options |

## Updating a vendored skill

1. List the upstream directory at the new commit:
   `gh api "repos/<repo>/contents/<path>?ref=<sha>" -q '.[].path'`
2. Fetch each file the same way: `gh api "repos/<repo>/contents/<file>?ref=<sha>" -q .content | base64 -d`.
3. Diff upstream old SHA against new SHA, read every changed file, and carry
   the local changes above forward. Never bring in scripts or hooks.
4. Check the license at the new SHA, then update the SHA in this table.
