---
name: systematic-debugging
description: Root-cause-first debugging process for a bug, test failure or unexpected behavior. Invoke with /systematic-debugging.
disable-model-invocation: true
---

# Systematic Debugging

## Overview

Find the root cause before attempting a fix. A fix aimed at a symptom tends to
move the bug somewhere else, and the next person pays for it.

Following the steps below in spirit matters more than following their wording.

## The core rule

Propose a fix only after Phase 1 below has told you why the bug happens. Until
then any fix is a guess, and guesses stack up into changes nobody can explain.

## When to use

Any technical issue: test failures, production bugs, unexpected behavior,
performance problems, build failures, integration issues.

It pays off most when:
- Time is short, because emergencies make guessing tempting.
- "Just one quick fix" seems obvious.
- You have already tried a fix or two and they did not work.
- You do not fully understand the issue.

Do not skip it because the issue seems simple (simple bugs have root causes
too) or because you are in a hurry (a systematic pass is faster than
thrashing).

## The four phases

Finish each phase before starting the next, because each one feeds the next.

### Phase 1: Root cause investigation

Before attempting a fix:

1. **Read error messages carefully.**
   - Do not skip past errors or warnings; they often contain the answer.
   - Read stack traces completely.
   - Note line numbers, file paths and error codes.

2. **Reproduce consistently.**
   - Can you trigger it reliably? What are the exact steps?
   - Does it happen every time?
   - If you cannot reproduce it, gather more data instead of guessing.

3. **Check recent changes.**
   - What changed that could cause this? Look at the git diff and recent commits.
   - New dependencies, config changes, environment differences.

4. **Gather evidence in multi-component systems.**

   When the system has several components (CI, build, signing; or API,
   service, database), add diagnostic logging at each boundary before
   proposing a fix:
   ```
   For each component boundary:
     - Log what data enters the component
     - Log what data exits the component
     - Verify environment and config propagation
     - Check state at each layer

   Run once to see where it breaks,
   then analyze that evidence to find the failing component,
   then investigate that component.
   ```

   Example (multi-layer system):
   ```bash
   # Layer 1: Workflow
   echo "=== Secrets available in workflow: ==="
   echo "IDENTITY: $([ -n "${IDENTITY:-}" ] && echo SET || echo UNSET)"

   # Layer 2: Build script
   echo "=== Env vars in build script: ==="
   printenv IDENTITY >/dev/null 2>&1 && echo "IDENTITY in environment" || echo "IDENTITY not in environment"

   # Layer 3: Signing script
   echo "=== Keychain state: ==="
   security list-keychains
   security find-identity -v

   # Layer 4: Actual signing
   codesign --sign "$IDENTITY" --verbose=4 "$APP"
   ```

   This shows which layer fails (secrets reach the workflow, but the workflow
   does not pass them to the build).

5. **Trace data flow.**

   When the error is deep in a call stack, see `root-cause-tracing.md` in this
   directory for the full backward tracing technique. The short version:
   - Where does the bad value originate?
   - What called this with the bad value?
   - Keep tracing up until you find the source, and fix it there.

### Phase 2: Pattern analysis

Find the pattern before fixing:

1. **Find working examples.** Locate similar code in this codebase that works.
2. **Compare against references.** If you are implementing a pattern, read the
   reference implementation in full rather than skimming, because the detail
   you skip is often the one that matters.
3. **Identify differences.** List every difference between working and broken,
   however small. Do not assume a difference cannot matter.
4. **Understand dependencies.** What other components, settings, config and
   environment does this need? What assumptions does it make?

### Phase 3: Hypothesis and testing

1. **Form a single hypothesis.** State it plainly: "I think X is the root cause
   because Y." Write it down and keep it specific.
2. **Test minimally.** Make the smallest change that tests the hypothesis, one
   variable at a time, so the result tells you something.
3. **Check before continuing.** If it worked, go to Phase 4. If not, form a new
   hypothesis instead of adding more fixes on top.
4. **When you don't know**, say "I don't understand X", research more, or ask.

### Phase 4: Implementation

