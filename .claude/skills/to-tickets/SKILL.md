---
name: to-tickets
description: Break a plan, spec, or the current conversation into a set of tracer-bullet tickets, each declaring its blocking edges, published as GitHub issues on this repo with native blocking links.
disable-model-invocation: true
---

# To Tickets

Break a plan, spec, or conversation into a set of **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it.

The tracker is GitHub issues on this repo (`gh repo view --json nameWithOwner -q .nameWithOwner`, called `<repo>` below), driven with `gh`. Every ticket gets an issue type (exactly one of Bug, Task or Feature) and labels per CLAUDE.md "Tracking work": one or more `area: ...` labels, one priority (`P0` to `P3`), and kind labels such as `cleanup` where they fit.

An unvalidated idea (no requirements, not committed) is a Feature labeled `idea` and `needs decision`, with no agent label, and says what is still open. Never break an `idea` issue into build tickets until the owner has approved its requirements.

## Process

### 1. Gather context

Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments.

### 2. Explore the codebase (optional)

If you have not already explored the codebase, do so to understand the current state of the code. Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching.

Look for opportunities to prefactor the code to make the implementation easier. "Make the change easy, then make the easy change."

### 3. Draft vertical slices

Break the work into **tracer bullet** tickets.

<vertical-slice-rules>

- Each slice cuts a narrow but complete path through every layer (schema, API, UI, tests): vertical, not a horizontal slice of one layer
- A completed slice is demoable or verifiable on its own
- Each slice is sized to fit in a single fresh context window
- Any prefactoring should be done first

</vertical-slice-rules>

Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A ticket with no blockers can start immediately.

**Wide refactors are the exception to vertical slicing.** A **wide refactor** is one mechanical change (rename a column, retype a shared symbol) whose **blast radius** fans across the whole codebase, so a single edit breaks thousands of call sites at once and no vertical slice can land green. Don't force it into a tracer bullet; sequence it as **expand–contract**. First expand: add the new form beside the old so nothing breaks. Then migrate the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand, keeping CI green batch to batch because the old form still exists. Finally contract: delete the old form once no caller remains, in a ticket blocked by every migrate batch. When even the batches can't stay green alone, keep the sequence but let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there.

### 4. Quiz the user

Present the proposed breakdown as a numbered list. For each ticket, show:

- **Title**: short descriptive name
- **Blocked by**: which other tickets (if any) must complete first
- **What it delivers**: the end-to-end behaviour this ticket makes work

Ask the user:

- Does the granularity feel right? (too coarse / too fine)
- Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?
- Should any tickets be merged or split further?

Iterate until the user approves the breakdown.

### 5. Publish the tickets as GitHub issues

Publish the approved tickets as issues on `<repo>`, one issue per ticket, in dependency order (blockers first) so each ticket's blocking edges can reference real issue numbers. Use the issue template below.

- Create: `gh issue create -R <repo> --title "<title>" --body-file <file> --label "area: <area>" --label P2` (add more `area:` or kind labels as needed). Older `gh` releases cannot set the issue type, so set it through the API: `gh api -X PATCH repos/<repo>/issues/<n> -f type=Task` (or `Bug`, `Feature`).
- Blocking edges: use GitHub's native dependency. Get the blocker's database id with `gh api repos/<repo>/issues/<blocker> -q .id`, then `gh api -X POST repos/<repo>/issues/<n>/dependencies/blocked_by -F issue_id=<id>`.
- If the source was an existing issue, make each ticket its sub-issue: `gh api -X POST repos/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child id>`.

Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.

Do not close or modify any parent issue.

<issue-template>

## Parent

A reference to the parent issue on the tracker (if the source was an existing issue, otherwise omit this section).

## What to build

The end-to-end behaviour this ticket makes work, from the user's perspective, not layer-by-layer implementation.

## Acceptance criteria

- [ ] Criterion 1
- [ ] Criterion 2

## Blocked by

- A reference to each blocking ticket, or "None (can start immediately)". Omit this section when blockers were set as native edges.

</issue-template>

Avoid specific file paths or code snippets: they go stale fast. Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.
