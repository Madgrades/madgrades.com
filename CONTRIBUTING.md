# Commit messages

Follow Google's engineering-practices guide for change descriptions:
https://google.github.io/eng-practices/review/developer/cl-descriptions.html

The short version, for humans and agents alike:

- First line: a short, imperative summary of what the change does ("Add
  pay links to the share view", not "payment stuff" or "Checkpoint: payment
  work"). No trailing period. No made-up prefixes like "Checkpoint:" or
  "Baseline:".
- Blank line, then a body explaining what changed and why, in plain
  sentences. Skip the why only when the summary line makes it obvious.
- Describe the change itself, not the process that produced it ("Fix the
  drag release jolt", not "Apply fix from debugging session").
- Reference the issue: `Fixes #N` or `Refs #N`.
- A new dependency says why in the body.
- No em-dashes.
- Trailers last, after a blank line: `Co-Authored-By:` for agent work, and
  `skip-checks: true` to skip CI for a non-docs change.

Keep history reasonably granular: a handful of commits per logical unit of
work, not one per small edit and not one giant commit. Pure moves go in
their own commit.
