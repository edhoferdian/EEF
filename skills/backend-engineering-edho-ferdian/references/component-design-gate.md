# Component design gate

A short design pass before the first line of a server-side component. It
exists because the cheap moment to find a missing idempotency rule or an
unowned failure path is before there is code to defend.

Applies to anything that runs on a server: endpoint, worker, queue consumer,
cron job, CLI or admin script, batch/ETL job, outbound integration, daemon,
webhook handler, data-layer code.

## Scale the depth to the stakes

The gate is a thinking habit, not a template to render.

| Stakes | Example | Depth |
|---|---|---|
| Trivial | health check, read-only lookup | one line per question, folded into your reasoning |
| Normal | CRUD endpoint, a notifier | a short paragraph or a five-line list per question |
| High | payments, deletes, permissions, anything touching money or other tenants | written answers, reviewed by the user before code |

If the design has a real choice in it, or the user asked for a design note,
show the structured form below. Otherwise do the thinking silently and give a
10-20 line summary before implementing.

## Step 1 — Classify the component

The type decides which questions matter most. Say it out loud, plus the
expected peak load ("endpoint at 5 req/s" and "at 5000 req/s" are different
designs; ask if unknown).

| Component | Time budget | How it fails | Concurrency |
|---|---|---|---|
| Sync endpoint | tens to hundreds of ms | 4xx / 5xx | one request per thread/task |
| Queue worker | seconds to minutes | retry, then dead-letter | N workers pulling |
| Event consumer | sub-second to seconds | redelivery, poison message | partitioned, order may matter |
| Cron / scheduler | irrelevant per run | missed run, overlapping run | one or many, needs a lock rule |
| CLI / admin script | irrelevant | exit code, half-finished run | one operator at a time |
| Batch / ETL | minutes to hours | resumability, re-run safety | bounded parallelism |
| Daemon | continuous | crash, reconnect | one process per node |
| Outbound integration | bounded by the remote | remote 4xx/5xx/timeout, unknown state | caller's concurrency |

## Step 2 — Data and invariants

List entities, ownership, lifecycle (states and legal transitions) and the
invariants that must never be false. Anything the schema can enforce
(NOT NULL, UNIQUE, CHECK, FK) goes in the schema, not in service code. Detail:
`data-layer-patterns-edho-ferdian` → `references/schema-invariants.md`.

## Step 3 — Failure modes, per component type

For each failure write: detect, surface, recover. Typical lists:

- Endpoint: bad input, missing auth, conflict, upstream timeout, DB error.
- Worker/consumer: transient (retry), permanent (dead-letter), poison
  message (alert and skip), partial side effect (needs idempotency).
- CLI/script: bad args, interrupted run (must leave state consistent),
  resumable on re-run.
- Batch: bad row (audit and skip), upstream format change (fail loud).
- Cron: previous run still going, missed window (catch up or drop).
- Outbound call: remote permanent rejection such as 400/404/422 (do not
  repeat), transient failure such as 5xx, 429, 408 or `Retry-After` (retry with
  backoff and jitter), timeout (outcome unknown, so an idempotency key is required).

Error taxonomy and retry layering: `references/error-and-resilience.md`.

## Step 4 — Authorization

Name the principal, the scope and the resources. "Any logged-in user" is not
an answer. Details and the model choice: `references/authn-authz-design.md`.

## Step 5 — Replay, concurrency, ordering

One sentence each: what happens if this runs twice; what happens if two
instances run at once (row lock, advisory lock, version column, partition by
key, or accepted last-write-wins with a stated reason); what happens if event
N+1 arrives before N. Queue-side detail: `references/jobs-and-queues.md`.

## Step 6 — Observability

What does a stranger need at 3 a.m.? Logs at the boundary, the right
metrics for the component type, a readiness signal that exercises dependencies (liveness stays cheap).
Choice by component: `references/instrumentation-by-component.md`.

## Pre-mortem

Before approving the design, assume it shipped and failed badly in a month.
Write down the three most plausible causes of that failure, and for each one
either a mitigation in the design or an explicit "accepted, because...". Look
for causes that sit outside your component: a dependency changing behaviour,
volume ten times the estimate, an operator doing the obvious wrong thing.
A pre-mortem with no uncomfortable entry has not been done.

## Structured form (when a design note is warranted)

```
Component: <name> — <type>, <expected load>
Data: entities, invariants (and where each is enforced), schema change?
Failures: table of failure | detect | surface | recover
AuthZ: principal, scope, enforcement point
Replay/concurrency: one line each, idempotency key contract
Observability: logs, metrics, readiness/liveness
Build order: small phases, each shippable
Pre-mortem: three causes, three answers
Open questions
```

Pick a direction wherever there is a real choice; name the alternative in
one line instead of presenting three options with no recommendation.

## Red flags — stop and return here

- A query was written before step 2.
- "We'll handle errors later" was said or implied.
- The component sends mail, moves money or calls a third party and step 5
  was skipped.
- A try/catch with no log, no metric and no recovery.

## Usage

**When it loads:** before building any new server-side component or when
asked to design one; skipped for edits inside an already-designed component.

**Example invocations**

- "Sebelum coding, rancang dulu worker pengirim invoice" — high stakes, full form.
- "Design gate for a new webhook handler from the payment provider."
- "Cek desain endpoint /health sebelum ditulis" — trivial, one line per step.

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| component | required | endpoint, worker, consumer, cron, cli, batch, daemon, integration | - (inferred from the request) |
| stakes | optional | trivial, normal, high | normal; high when money, deletes, permissions or other tenants are touched |
| expected_load | optional | free text, e.g. "5 req/s peak" | ask once if unknown |
| output | optional | inline, design-note | inline unless a real choice exists |

**Worked example.** Request: a nightly job that emails overdue-invoice
reminders. Classified as cron + outbound integration, normal stakes, about
2,000 invoices a night. Invariant: one reminder per invoice per day, enforced
by a unique row in `reminder_log(invoice_id, sent_on)`. Failure: provider
timeout leaves the outcome unknown, so the log row is written first with
status `pending` and the provider call carries the row id as its idempotency
key. A crash can leave a `pending` row behind, so each run first reconciles
stale pending rows (older than a timeout) by asking the provider about that
key and marking them sent or retrying them; a pending row never blocks a retry
forever. Overlap: a Postgres advisory lock makes a second run exit immediately.
Metrics: last-success timestamp, rows processed, provider error rate.
Pre-mortem cause #1: provider rate limit at month-end volume; mitigation is
batching with a cap per minute. Numbers here are illustrative. Build order: log table, sender behind a port,
job runner, alert on stale last-success.
