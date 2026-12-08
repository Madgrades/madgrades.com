---
name: verification-before-completion
description: Evidence-before-claims gate to run before saying work is complete, fixed or passing. Invoke with /verification-before-completion.
disable-model-invocation: true
---

# Verification Before Completion

## Overview

Back every claim about the state of the work with evidence from a command you
just ran. A claim without that evidence is a guess, and the owner acts on it.

Following this in spirit matters more than following its wording.

## The core rule

Claim that something passes only if you ran the command that proves it in this
message and read its output. An earlier run, or a run before the last edit, no
longer describes the code.

## The gate

```
Before claiming any status:

1. Identify: which command proves this claim?
2. Run: the full command, fresh and complete.
3. Read: the full output and exit code; count the failures.
4. Compare: does the output confirm the claim?
   - If not, state the actual status with the evidence.
   - If so, state the claim with the evidence.
5. Only then make the claim.

Skipping a step turns the claim into a guess.
```

## This repo's verification commands

The commands that prove "done" are the ones in CLAUDE.md, "Before you say done". Run the ones that cover what you changed, fresh, and read their output. For a UI change, also screenshot it at a phone viewport, light and dark, and check Back for any popup you touched.

If CLAUDE.md and this skill ever disagree, CLAUDE.md wins. Report exactly what was verified and what was not; "committed" is not "deployed".

## Common failures

| Claim | Requires | Not sufficient |
|-------|----------|----------------|
| Tests pass | Test command output: 0 failures | Previous run, "should pass" |
| Linter clean | Linter output: 0 errors | Partial check, extrapolation |
| Build succeeds | Build command: exit 0 | Linter passing, logs look good |
| Bug fixed | Test of the original symptom passes | Code changed, assumed fixed |
| Regression test works | Red-green cycle seen | Test passes once |
| Agent completed | VCS diff shows the changes | Agent reports "success" |
| Requirements met | Line-by-line checklist | Tests passing |

## Warning signs

- Using "should", "probably", "seems to".
- Expressing satisfaction before verification ("Great!", "Perfect!", "Done!").
- About to commit, push or open a PR without verification.
- Trusting an agent's success report.
- Relying on partial verification.
- Thinking "just this once".
- Any wording that implies success without a verification run behind it.

## Rationalizations

| Excuse | Reality |
|--------|---------|
| "Should work now" | Run the verification. |
| "I'm confident" | Confidence is not evidence. |
| "Just this once" | The owner can't tell which claims were the exceptions. |
| "Linter passed" | The linter is not the compiler. |
| "Agent said success" | Check its diff yourself. |
| "Partial check is enough" | A partial check proves only that part. |
| "Different words so the rule doesn't apply" | The point is the evidence, not the wording. |

## Key patterns

Tests:
```
Good: [run test command] [see: 34/34 pass] "All tests pass"
Bad:  "Should pass now" / "Looks correct"
```

Regression tests (red-green):
```
Good: write, run (pass), revert fix, run (fails), restore, run (pass)
Bad:  "I've written a regression test" (without the red-green cycle)
```

Build:
```
Good: [run build] [see: exit 0] "Build passes"
Bad:  "Linter passed" (the linter doesn't check compilation)
```

Requirements:
```
Good: re-read the plan, make a checklist, check each item, report gaps or completion
Bad:  "Tests pass, phase complete"
```

Agent delegation:
```
Good: agent reports success, check the VCS diff, confirm the changes, report the actual state
Bad:  trust the agent's report
```

## When to apply

Before:
- Any claim of success or completion, in any wording.
- Committing, opening a PR, or marking a task complete.
- Moving to the next task.
- Delegating to agents.
