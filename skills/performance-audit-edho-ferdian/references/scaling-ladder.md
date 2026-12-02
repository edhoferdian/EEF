# Scaling ladder

When a backend is slow or about to face more load, climb in order. Skipping a
rung means paying the operational cost of a later one while the cheap fix is
still on the table. This file orders the levers; measuring comes first
(`references/backend-latency-and-throughput.md`,
`references/database-query-profiling.md`). Architecture-level tiers (10x, 100x,
1000x) are `system-design-edho-ferdian`'s `references/nfr-and-scaling.md`.

## Before the ladder: three numbers

1. **Load:** requests per second at peak, concurrent users, payload and data
   volume now and in 18 months. Ask if unknown.
2. **Target:** a latency or throughput figure that counts as done.
3. **Bottleneck axis:** CPU, memory, DB connections, disk I/O, network, a
   third-party limit. Name one with evidence. A cure for the wrong axis is
   worse than none.

## The ladder

| Rung | Lever | Check before moving up |
|---|---|---|
| 1 | Make the query fast: index, rewrite, fetch fewer rows, remove N+1 | explain plan shows an indexed path; query count per request is flat |
| 2 | Pool connections | pool size times instances stays under the database's connection limit; use a pooler where needed |
| 3 | Resize the boring layer: larger database, more app CPU | utilization graphs show the resource is actually saturated |
| 4 | Read replica for reporting and long reads | replica lag is tolerable for those reads |
| 5 | Cache the expensive read, with an invalidation story | hit rate measured; stale reads acceptable |
| 6 | Partition the work: queue per tenant, tables by time | hot key or hot table proven |
| 7 | Distribute: sharding, multi-region, eventual consistency | you have numbers showing rungs 1-6 are exhausted |

A single well-indexed database on a mid-size machine serves far more than most
teams assume; most real systems stop at rung 3 to 5.

## Load tiers

Numbers are rough orders of magnitude, not limits. These descriptive load
tiers differ from the 10x/100x/1000x growth tiers in
`system-design-edho-ferdian` → `references/nfr-and-scaling.md`; use that file
for architecture decisions and this one for tuning an existing service.

| Tier | Rough load | Typical posture |
|---|---|---|
| Trickle | under 1 req/s | boring monolith, one database, no cache |
| Steady | tens to hundreds req/s | pooled DB, every hot query indexed, replica if reporting hurts |
| Heavy | thousands req/s | hot-path budgeting, caching, partitioned queues |
| Big | tens of thousands and up | measured, specialised: sharding, edge caching |

Most services are Trickle or Steady and designed as Heavy.

## Cache rules at rung 5

Cache what is expensive and slow to change, not every row. Decide the
invalidation first (TTL-only for stale-tolerant data, event-driven otherwise).
Guard stampedes with single-flight, jittered TTLs or stale-while-revalidate.

## Report format

For each rung tried: before and after numbers on the same workload, and the
rung you stopped at with the reason. Use `references/audit-output-format.md`.

## Usage

**When it loads:** a backend is slow or must handle more load and the question
is "what do we do first".

**Example invocations**

- "API kami melambat saat ramai, urutan perbaikannya apa?"
- "Do we need Redis or just an index?"
- "Perlu sharding atau belum untuk 500 req/s?"

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| peak_load | required | requests per second or jobs per minute | - (ask if missing) |
| target | optional | e.g. "p95 under 300 ms" | ask |
| bottleneck | optional | cpu, memory, db-connections, io, network, third-party | measure first |
| start_rung | optional | 1 to 7 | 1 |

**Worked example.** Report endpoint p95 is 2.4 s at 40 req/s. Profile shows
one query doing a sequential scan on 3M rows (rung 1); adding a composite
index brings p95 to 280 ms, which meets the 300 ms target. Stop at rung 1; do
not add a cache. Note the next trigger: connection count when instances go
past the pool budget (rung 2).
