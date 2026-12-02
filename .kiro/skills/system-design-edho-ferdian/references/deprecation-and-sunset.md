# Deprecation and sunset

Removing or replacing a system, API or feature is a design decision with its
own steps. The schema-level mechanics (expand, backfill, contract) are in
`data-layer-patterns-edho-ferdian` → `references/migrations.md`; this file is
the decision and the consumer-facing process around it.

## Should it be deprecated at all?

1. Does it still give unique value? If yes, maintain it.
2. How many consumers depend on it? Quantify from logs, not memory.
3. Does a replacement exist and is it proven in production? If not, build it
   first.
4. What does migration cost each consumer? Automate it if it is trivial.
5. What does keeping it cost (security risk, engineer time, complexity)?

For HTTP APIs the signalling mechanics (`Sunset` header, `410 Gone` after the
date, version policy) are in `api-design-edho-ferdian` →
`references/rest-conventions.md` §8; use them rather than inventing a scheme.

## Advisory or compulsory

| Kind | Use when | Mechanism |
|---|---|---|
| Advisory | the old system is stable, migration is optional | warnings, docs, nudges; consumers move on their own time |
| Compulsory | security risk, blocks progress, or cost is unsustainable | a dated removal, with migration tooling, docs and support |

Default to advisory. A compulsory deadline without tooling and a guide is just
an announcement.

## Process

1. **Replacement ready:** covers all critical use cases, documented, proven.
2. **Announce:** one notice stating status and date, replacement, removal date
   (or "none yet"), reason, migration steps, and who to ask. Send it where
   consumers actually look; for an API also add runtime signals (a deprecation
   response header, a log warning per call).
3. **Measure:** track remaining consumers (by caller id or key) and report the
   number at fixed intervals.
4. **Migrate:** help the biggest consumers first; provide a codemod or script
   where changes are mechanical.
5. **Brownout (compulsory only):** short planned outages before the final date
   to flush out forgotten callers.
6. **Remove:** delete code, tests, config, docs and flags; drop data last, after
   a verified backup and a retention check.
7. **Close:** delete the deprecation notices; they have done their job.

Strangler pattern for a legacy service: route a slice of traffic to the
replacement, compare results, widen the slice, retire the old path when the
slice is everything.

## Verification checklist

- Replacement proven and complete for critical cases.
- Migration guide exists with concrete steps.
- Metrics show zero active consumers.
- Old code, tests, docs and config are gone; no references remain.
- Data retention and deletion obligations handled.

A public API usually needs a longer window than the 90 days used in the
example, which is for non-public consumers.

## Usage

**When it loads:** retiring an endpoint, library, service or feature;
planning a sunset date; migrating consumers to a replacement.

**Example invocations**

- "Rencanakan sunset untuk API v1 dan migrasi ke v2."
- "How do we retire the old reporting service without breaking clients?"
- "Buat pengumuman deprecation untuk endpoint /legacy/export."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| target | required | what is being retired | - (ask if missing) |
| kind | optional | advisory, compulsory | advisory |
| consumers | optional | count or list | measure from logs |
| deadline | optional | date | none for advisory; required for compulsory |

**Worked example.** `/v1/export` replaced by `/v2/export`. Logs show 9 callers,
two of them 90% of traffic. Non-public consumers you can contact, compulsory, 90 days: notice with the migration
steps and a response header carrying the removal date on every v1 call; the
two big callers get a migration PR; a one-hour brownout at day 75; removal at
day 90 when the caller count is 0 for two weeks. Then delete the handler,
tests and docs and the notice.