Fix the root cause, not the symptom:

1. **Create a failing test case.** The simplest reproduction, automated if
   possible, a one-off script if there is no framework. Have it before you fix,
   so you can see the fix turn it green. The `tdd` skill covers writing it.
2. **Implement a single fix** for the root cause you found. One change at a
   time, with no "while I'm here" improvements or bundled refactoring, so the
   change stays reviewable.
3. **Verify the fix.** The test passes, no other tests broke, and the original
   issue is gone. Run the checks in CLAUDE.md "Before you say done" for the
   areas you touched.
4. **If the fix doesn't work**, count the fixes you have tried. Under three:
   return to Phase 1 with what you learned. Three or more: stop fixing and
   question the architecture (step 5), because a fourth guess is unlikely to
   land where three missed.
5. **If three or more fixes failed, question the architecture.** Signs of an
   architectural problem:
   - Each fix reveals new shared state, coupling or a problem in a different place.
   - Fixes would need "massive refactoring" to implement.
   - Each fix creates new symptoms elsewhere.

   Ask whether the pattern is sound, or whether it survives only through
   inertia, and whether to change the architecture instead of fixing more
   symptoms. Discuss it with the owner before attempting more fixes. This is a
   wrong architecture, not a failed hypothesis.

## Warning signs

If you catch yourself thinking any of these, go back to Phase 1:
- "Quick fix for now, investigate later"
- "Just try changing X and see if it works"
- "Add multiple changes, run tests"
- "Skip the test, I'll manually verify"
- "It's probably X, let me fix that"
- "I don't fully understand but this might work"
- "Pattern says X but I'll adapt it differently"
- "Here are the main problems: [a list of fixes without investigation]"
- Proposing solutions before tracing data flow
- "One more fix attempt" after two or more have failed
- Each fix reveals a new problem in a different place

## Signals from the owner that the approach is off

- "Is that not happening?" You assumed without checking.
- "Will it show us...?" You should have added evidence gathering.
- "Stop guessing." You are proposing fixes without understanding.
- "Think about this more deeply." Question fundamentals, not just symptoms.
- "We're stuck?" Your approach isn't working.

When you hear these, go back to Phase 1.

## Common rationalizations

| Excuse | Reality |
|--------|---------|
| "Issue is simple, don't need process" | Simple issues have root causes too. The process is fast for simple bugs. |
| "Emergency, no time for process" | Systematic debugging is faster than guess-and-check thrashing. |
| "Just try this first, then investigate" | The first fix sets the pattern. Do it right from the start. |
| "I'll write the test after confirming the fix works" | Untested fixes don't stick. A test written first proves the fix. |
| "Multiple fixes at once saves time" | You can't tell what worked, and it causes new bugs. |
| "Reference too long, I'll adapt the pattern" | Partial understanding produces bugs. Read it in full. |
| "I see the problem, let me fix it" | Seeing symptoms is not understanding the root cause. |
| "One more fix attempt" (after two or more failures) | Three failures point at the architecture. Question the pattern. |

## Quick reference

| Phase | Key activities | Success criteria |
|-------|---------------|------------------|
| 1. Root cause | Read errors, reproduce, check changes, gather evidence | You understand what fails and why |
| 2. Pattern | Find working examples, compare | Differences identified |
| 3. Hypothesis | Form a theory, test minimally | Confirmed, or a new hypothesis |
| 4. Implementation | Create test, fix, verify | Bug resolved, tests pass |

## When the process finds no root cause

If investigation shows the issue really is environmental, timing-dependent or
external:

1. You have completed the process.
2. Document what you investigated.
3. Implement appropriate handling (retry, timeout, error message).
4. Add monitoring or logging for future investigation.

Most "no root cause" conclusions turn out to be incomplete investigations, so
be sure before settling on this.

## Supporting techniques

These are part of systematic debugging and live in this directory:

- `root-cause-tracing.md`: trace bugs backward through the call stack to the original trigger.
- `defense-in-depth.md`: add validation at several layers after finding the root cause.
- `condition-based-waiting.md`: replace arbitrary timeouts with condition polling.
