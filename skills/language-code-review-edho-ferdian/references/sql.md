# Language Lens — SQL

**FOLD-M.** Medium-depth and plausible; not yet verified against a project
of Edho's own.

**Detect.** `.sql` files, a `migrations/` directory of SQL, `schema.sql`/
`structure.sql`, `dbt` models (`dbt_project.yml`), or SQL held in string
literals/query builders in scope. Dialect from the driver or file header:
PostgreSQL, MySQL/MariaDB, SQLite, SQL Server; state which one you assume.

**Boundary — read before flagging anything.** The general skill already has
`database-lens.md` (EXPLAIN-first query review, index and schema checks) and
`data-layer-patterns-edho-ferdian` covers ORM-level patterns. SQL injection
via concatenation is owned by the general SEC checklist. This lens covers
**SQL as a language**: semantics that silently return wrong rows, dialect
traps, migration safety, and set-based style. When `database-lens.md` is
active, do not double-report an index or N+1 finding; cite it.

**Code placement.** Findings land as **CQ-22 (SQL semantics and migration
anti-patterns)** under Domain 1; slow-query claims go to PERF with the
`EXPLAIN` evidence required by `database-lens.md`.

---

## Ground-truth commands

```bash
sqlfluff lint path/ --dialect postgres            # style and many correctness rules
sqlfluff fix --dialect postgres path/ --check     # what the fixer would change
psql -X -c "EXPLAIN (ANALYZE, BUFFERS) <query>"   # PostgreSQL plan, on a copy, never on prod writes
mysql -e "EXPLAIN ANALYZE <query>"                # MySQL 8.0.18+
sqlite3 db.sqlite ".read migration.sql" "PRAGMA foreign_key_check;"
dbt build --select state:modified+                # when dbt is used
pg_dump --schema-only dbname > before.sql         # diff before/after a migration
```

`EXPLAIN ANALYZE` executes the statement: only run it on a read query or a
disposable copy.

---

## Lens criteria

### CRITICAL

- **`UPDATE`/`DELETE` without a `WHERE`**, or with a join/condition that can
  match more rows than intended; no transaction or row-count guard in a
  migration or script. **CQ-22.**
- **Irreversible migration with no rollback plan**: `DROP COLUMN`, `DROP
  TABLE`, type narrowing, or a destructive backfill in the same migration
  that deploys code still reading it. Expand/contract in separate releases.
  **CQ-22.**

### HIGH

- **NULL semantics**: `col = NULL` (never true), `NOT IN (subquery)` where the
  subquery can return NULL (returns no rows), `COUNT(col)` vs `COUNT(*)`,
  aggregates ignoring NULL, `NULL` in `UNIQUE` columns (dialect-specific).
  Use `IS NULL`, `NOT EXISTS`, `IS DISTINCT FROM`. **CQ-22.**
- **Join fan-out**: joining a one-to-many table and then `SUM`/`COUNT` the
  parent's columns, inflating totals; or `LEFT JOIN` whose right-side filter
  in `WHERE` turns it into an inner join (move it to `ON`). **CQ-22.**
- **`SELECT *`** in a view, a `INSERT ... SELECT`, or application code that
  maps by position, so adding a column breaks it silently. **CQ-22.**
- **Locking migration on a large table**: `ALTER TABLE ... ADD COLUMN ...
  DEFAULT` on an old engine version, index creation without `CONCURRENTLY`
  (PostgreSQL), a `NOT NULL` added with a table rewrite, no `lock_timeout`.
  Check the engine version's behaviour. **CQ-22.**
- **Missing constraints the data model implies**: no foreign key, no `NOT
  NULL`, no `CHECK`, no unique constraint for a "natural key" enforced only by
  application code. **CQ-22.**
- **Implicit conversion defeating an index**: comparing a `varchar` column to
  a number, wrapping the indexed column in a function (`WHERE DATE(created_at)
  = ...`, `LOWER(email) = ...` without a functional index). **CQ-22.**
- **Non-deterministic pagination**: `LIMIT/OFFSET` without a unique tiebreaker
  in `ORDER BY`; deep `OFFSET`. Prefer keyset pagination. **CQ-22.**
- **Money or exact values in floating types** (`FLOAT`, `DOUBLE`); use
  `NUMERIC(p,s)` or integer minor units. **CQ-22.**

