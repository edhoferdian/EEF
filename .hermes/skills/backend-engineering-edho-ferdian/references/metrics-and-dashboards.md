# Metrics and dashboards (backend side)

Numbers in the examples are illustrative. Low-priority companion to `references/instrumentation-by-component.md`.
That file says what to emit; this one says how to turn it into a dashboard
and a small set of alerts. The operations half (panel layout, severity
classes) is `deployment-ops-edho-ferdian` → `references/observability.md`.

## Start from questions

A dashboard answers the questions an operator asks, in order:

1. Is it up and serving? (traffic, error ratio)
2. Is it fast enough? (latency percentiles against the target)
3. Is work piling up? (queue age, in-flight jobs)
4. What is it waiting on? (dependency latency and errors, pool saturation)
5. What changed? (deploy markers, config changes)

One row of panels per question; if a panel answers none, delete it.

## Metric types

- **Counter** for things that only grow (requests, errors); chart as a rate.
- **Gauge** for current values (queue depth, in-flight, last success time).
- **Histogram** for durations; alert on percentiles, never on averages.

## Alerts

- Alert on symptoms users feel (error ratio, latency, stale data) before
  causes (CPU).
- Every alert has an owner, a threshold with a reason and a runbook link. An
  alert nobody acts on is deleted or demoted.
- Staleness alerts for scheduled work: "last success older than expected
  interval plus slack".
- Page only for what needs a human now; the rest goes to a ticket queue.

## Guardrails

- Label values from bounded sets only (see the cardinality note in the
  instrumentation file).
- Define the target before the panel: "p95 under 300 ms" beats a chart with no
  line.
- Record the dashboard definition as code or an exported file, not only in a
  UI.

## Usage

**When it loads:** after instrumentation is chosen and someone wants a
dashboard or alert set for a backend service.

**Example invocations**

- "Buatkan panel dashboard untuk service antrian ini."
- "Which alerts should a nightly batch job have?"
- "Rapikan dashboard yang isinya 40 panel tanpa target."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| component | required | handler, worker, cron, integration | - (ask if missing) |
| stack | optional | prometheus-grafana, cloud-native, other | whatever exists |
| paging | optional | page, ticket, none | ticket |

**Worked example.** Queue worker. Row 1: jobs completed per second and
failure ratio. Row 2: age of the oldest queued job with a 5-minute target
line. Row 3: retry and dead-letter counts. Row 4: downstream provider latency
p95 and error rate. Alerts: oldest job age above 10 minutes for 5 minutes
(page); dead-letter count rising (ticket). Both link to the runbook.
