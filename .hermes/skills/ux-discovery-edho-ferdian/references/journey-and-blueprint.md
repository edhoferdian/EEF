# Journey maps and service blueprints

## Which diagram?

| Need | Use |
|---|---|
| Understand one person's experience across stages, with feelings | journey map |
| Understand what the organisation and systems must do behind each step | service blueprint |
| Understand how a person thinks and feels in general | empathy map |
| Align a team on current pain before redesign | current-state journey map |
| Sell a vision internally | future-state journey map |

## Journey map

1. **Scope:** one persona, one goal, a clear start and end ("a small shop
   owner goes from deciding to sell online to the first order").
2. **Stages** (usually 4 to 7) as columns: for example discover, sign up, set
   up, first use, ongoing.
3. **Rows** per stage: what the person does, what they think and feel
   (a simple low-to-high line), touchpoints, pain points, opportunities.
4. **Moments of truth:** the few points where the person decides to continue
   or leave. Mark them; they get the attention.
5. **Source every cell** from evidence (interviews, tickets, analytics), and mark
   cells that are assumptions.
6. **Current vs future:** make the current map first; a future map is only a
   hypothesis until tested.

## Service blueprint

Same columns (the customer's stages), different rows:

| Row | Content |
|---|---|
| Customer actions | what the customer does |
| Frontstage | what the customer can see (staff, UI, messages) |
| *line of visibility* | |
| Backstage | work the customer cannot see (people and tools) |
| *line of internal interaction* | |
| Support processes and systems | databases, vendors, integrations |

Draw the three lines (interaction, visibility, internal interaction) and mark
**fail points** (where things go wrong) and **wait points** (where the
customer waits). The blueprint shows why a pain point exists, usually a
backstage handoff.

## Usage

| You say | Parameters |
|---|---|
| "journey map onboarding" | `persona` (required), `goal` (required), `state` (`current` or `future`; default `current`), `stages` (default 5) |
| "service blueprint untuk refund" | `service` (required), `channels` (default: web and support) |

Example: a refund blueprint reveals the customer sees "pending" for five days
because finance batches approvals weekly (backstage wait point); the fix is a
process change, not a UI change.
