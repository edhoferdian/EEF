# Spec Writing — a PRD an executor can build from

Use when the user has an idea or a feature but no PRD yet, or the PRD they
have cannot be turned into tasks. If a PRD/SRS already exists, go to
`intake-validation.md` instead; to decide whether to build at all, run
`product-validation.md` first.

## Order of work

1. **Frame in one sentence.** Who has what problem, and what changes for them.
   If you cannot write it, ask one question, not five.
2. **Collect only what is missing.** Existing code, tickets, prior decisions
   (`project-memory/01-decision-register.md`) are read before asking.
3. **Draft the sections below**, then list open questions at the top, not
   buried at the end.
4. **Review pass:** every requirement must be testable; every goal has a
   measure; every non-goal is something a reader might reasonably assume is in.

## Sections

| Section | Rule |
|---|---|
| Problem | Evidence of the problem (who, how often, what it costs). No solution words. |
| Goals | 2-4 outcomes, each with a number or an observable yes/no. |
| Non-goals | What this spec will not do, with the reason. |
| Users and stories | `As <role>, I want <capability> so that <benefit>`; one behavior per story. |
| Requirements | Tag each **must / should / could**; each has an acceptance line in `WHEN ... THEN ...` form. |
| Success metrics | A leading indicator (visible in days) and a lagging one (weeks); name the baseline and where it is read. |
| Open questions | Owner and the decision it blocks. |
| Constraints | Deadlines, platforms, legal, budget, dependencies. |

## Common mistakes

- Stories that describe the implementation ("use a modal") instead of the need.
- A "must" list that is half the product. If more than ~40% is must, the
  priority call has not been made; run `prioritization.md`.
- Acceptance such as "works well". Replace with an input, an action, an output.
- Metrics with no baseline.

## Hand-off

The finished spec is a source document for Phase 0 intake. Record the
decisions it fixes in the decision register as D-0xx; do not leave them only
inside the spec.

## Usage

**Loads when:** the user asks to write or tighten a PRD/spec, or kickoff finds
no source document to build from.

**Example invocations**
- "Tulis spec untuk fitur laporan harian kasir."
- "Draft a PRD for invite-only signup, with non-goals."
- "Spec ini kebanyakan 'must', rapikan."

| Parameter | Required | Values | Default |
|---|---|---|---|
| feature | required | one-line description | none |
| depth | optional | `brief` (1 page), `full` | `brief` if under ~5 requirements, else `full` |
| language | optional | `id`, `en` | the user's language; file content in English |

**Worked example.** Feature: "daily sales report". Problem: owner reconciles
cash by hand, ~40 min per day. Goal: reconciliation under 5 minutes by
launch + 4 weeks. Non-goal: multi-branch consolidation (needs a data model
change). Must: R1 `WHEN the owner opens Reports THEN today's total equals the
sum of recorded sales`. Open question: are refunds netted? Owner: the user;
blocks R1. Decision D-007 records the answer once given.
