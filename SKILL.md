# Bug Detector Skill

A bug-detector skill that reads acceptance criteria, reproduces bugs with minimal
input, identifies root causes, and suggests fixes without editing code.

## When to use

Invoke this skill when the task is to find and explain a defect in existing code,
not to patch it. The skill is read-only: it must never modify source files, tests,
or configuration. Its output is a diagnosis plus a suggested fix the user can
review and apply themselves.

## Inputs

- **Acceptance criteria (AC)**: a numbered list of rules the code must satisfy
  (e.g. "AC1: reject if start >= end", "AC4: touching endpoints are allowed").
- **Source under test**: the file(s) implementing the logic.
- **Test cases** (optional but preferred): a table of inputs and the expected
  `true`/`false` or pass/fail outcome, including edge cases and a
  data-preservation / non-mutation case if relevant.

## Procedure

### 1. Read the acceptance criteria
- Parse every AC into a precise, checkable predicate. Note boundary conditions
  explicitly (inclusive vs. exclusive, off-by-one, equality at edges).
- Flag any AC that is ambiguous or contradictory and ask the user before
  proceeding — do not silently pick an interpretation.

### 2. Map criteria to code
- Locate the function(s) responsible for each AC.
- For each AC, identify the exact line(s) or condition(s) that enforce it.
- Record the mapping (AC -> location) so the diagnosis can cite it.

### 3. Reproduce with minimal input
- Construct the smallest input that triggers a failure for each suspected AC
  violation. Prefer a single scalar or a one-element array over a large fixture.
- State the input, the expected result per the AC, and the actual result.
- If a test suite exists, run it and capture which cases fail; correlate each
  failing case to the AC it exercises.

### 4. Identify the root cause
- Narrow to one root cause per symptom. Avoid bundling unrelated issues.
- Common root-cause categories to check:
  - **Boundary error**: `<=` vs `<`, `>=` vs `>`, inclusive/exclusive endpoints.
  - **Wrong operand / swapped arguments**: e.g. `start < now` vs `end < now`.
  - **Missing condition**: an AC with no corresponding guard in the code.
  - **Order-of-check bug**: a later rule short-circuits before an earlier one.
  - **Mutation side effect**: input array/object altered during evaluation.
  - **Type coercion**: numeric vs. string comparison producing wrong results.
- For each root cause, cite the file, line, and the exact expression at fault.

### 5. Suggest a fix (do not apply)
- Describe the fix as a precise, minimal change: which expression to change,
  to what, and why. Prefer a one-line diff-style suggestion.
- State which AC(s) the fix satisfies and confirm it does not break other ACs
  by re-checking the full criteria table mentally (or by re-running tests if a
  runner is available — but still without editing source).
- If multiple distinct fixes are viable, list them with tradeoffs and pick a
  recommended one.

## Output format

Produce a report with these sections:

```
## Reproduction
- Input: <minimal input>
- Expected: <per AC>
- Actual:   <observed>

## Root cause
- File: <path>
- Location: <line / expression>
- Category: <boundary | missing-condition | mutation | ...>
- Explanation: <1-3 sentences>

## Suggested fix
- Change: <old expression> -> <new expression>
- ACs satisfied: <list>
- Side effects: <none / describe>
```

Repeat the block per distinct bug found.

## Constraints

- **Read-only.** Never edit, create, or delete project files. Running an
  existing test command is allowed; modifying tests or source is not.
- **Minimal inputs only.** Do not construct elaborate fixtures when a single
  value reproduces the bug.
- **One root cause per report block.** Do not conflate separate defects.
- **Cite the AC.** Every reported failure must reference the acceptance
  criterion it violates.
- **No speculation without reproduction.** If a suspected bug cannot be
  reproduced with a concrete input, mark it "unconfirmed" and say what is
  missing to confirm it.
