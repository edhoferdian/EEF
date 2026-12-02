# Brownfield Retro — audit an existing slice, then fix forward

Use when adopting EEF in a project that already exists, taking over a
codebase, or asking "what did we miss and why is it like this". Slice first:
no whole-repo onboarding is required before this is useful.

## Where artifacts live

Under `project-memory/retro/<slice>/` (private, gitignored in EEF itself; other
projects follow their own policy for committing `project-memory/`).

| File | Purpose |
|---|---|
| `gap-register.md` | Perimeter, `Current phase:` marker, and the rows. The only file needed to resume. |
| `baseline-audit.md` | What exists now, with evidence. Never edited after the audit. |
| `reconstructed-spec.md` | What the code does today (WHEN/THEN and invariants). |
| `target-design.md` | Target shape and fix order, plus a "does not change" list. |

## Phases

0. **Pick the slice.** From the user's signal: a directory, a flow, a bug, a
   dependency, or (if nothing named) the 2-3 hottest paths by commit churn,
   proposed for the user to choose. Write the perimeter first. Budget about 15
   files or 2,000 lines; cut a bigger slice into named sub-slices.
1. **Baseline audit.** Fingerprint the stack, entry points, tests, CI. Run
   `code-review-edho-ferdian` (and `security-review-edho-ferdian` when input
   or auth is involved) over the slice. Snapshot test count, lint status and
   the TODO/FIXME inventory. Fix nothing yet: edits corrupt the baseline.
2. **Reconstruct.** Mine behavior into `reconstructed-spec.md`; for the
   WHEN/THEN extraction hand off to `spec-mining-edho-ferdian` (one capability
   at a time) and file its output here. Git history on
   the perimeter: age, churn hotspots, big or reverted commits. List the
   decisions frozen into the code and check each against existing ADRs.
3. **Gap register** across four axes: *thinking* (decisions never recorded),
   *practice* (diverges from the project's conventions), *missing features*
   (validation, observability, idempotency, rollback, a11y, docs), *technology*
   (outdated, duplicated or fighting the code).
4. **Plan.** Mark each row `fix-forward`, `rewrite` or `leave-documented`.
   A leave-documented row records its reason. Confirm scope with the user
   before any rewrite or migration.
5. **Execute** one row per task through the normal PLAN-TEST-IMPLEMENT-REVIEW-
   VERIFY loop. The first test usually encodes an invariant from the
   reconstructed spec.
6. **Re-audit** the same perimeter, diff against the baseline, record the
   delta. Anything that resurfaces is a new row.

## Register format

```markdown
| ID | Axis | Gap | Evidence | Forward fix | Sev | Effort | Status |
|----|------|-----|----------|-------------|-----|--------|--------|
| G-001 | practice | Errors swallowed in retry loop | src/api/retry.ts:42 | Propagate, map at boundary | P1 | S | open |
```

Severity: P0 security or data loss, P1 correctness, P2 practice and
observability, P3 cleanup. Effort: S under a session, M a few sessions, L
needs its own plan. **A row with no evidence pointer is an opinion; drop it.**

## Retro-ADRs

Write one per undocumented decision, status `proposed (reconstructed)`, dated
the day of the retro, with a line saying the decision predates the record.
Separate observed history from inferred intent. Only the owner moves it to
accepted. Never present one as written at decision time. See
`system-design-edho-ferdian` for the ADR template.

## Resume

Row `in-progress` -> finish it. All rows closed -> phase 6. Rows open, none
started -> the `Current phase:` marker. Only `baseline-audit.md` -> phase 2.
Nothing -> phase 0.

## Usage

**Loads when:** the user inherits or adopts an existing codebase, asks for a
retro or "audit proyek lama", or asks why a module is shaped as it is.

**Example invocations**
- "Retro modul pembayaran, apa yang kelewat dari awal?"
- "I inherited this repo; audit the auth flow and tell me what to fix first."
- "Lanjutkan retro dari gap register."

| Parameter | Required | Values | Default |
|---|---|---|---|
| slice | optional | path, flow, bug or dependency | top 2-3 churn hotspots, user picks |
| phase | optional | `0`-`6` | read from the register's marker |
| execute | optional | `audit-only`, `with-fixes` | `audit-only` until the user approves the plan |

**Worked example.** Slice `src/billing/` (11 files). Baseline: 14 tests, no
CI gate, 6 TODOs. Register row: G-003, thinking, "rounding rule for tax lives
only in `tax.ts:88`", fix: retro-ADR `proposed (reconstructed)` plus a
characterization test. Owner confirms; the ADR becomes accepted.
