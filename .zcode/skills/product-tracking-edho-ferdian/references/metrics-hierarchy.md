# Metrics hierarchy

Events are raw material. Decide the metrics first, then check the events can
produce them.

## Three levels

| Level | What | Example | Review cadence |
|---|---|---|---|
| North Star | the one number that tracks delivered value to customers | weekly active teams that completed a core action | monthly |
| L1 health | 4 to 6 numbers that explain movement in the North Star: acquisition, activation, engagement, retention, revenue | activation rate, week-4 retention | weekly |
| L2 diagnostics | breakdowns used only when an L1 number moves | activation by signup source | on demand |

A metric without an owner, a target, and a status is a decoration. Write each as
a scorecard row: **metric, definition (formula and window), target, current,
status (on track, watch, off track), owner**.

## Choosing the North Star

1. It reflects value received, not activity for its own sake (messages sent
   is activity; conversations resolved is value).
2. It moves when the product gets better and can be influenced by the team.
3. It can be computed from planned events; if it cannot, add the missing event
   to the plan, not a proxy.

## Dashboard anti-patterns

Vanity totals with no window, more than a dozen tiles on the top view, metrics
with different definitions on different dashboards, charts without a target
line, retention shown only as a single average (use cohorts).

## Cadence

Weekly: L1 scorecard in the team meeting. Monthly: North Star and the
experiments that moved it. Quarterly: re-check that the metric set still
matches the strategy; drop what nobody acts on.

## Usage

| You say | Parameters |
|---|---|
| "metrik apa yang layak dipantau?" | `product_model` (default: `docs/tracking/product.md`), `top_n` (default 8) |
| "bikin scorecard mingguan" | `period` (default weekly), `format` (default table in reply) |

Example row: `Activation rate | accounts that create their first report within 7
days of signup / accounts created | 45% | 38% | watch | growth lead`. The
plan must then contain `account.created` and `report.created` with an account
id, or the metric cannot be computed.
