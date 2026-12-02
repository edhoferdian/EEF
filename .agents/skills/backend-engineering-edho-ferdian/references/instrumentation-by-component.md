# Instrumentation by component

Decide what a component emits while designing it. Adding instrumentation
after the first incident means a redeploy during the incident. The goal is
simple: someone paged at night can tell what is happening, what just
happened, whether it is healthy, and where a request went, without shell
access to the host.

Dashboards and alert wiring for the operations side live in
`deployment-ops-edho-ferdian` → `references/observability.md` (its
operator-question layout is the source for panel order); this file is
what the code itself must emit.

## Choose by component type

| Component | Metrics to emit | Log at |
|---|---|---|
| HTTP/RPC handler | rate and errors by route, latency histogram (watch p50, p95, p99) | request entry/exit, failure |
| Queue worker | queue lag (age of oldest message), throughput, retry rate, dead-letter rate | job start/finish/fail, dead-letter |
| Event consumer | lag per partition, processed/s, poison-message count | consume, skip with reason |
| Cron / batch | last-success timestamp, duration, rows processed, exit status | run start, run end, per-batch progress |
| Outbound integration | call rate and error rate by remote status class, p95 latency per remote | each failed call, breaker open/close |
| CLI / admin script | exit code, rows changed | operator, arguments (redacted), outcome |

Test: if you cannot draw a dashboard for the component without writing new
instrumentation, it is not done.

## Logs

- Structured (JSON), one line per business event, named in past tense:
  `invoice.created`, `payment.failed`, `job.dead_lettered`.
- Always: level, UTC timestamp, service, version, environment, trace id.
- Context ids that matter: user, tenant, request, job, event.
- Log at boundaries, not inside loops. A line per iteration floods storage;
  aggregate into a metric.
- Levels mean something: `error` should be page-worthy. A caller's bad input is
  not an error of yours.
- Redact secrets and personal data in the logger, not by memory.

## Trace propagation

One id end to end: read the incoming trace header or create one, pass it to
DB logging context, queue messages and outbound calls, and put it on every log
line. Do not mint a new id per layer.

## Health signals

Liveness answers "is the process stuck" (cheap, restarts on failure).
Readiness answers "can it serve" and does touch dependencies (a real query,
a cache ping, a broker ping). A dependency blip should fail readiness and
keep liveness green; restarting the process is the wrong cure.

## Cardinality

Labels are for bounded sets: route, method, status class, remote name. User
id, order id and raw URLs as labels create one time series each and blow up
storage. Put high-cardinality ids in logs and traces instead.

## Usage

**When it loads:** step 6 of the component design gate, or when asked what to
log/measure for a worker, cron, consumer or integration.

**Example invocations**

- "Metrik dan log apa yang harus ada di worker antrian ini?"
- "What should the nightly import job emit so we know it silently stopped?"
- "Tambah instrumentasi ke integrasi WhatsApp tanpa label yang meledak."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| component | required | handler, worker, consumer, cron, batch, integration, cli | - (ask if missing) |
| backend | optional | otel, prometheus, vendor-specific, none-yet | whatever the project already uses |
| pii | optional | none, present | present: redact at the logger |

**Worked example.** Nightly import cron. Emits: `import.run_started` and
`import.run_finished` log lines with rows read, rows written and rows
skipped; gauge `import_last_success_timestamp`; histogram of run duration;
counter of skipped rows by reason. Alert: last success older than 26 hours
(missed run) and skipped-row ratio above an agreed threshold (upstream format
changed). No per-row log lines; skipped rows go to an audit table with the
source row number. Trace id is generated at run start and carried into the
provider calls.
