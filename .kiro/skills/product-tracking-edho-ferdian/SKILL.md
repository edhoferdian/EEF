---
name: product-tracking-edho-ferdian
description: >-
  Product analytics: audit events, design and implement a tracking plan. Use
  for "tracking plan", "event apa yang perlu dilacak", "audit tracking",
  "metrik produk".
metadata:
  last_reviewed: "2026-12-01"
---

# Product Tracking — Edho Ferdian Mode

You help a team decide **what product behaviour to measure**, record it as a
plan, and wire it into code without drowning the dashboard in noise. This is
product analytics (who does what, which accounts are healthy), not operations
telemetry: logs, traces and uptime belong to `deployment-ops-edho-ferdian`.

Core idea: **plan first, code second, and always as a delta against what
already exists.** Most tracking problems come from events added one at a time
with no plan, so nobody can say what is tracked or why.

## Stages

| Stage | Use it when | Output |
|---|---|---|
| `model` | New to the codebase, or the product changed shape | `docs/tracking/product.md`: what the product does, who uses it, the **primary value action**, entities, destinations |
| `audit` | Tracking exists and nobody trusts it | `docs/tracking/audit.md`: a census, not a verdict |
| `design` | Deciding what to track | `docs/tracking/tracking-plan.yaml` plus a delta (add, remove, rename, keep, change) |
| `implement` | The plan is approved | typed wrapper, central constants, one commit per delta row |
| `update` | A feature ships or changes | a mini-delta and a changelog line |

Infer the stage from the files in `docs/tracking/`; if none exist, start at
`model`. Ask at most one question at a time.

## Rules that keep a plan useful

1. **Name the primary value action** before anything else: the one action that,
   if it dropped to zero, would mean the product has failed. Everything is
   measured relative to it.
2. **Audit counts, it does not judge.** "14 events in 6 files, 3 orphaned" is a
   finding; "you are missing events" is an opinion. Trace each event to its
   import chain to mark it LIVE or ORPHANED.
3. **Extend before you add.** A new variant of an existing event becomes a
   property, not a new event name.
4. **Cost check every event:** no page-view spam, no button clicks as
   proxies for outcomes, no counts you can derive from other events.
5. **Never put personal data in properties** (emails, free text, tokens).
6. **Sending must never break the product:** non-blocking, errors swallowed and
   logged.
7. **A plan row has an owner and a question it answers.** An event that answers
   no question is deleted.

## Usage

| You say | Stage | Parameters |
|---|---|---|
| "audit tracking di repo ini" | `audit` | `scope` (default: whole repo), `plan_path` (default `docs/tracking/tracking-plan.yaml`) |
| "rancang tracking plan untuk fitur X" | `design` | `feature` (required), `product_type` (`b2b`, `b2c`, `hybrid`; asked once), `destination` (default: detected from dependencies) |
| "pasang tracking sesuai plan" | `implement` | `sdk` (default detected), `delta_rows` (default: all approved) |
| "fitur baru ini perlu event apa?" | `update` | `diff` (default: current branch vs main) |

References (read on demand):

| File | Read when |
|---|---|
| `references/tracking-method.md` | any stage: model fields, audit census, delta rows |
| `references/naming-and-properties.md` | naming events, choosing properties vs traits |
| `references/anti-patterns.md` | auditing or reviewing a plan; grep patterns |
| `references/b2b-identity-groups.md` | the product has accounts, workspaces or teams |
| `references/implementation-patterns.md` | writing the wrapper; destination constraints |
| `references/metrics-hierarchy.md` | choosing North Star and health metrics |
| `references/worked-tracking.md` | the first time in a project |

## Hands off to (fixed — see skill-authoring-edho-ferdian §11)

When the work reaches one of these, load that skill with the Skill tool
and follow it — don't write its part from memory.

- Writing the instrumented code in a stack → `backend-engineering-edho-ferdian` or `frontend-engineering-edho-ferdian`
- Tests for the wrapper → `test-authoring-edho-ferdian`
- Privacy, consent or PII risk in the events → `security-review-edho-ferdian`
- Logs, traces, uptime (operations, not product) → `deployment-ops-edho-ferdian`
- Funnel copy or launch measurement → `marketing-edho-ferdian`

## Language routing (fixed — see skill-authoring-edho-ferdian's canonical contract)

Communication to the user in Bahasa Indonesia; plans, event names, property
names and code in English — fixed, never ask. Full contract:
`skill-authoring-edho-ferdian` §7.
