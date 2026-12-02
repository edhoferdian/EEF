# Schema invariants

The schema is the contract; application code is a suggestion. Whatever can be
wrong in the data will eventually be wrong unless the database refuses it.
Design-time guidance, same boundary as the rest of this directory: auditing an
existing schema is `code-review-edho-ferdian`'s database lens.

## Four questions before any CREATE or ALTER

1. **Invariant:** what must never be false for this row? (`total >= 0`,
   status in a fixed set, `end_at > start_at`, exactly one of A or B set.)
2. **Enforcement:** which database feature carries it? NOT NULL, UNIQUE,
   CHECK, FOREIGN KEY, partial unique index, exclusion constraint, generated
   column. "In the service layer" is only acceptable for rules the database
   cannot express, and then it needs a test.
3. **Ownership and lifecycle:** who creates, mutates and deletes the row;
   which states exist and which transitions are legal.
4. **Shape in 18 months:** how does it query at 100x the rows with the
   expected access paths?

## Reflexes

| Topic | Default |
|---|---|
| Nullability | NOT NULL unless absence has a distinct meaning. Null means "unknown", so model "not set yet" as a state. |
| Types | money as exact decimal or integer minor units, never float; timestamps as timezone-aware, UTC at the boundary; free text only for real free text; a constrained set for fixed values. |
| References | every reference is a foreign key with a deliberate `ON DELETE`; index the child side (Postgres does not create it for you). |
| Public ids | time-ordered UUIDs or similar for anything exposed; sequences stay internal. See `references/postgres.md` for key choice. |
| Uniqueness | a unique index is both a constraint and a lookup path; prefer partial unique indexes for "one active row per owner". |
| State machines | store the state, constrain the values, and enforce legal transitions in one place (a function or trigger), not scattered updates. |
| Audit | rows that carry money, contracts or permissions keep created/updated by and at, plus a history table or append-only event log. |
| Tenancy | tenant id NOT NULL, indexed, part of unique keys where uniqueness is per tenant. |

## Soft delete

Default to not soft-deleting: a forgotten `deleted_at IS NULL` is a privacy
leak and complicates every join. Prefer, in order: hard delete when the row
has no afterlife; an archive table when history is needed; an explicit status
value where every query opts in. Use soft delete only when retention rules
force it, with views or partitioning so the filter cannot be forgotten.

## Indexes belong in the same change

Add the index in the same migration as the column or constraint it serves:
foreign keys, the `WHERE` of any hot query, and the `ORDER BY` of any list.
Changing an invariant on existing data follows the expand-contract path in
`references/migrations.md` (add as not-validated, backfill, validate).

## Usage

**When it loads:** designing a table or a model, or deciding where a rule
should live (schema vs code).

**Example invocations**

- "Rancang tabel pesanan dengan status dan aturan transisinya."
- "Which constraints should this subscriptions table have?"
- "Aturan 'satu langganan aktif per user' sebaiknya di mana?"

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| engine | optional | postgres, mysql, other | postgres |
| entity | required | the table or model being designed | - (ask if missing) |
| tenancy | optional | single, multi | single |
| existing_data | optional | none, present | none; present switches to expand-contract |

**Worked example.** `subscriptions(user_id, plan_id, status, starts_at,
ends_at)`. Invariants: status limited to `active|paused|ended`; `ends_at` null
or after `starts_at` (CHECK); at most one active subscription per user, which
is a partial unique index on `user_id` where status is active; both foreign
keys indexed; `ON DELETE RESTRICT` on the plan so a plan with subscribers cannot be
deleted. Application code then never needs "check no other active
subscription": the insert fails, and the handler maps that unique violation
to a stable conflict error.
