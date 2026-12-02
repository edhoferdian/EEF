# Prioritization — pick the order, not just the list

Use when there are more items than capacity: a backlog, a roadmap, the
"must" list of a spec, or candidate tasks for the next sprint. It ranks work;
`product-validation.md` decides whether work should exist at all.

## Pick the method by item count

| Items | Method | Why |
|---|---|---|
| 1-5 | Judgment plus one written reason each | Scoring five items costs more than it tells you. |
| 6-15 | **Value / effort** grid (high-low, two axes) or **ICE** | Fast, shows quick wins and traps. |
| 16+, or a stakeholder must be convinced | **RICE** | The numbers make the argument checkable. |
| A scope cut for a fixed date | **MoSCoW** on top of any score | Forces an explicit "won't". |

The user's choice overrides the default.

## Formulas

- **ICE** = Impact x Confidence x Ease, each 1-10. Quick, but all three are
  opinions; write the evidence next to confidence.
- **RICE** = (Reach x Impact x Confidence) / Effort.
  Reach: people or events per period, a real count. Impact: 0.25 / 0.5 / 1 /
  2 / 3. Confidence: 50 / 80 / 100 %. Effort: person-weeks.
- **Value / effort:** place each item as high or low on both axes. Do high
  value / low effort first; schedule high / high; question low / high.

## Rules

- Score every item on the same scale, in the same sitting.
- Confidence below 80% means the next step is a cheap test, not a build.
- A dependency outranks a score: an item that unblocks three others moves up.
- Keep ties visible; do not invent precision. Break them by risk reduction.
- Output a ranked table with the reason for the top three and the cut line
  ("below this we do not start this period").
- Record the cut and its reason in the decision register so it is not reopened
  by memory.

## Usage

**Loads when:** the user asks what to do first, to rank or cut a backlog, or a
spec has too many must items.

**Example invocations**
- "Urutkan backlog ini, mana yang dikerjakan dulu?"
- "Prioritize these 12 features with RICE."
- "Potong scope supaya muat 2 minggu."

| Parameter | Required | Values | Default |
|---|---|---|---|
| items | required | list with one line each | none |
| method | optional | `judgment`, `value-effort`, `ice`, `rice`, `moscow` | by item count (table above) |
| capacity | optional | person-weeks or a date | unknown: rank only, no cut line |

**Worked example.** Eight items, no capacity given, so value/effort. Quick
wins: CSV export (low effort, high value), password reset email. Plan:
role-based access. Question: custom themes (high effort, low value). Ranked
list plus a note: "export first, because two stakeholders asked for it twice
this month" (evidence). No capacity was given, so there is no cut line; the
note asks "how many person-weeks do we have?" so a cut can be drawn next.
