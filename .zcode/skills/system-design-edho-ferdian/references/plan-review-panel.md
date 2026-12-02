# Plan review panel

A way to get a plan or design attacked before anyone builds it: several
independent reviewers, each failing in different ways, attack it and each
other; every disputed fact is checked; the human then answers one gate of
questions. Expensive, so used only on request.

## Guardrails

- **Only when the user asks** for an adversarial, panel or multi-seat review.
  A plain review is one independent pass (the critic agent or
  `code-review-edho-ferdian`'s critique step), not a panel.
- **Reviewers are read-only.** They never edit; the moderator writes every
  record.
- **Different families beat more seats.** Two model families that disagree are
  worth more than four seats of one family that agree. If only one family is
  available, say the independence is weaker.
- **The moderator is not a seat** and adds no proposals of their own.
- **Briefs are self-contained.** A reviewer starts cold, so the brief holds the
  plan, the live files it changes, what has landed, and the current state
  (verified and dated by the moderator).
- If a second pass on the same question seems needed, the brief was too thin;
  fix the brief instead of adding seats.

## Mode A: review a drafted plan

1. **Brief:** plan, design record, files it touches, current state.
2. **Two reviewers in parallel**, same brief. Per plan item: the most likely
   live failure as a concrete sequence, decisions the plan leaves unstated,
   ordering or blocker mistakes. For the whole plan: rollback, cutover with
   live traffic, distribution of binaries and config, parallel work,
   availability. End with a deduplicated question list, each with options and a
   recommendation first, marked BLOCKING or LATER.
3. **Fact-check:** list every claim the reviews disagree on or rely on and
   verify it yourself (read the cited file, run the cheap check, read the
   vendor docs). Mark each VERIFIED with the method, or UNVERIFIED with why it
   matters. A confident reviewer is not a check.
4. **Triage questions:** a technical question with one right answer, where both
   reviewers agree or a check settles it, is locked on the recommendation and
   listed for objection, not asked. A real choice (policy, money, risk
   appetite, the human's time) goes to the gate.
5. **Gate:** ask all remaining choices in one batch, recommendation first.
   Work already running may finish but holds its landing until answered.
6. **Revise the plan:** add a revision section that links the reviews, names
   the faults found, records the human's answers and the locked items, and
   ends with the new order.

## Mode B: design panel for an open problem

1. Mine history for failures only (generalized, with real numbers), without
   describing the current solution, so reviewers do not anchor on it.
2. Write the problem brief: problem, hard environment facts, numbered success
   criteria, the incident list.
3. Round 1: each seat proposes a design from a different starting lens
   (correctness first, fewest moving parts, use what the platform already
   gives, contrarian), including a table of incidents prevented, made cheap or
   not addressed, and its own two weakest points.
4. Fact-check the contested claims; summarize agreement and live disagreements.
5. Round 2: each seat writes one to three kill shots per other proposal, each a
   concrete timeline rated fatal, serious or tolerable, plus concessions and
   what it would borrow. Vague attacks ("might be complex") are sent back.
6. Fact-check the new claims.
7. Round 3: settled points are binding unless a timeline breaks them; seats
   deliver final designs, positions on remaining cruxes with numbers, answers to
   every kill shot, and one test to run before building.
8. Run the cheap, safe tests; write the verdict (chosen design, which seat won
   each crux and why, facts table, open decisions); ask the gate.

The panel's output is an input to planning; nothing is built from it directly.

## Common failures

Showing seats the current solution; letting an asserted fact become a premise;
asking the human technical questions the checks could settle; leaving the
verdict only in chat; skipping the fact-check because everyone agrees.

## Usage

**When it loads:** the user explicitly asks for adversarial, panel or
multi-seat review of a plan or design.

**Example invocations**

- "Review plan migrasi ini secara adversarial sebelum kita mulai."
- "Run a multi-seat panel on this caching design."
- "Serang rencana rollout ini dari dua sudut, lalu tanya aku sekali saja."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| mode | required | plan-review, design-panel | - (plan-review if a plan exists, else ask) |
| seats | optional | 2 to 4 | 2 for plan-review, 4 for design-panel |
| model_families | optional | 1 or more | 2 when available |
| rounds | optional | 1 to 3 | 1 for plan-review, 3 for design-panel |
| record_dir | optional | path | a folder beside the plan |

**Worked example.** A plan to move the job queue from cron to a worker, in
three steps. Two reviewers each return a failure sequence per step. One
claims the old cron overlaps with the worker during cutover; the moderator
checks the schedule file and marks it VERIFIED. Both agree the job table needs
an index, so that is locked. Two real choices go to the gate: accept five
minutes of delayed mail during cutover, and whether to run both for a day. The
plan gets a revision section with the answers and the new step order.
