# Boring by default

Complexity compounds and novelty depreciates. Choose the technology the
person on call will thank you for. This is the pre-check that runs before a
trade-off table gets built around a shiny option: if the boring option
already solves the problem, there is nothing to trade off.

Load tiers for tuning (not architecture) are in `performance-audit-edho-ferdian`
→ `references/scaling-ladder.md`. Relation to the rest: `references/tradeoff-analysis.md` compares real
candidates; `references/nfr-and-scaling.md` says which scale tier a decision
is for. This file decides whether a new piece of technology gets to enter the
comparison at all.

## Four questions for any new infrastructure

Answer in writing before adopting a database, broker, language, framework,
deployment model or auth library:

1. **What specific problem does the current stack fail to solve?** With
   numbers. "Scale", "cleaner" and "future-proof" are not answers.
2. **What is the cheapest extension of the current stack that solves it?** A
   column, an index, a job table, a config change, a library in the current
   process.
3. **What does it cost over five years?** Backups and restore drills,
   upgrades, on-call knowledge, hiring, runbooks, monitoring, vendor lock-in.
4. **Who runs it at 3 a.m.?** "We will figure it out" counts as no.

Adopt only when it wins all four. Verdicts: adopt, adopt with conditions (a
spike, a measured ceiling, an ops plan), or stay boring with the concrete
steps.

## Default stack (deviate with a reason)

Thresholds are rough guides; measure before moving.

| Need | Default | Moves up when |
|---|---|---|
| Relational data | one Postgres | measured ceiling, not a feeling |
| Queue | a Postgres-backed queue library (pg-boss, graphile-worker; see `backend-engineering-edho-ferdian` → `references/jobs-and-queues.md`), not a hand-rolled table without retry, backoff and dead-letter handling | measured throughput nears the library's ceiling |
| Cache | none, or Redis | an indexed query is still too slow and reads dominate |
| Search | built-in full-text and trigram | ranking and scale needs exceed it |
| User web auth | server-side sessions | stateless edge with no central store, or cross-org SSO |
| Background jobs | same database plus a worker | cross-store consistency needs outgrow it |
| Files | object storage, never the app disk | n/a |
| Service shape | modular monolith | one module's scaling or team boundary proves it |
| Service-to-service | plain HTTP or RPC, synchronous where simple | event flows that must decouple, earned |
| Deployment | container on a managed platform | measurable outgrowth |

## The two excuses

- **"But at scale":** teams adopt complexity for a scale they will not reach
  for years and carry the tax meanwhile. When a ceiling is real you will have
  measurements.
- **"But it's cleaner":** a service per bounded context is tidy on a
  whiteboard and three repos plus a broker to debug in practice. Clean
  architecture must earn its cost.

## Valid reasons to leave the boring path

The boring option has a measured cap, or was tried and failed for a reason you
can state, or a capability is irreplaceable (vector search, GPU work,
real-time collaboration). "Someone wants to learn it" and "the docs are
nicer" are not reasons.

## Anti-patterns

Starting with Postgres plus a document store plus a cache; microservices from
day one; JWT for everything because "stateless is cleaner"; a new framework
adopted mid-project without a retirement plan for the old one.

## Usage

**When it loads:** someone proposes adding or switching infrastructure,
language, framework or architecture style, before the ADR options table is
written.

**Example invocations**

- "Perlu pindah ke Kafka atau cukup tabel job di Postgres?"
- "Challenge this proposal to add MongoDB next to our Postgres."
- "Apakah kita butuh microservices untuk tim 3 orang?"

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| proposal | required | the technology or pattern proposed | - (ask if missing) |
| evidence | optional | measured numbers, incident links | ask for them |
| verdict_style | optional | short, with-alternative-steps | with-alternative-steps |

**Worked example.** Proposal: add a message broker for email sending, currently
about 2,000 emails a day. Q1: no measured problem, the cron job is just
slow-looking. Q2: a Postgres-backed queue library with a worker process in the same
deploy (retry, backoff and dead-letter come with it). Q3: a broker adds backup, upgrade and monitoring
work for a two-person team. Q4: nobody is on call for it. Verdict: stay
boring; revisit when sustained volume or a second consumer appears, and
record that trigger in the ADR.
