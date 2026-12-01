# Synthesis: from notes to findings

## Steps

1. **Clean the evidence.** One row per observation: participant id (P1, P2),
   source (interview, test, ticket, survey), type (observed, said, inferred),
   the text. Keep participants anonymous.
2. **Code the rows.** Tag each with a short label for what it is about
   ("could not find export", "uses spreadsheet as backup"). Let labels emerge;
   merge near-duplicates.
3. **Cluster into themes.** Group labels that point at one underlying problem
   or need. A theme needs **evidence from at least three participants** (or
   three independent sources) to be called a pattern; fewer is "a signal".
4. **Triangulate.** Check each theme against a second source (analytics,
   support tickets, a survey). Agreement strengthens it; disagreement is a
   finding in itself ("they say X, they do Y").
5. **Reconcile qualitative with quantitative.** Use numbers for how common, use
   quotes for why. Never put a percentage on a handful of interviews.
6. **Write findings** in this shape: *theme, evidence (P ids and a short quote),
   confidence (high, medium, low and why), impact (who and how much), what to
   do next, owner*.
7. **Size the opportunity** roughly: how many users hit it, how often, how
   costly when they do. Rank by impact times frequency, then effort.

## Personas

Only from evidence: build segments from shared goals, contexts and behaviours,
not demographics. Each persona lists the evidence behind it and what it does
not cover. No invented names, quotes or statistics.

## Pitfalls

Treating a loud participant as the pattern; fitting evidence to the existing
roadmap; quoting a participant's solution instead of their problem; hiding
disconfirming rows.

## Usage

| You say | Parameters |
|---|---|
| "sintesiskan catatan ini" | `evidence` (required), `question` (default: asked once), `min_participants_for_pattern` (default 3) |
| "buat persona dari data ini" | `evidence` (required), `segments` (default: let evidence decide, max 4) |

Example finding: *Theme: users cannot tell if an export finished. Evidence:
P2, P4, P5 ("I click it and nothing happens"). Confidence: medium (three
interviews, no analytics yet). Impact: everyone who exports, about weekly. Next:
add a progress state; measure `export.completed` vs `export.clicked`. Owner:
design.*
