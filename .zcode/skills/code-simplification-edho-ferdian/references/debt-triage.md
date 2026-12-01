# Debt Triage — which cleanup is worth doing first

Use when someone asks "what should we refactor", wants a code-health audit, or
has more cleanup ideas than time. Simplification itself (behavior-preserving,
one pattern at a time) is the main skill; this file only decides *what to
simplify and in what order*. Dead code goes to `dead-code-cleanup-edho-ferdian`.

## Classify

| Type | Examples | Risk if left |
|---|---|---|
| Code | duplicated logic, magic numbers, tangled functions | bugs, slow changes |
| Architecture | wrong boundary, one module doing three jobs | scaling and coupling |
| Test | flaky or missing tests on risky paths | regressions ship |
| Dependency | outdated or unmaintained libraries | security, upgrade cliff |
| Documentation | missing runbook, stale README | onboarding, incidents |
| Infrastructure | manual deploys, no monitoring | slow recovery |

## Score

For each item, 1-5:

- **Impact** how much it slows the team now.
- **Risk** what happens if it stays.
- **Effort** how hard the fix is.

`priority = (impact + risk) x (6 - effort)`. Highest first. Use the same
scale for every item in one sitting, and base impact and risk on evidence you
can point at (a file, an incident, change frequency from `git log`), not
feeling. If you cannot name evidence, score low and say why.

## Order and plan

- Frequently changed code beats rarely touched code at equal score: debt in a
  file nobody edits is cheap to keep.
- A dependency of other items goes first even if its own score is lower.
- Pair each top item with a **phased plan** that fits beside feature work:
  small, independently revertable steps, each verified (the main skill's one
  pass = one revertable unit rule).
- Name what you are deliberately leaving, with the reason. A written "not now"
  is a decision; a silent one is drift.
- If an item is a decision about direction (rewrite vs fix), hand it to
  `system-design-edho-ferdian`; do not settle it inside a cleanup list.

## Output

A ranked table: item, type, evidence, scores, priority, effort estimate, first
step, and the cut line. Then a short phased plan for the top few.

## Usage

**Loads when:** the user asks what to clean up first, requests a tech-debt or
code-health audit, or a refactor backlog needs ordering.

**Example invocations**
- "Apa yang sebaiknya dirapikan dulu di repo ini?"
- "Triage our tech debt and give me a plan for next sprint."
- "Urutkan daftar refactor ini berdasarkan risiko."

| Parameter | Required | Values | Default |
|---|---|---|---|
| scope | optional | path, module or `repo` | the area the user names, else `repo` |
| items | optional | an existing list to rank | discovered from evidence |
| top | optional | integer | `5` |

**Worked example.** Three items: duplicated price rounding in 4 files
(impact 4, risk 4, effort 2 -> 32), unpinned dev dependencies (3, 3, 1 -> 25),
a 900-line `Report.tsx` untouched for a year (2, 1, 4 -> 6). Order: rounding
first (changed 11 times this quarter), then pins; the report stays, noted as
"not now: no change pressure".
