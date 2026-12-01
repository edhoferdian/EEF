# Orchestrating Subagents — briefs that do not launder errors

Delta over `agent-harness.md` ("Scoping parallel agents": small scopes,
isolated write surfaces, let agents look things up) and
`code-review-edho-ferdian/references/delegation.md` (review roles). This file
covers the brief itself and the integration of results. Whether to delegate at
all is decided by the always-on rule: inline by default.

## Roles

The orchestrator plans, locks decisions, writes briefs, reviews diffs and
commits. Workers read, build and verify in their own context and return a
short report. Program state lives in the snapshot and memory files, never
only in chat, so either side can be replaced.

## Before dispatch

- **No open decisions in a brief.** A worker cannot ask the user. Resolve the
  question first or exclude that part.
- **Read the real code before writing the brief.** The brief is where errors
  get laundered: the worker executes it faithfully and cannot notice it is
  wrong.
- **Mark provenance:** "verified by me, with this command" versus "my belief,
  check it". Invite the worker to contradict the second kind.
- **Never state an unverified negative** ("there is no X") as fact; say "my
  search did not find X".
- **Count before capping scope.** Never derive a file list from a truncated
  search; state caps as hypotheses.
- **Put a tripwire beside each load-bearing fact:** "use slot 14, but list the
  directory first; if taken, stop and report."

## The brief

```text
Goal / done when:
Scope: touch <paths>; do not touch <paths>
Decisions made (with why):
Constraints and skills to read:
Verify: <exact commands>
Report: pass/fail per check, summary, diff stat, then one line each:
  skipped or not run / deviated from the brief and why / risks seen
Timebox: on expiry stop and return partial findings in the same format
```

A brief missing a field is not ready to send.

## Tests and implementation

Do not let one worker write the implementation and its tests in one go; it
never sees a red. Send test-only first (the spec is expected to fail, the API
is pinned in the brief), confirm the right red yourself, then a fresh worker
implements against the frozen spec and stops, rather than editing the test, if
it thinks the test is wrong.

## After the report

Reports are claims, not facts. Check the diff, re-run the verification command,
and compare counts the worker states with one command you ran. Reconcile
reports that disagree with each other by measuring, not by picking. A worker
that ends on "done" with no skipped/deviated/risk lines has hidden the part you
most need.

## Usage

**Loads when:** the work is wide enough that delegation is justified (huge
output, independent critics, large parallel pieces) and the orchestrator is
writing briefs or merging results.

**Example invocations**
- "Pecah migrasi ini ke beberapa agent, tulis briefnya."
- "Write the brief for the worker that ports the three adapters."
- "Cek hasil agent tadi sebelum digabung."

| Parameter | Required | Values | Default |
|---|---|---|---|
| task | required | what is being split | none |
| workers | optional | integer | one per independent write surface |
| tests_first | optional | `yes`, `no` | `yes` for new behavior |

**Worked example.** Port 3 adapters. Orchestrator lists the directory
(count: 5, not the 3 assumed), writes one brief per adapter with scope limited
to its folder, a tripwire "interface file `Port.ts` must exist, else stop",
and verify `npm test -- adapters/<name>`. Worker 2 reports "deviated: added a
helper in `shared/`"; the orchestrator reverts it, as it was out of scope.