### MEDIUM

- **Timestamps without time zone** where events from several zones are
  stored (`timestamp` vs `timestamptz`; MySQL `DATETIME` vs `TIMESTAMP`).
  **CQ-22.**
- **Correlated subquery per row** where a join or window function is clearer
  and cheaper (confirm in the plan before claiming it). **CQ-22.**
- **`DISTINCT` used to hide a join fan-out**; `UNION` where `UNION ALL` is
  intended (the dedup costs a sort). **CQ-22.**
- **`ORDER BY 1`/`GROUP BY 2` positional references** in maintained queries;
  unaliased columns; inconsistent keyword case and no formatter. **CQ-22.**
- **Reserved words or mixed-case quoted identifiers** that force quoting
  everywhere. **CQ-22.**
- **Transactions**: a multi-statement change with no transaction, or a long
  transaction holding locks across a network call; wrong isolation level for
  the invariant (read-modify-write without `SELECT ... FOR UPDATE` or an
  atomic `UPDATE ... SET x = x + 1`). **CQ-22.**
- **Soft delete without a partial unique index**, so a deleted row blocks
  re-creation. **CQ-22.**
- **Triggers or stored procedures doing hidden work** with no test and no
  mention in the application layer. **CQ-22.**

---

## Testing lens

- Run migrations up and down on a copy of production-shaped data (row counts
  matter for lock time), in CI.
- Test queries against the real engine (Testcontainers, a CI service), not
  SQLite standing in for PostgreSQL, because semantics differ.
- For dbt: `unique`, `not_null`, `relationships` and `accepted_values` tests
  on every model that is joined to.

---

## False-positive traps

- `SELECT *` inside an `EXISTS (...)` subquery or a CTE that feeds an explicit
  column list is harmless.
- `OFFSET` on a small, bounded admin table is fine.
- `NOT IN` over a literal list or a `NOT NULL` column is correct.
- A non-concurrent index build on an empty or new table, or in a maintenance
  window the PR names, is acceptable.
- `DISTINCT` on a column set that is legitimately a projection is not hiding
  a fan-out; check the join cardinality first.

## Escalate to general domain when…

- Any query is built from user input: general SEC checklist and
  `security-review-edho-ferdian`.
- Index choice or slow query proof is needed: `database-lens.md` and
  `performance-audit-edho-ferdian`.
- Schema and ORM design questions: `data-layer-patterns-edho-ferdian`.

---

## Usage

**When it loads.** `.sql` files, migrations, dbt models, or substantial SQL in
code strings.

**Example invocations.**

- ID: "review migrasi SQL ini, aman buat tabel besar?"
- ID: "cek query laporan ini, totalnya kok kebanyakan"
- EN: "review this PostgreSQL migration for locking and rollback"
- EN: "audit these queries for NULL and join semantics"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `dialect` | recommended | `postgres`, `mysql`, `sqlite`, `sqlserver`, `bigquery`, `other` | inferred, stated in the report |
| `table_size` | optional | approximate rows, e.g. `50M`; raises migration findings | unknown |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```sql
-- migration 042
ALTER TABLE orders ADD COLUMN status text NOT NULL DEFAULT 'new';
CREATE INDEX idx_orders_user ON orders (user_id);

SELECT u.id, SUM(o.total) AS spent, COUNT(i.id) AS items
FROM users u
JOIN orders o ON o.user_id = u.id
JOIN order_items i ON i.order_id = o.id
WHERE u.id NOT IN (SELECT user_id FROM blocked);
```

- **[HIGH, CQ-22]** `CREATE INDEX` without `CONCURRENTLY` blocks writes on a
  large `orders` table; use `CREATE INDEX CONCURRENTLY` outside a
  transaction. Confirm table size and engine version.
- **[HIGH, CQ-22]** Joining `order_items` multiplies each order's `total` by
  its item count, so `SUM(o.total)` is inflated; aggregate items in a
  subquery first.
- **[HIGH, CQ-22]** `NOT IN (SELECT user_id ...)` returns nothing if
  `blocked.user_id` has one NULL; use `NOT EXISTS`. The `ADD COLUMN ... DEFAULT`
  is metadata-only on PostgreSQL 11+, so it is fine there.
