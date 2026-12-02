# MyBatis (lens ready for a future Java project)

**Status:** no Java/MyBatis project exists in the ecosystem yet. This file is
prepared guidance, loaded only when one appears (a Spring Boot service or a
legacy MyBatis codebase). Do not apply it to a JPA project; that is
`references/jpa.md`. Reviewing existing mapper code is
`language-code-review-edho-ferdian`'s Java lens; security of untrusted input
and access control is `security-review-edho-ferdian`.

Choose MyBatis when SQL control and explicit mappings matter. Keep SQL
readable, mapper contracts small, and business transactions in the service.

## Shape

```text
Controller / batch job -> Service (transaction boundary) -> Mapper -> Database
```

- Register mappers one way per project (per-interface annotation or one
  package scan), not both.
- The XML namespace equals the mapper interface's fully qualified name; each
  statement has a stable, descriptive id. Treat a mapper as a small
  persistence API you can test alone.
- Return typed projections for known shapes instead of loose maps.
- Schema changes live in migrations (`references/migrations.md`). A mapper
  never creates or alters tables at startup.

## Parameter binding

- `#{...}` binds a prepared-statement parameter; use it for every value.
- `${...}` splices raw text. Allow it only for an identifier chosen from a
  closed, application-owned map (sortable columns, direction). User input is
  never passed to it, not even "validated" input.
- Tenant id comes from the authenticated principal, never from a request
  field, and stays as a predicate in the SQL as the last line of defense.
- `LIKE` patterns: bind the pattern as a parameter, escape wildcards in user
  text.

## Result mapping

- Aliases or `mapUnderscoreToCamelCase` for simple projections; an explicit
  result map once joins or nested collections appear.
- Nested collection via join: one query, grouped by the parent key. Nested
  select per row looks tidy and is the N+1 source; use it only for tiny sets,
  and check the executed SQL count in tests.
- Select the columns you need, not `SELECT *`, so a schema addition cannot
  change a mapping.

## Dynamic SQL

- Use `where`/`set` elements so stray `AND` and commas disappear.
- Keep each dynamic statement small; if a statement has more than a few
  conditional branches, split it into named statements.
- An `IN` list over a large collection needs a size cap or chunking; databases
  limit parameter counts.

## Transactions, batching, paging

- Transaction annotation lives on the service method, not the mapper.
  Read-only methods are marked read-only.
- Batch writes with a batch executor or chunked multi-row statements (a few
  hundred rows each), committing per chunk for large imports, with the job
  made resumable.
- Paging: keyset (seek) pagination for large tables; offset paging only for
  small, bounded lists. A count query on a big table is its own cost.
- Second-level cache is off unless there is a measured read-heavy, rarely
  updated entity and a clear invalidation story.

## Usage

**When it loads:** only once a Java project using MyBatis is in scope.

**Example invocations**

- "Rancang mapper MyBatis untuk modul pesanan dengan pagination."
- "How should I do sort by a user-chosen column safely in MyBatis?"
- "Kenapa query daftar ini jadi N+1 setelah pakai nested select?"

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| style | optional | xml, annotation, mixed-legacy | xml for non-trivial SQL |
| framework | optional | spring-boot, plain, legacy-xml | spring-boot |
| engine | optional | postgres, mysql, other | ask when unknown |
| page_mode | optional | keyset, offset | keyset for large tables |

**Worked example.** Sortable user list. The service maps the requested sort
key through a fixed map (`name` to `display_name`, `created` to `created_at`),
falling back to `created_at`, and passes the resulting identifier plus a
`DESC`/`ASC` literal to the mapper. The mapper binds `tenantId` and `limit`
with `#{}` and uses `${}` only for the two allowlisted fragments. Paging is keyset and must follow the ORDER BY: for
`ORDER BY created_at DESC, id DESC` the predicate is
`(created_at, id) < (#{lastCreated}, #{lastId})`; for ASC it flips to `>`, and
mixed directions need an expanded OR form instead of a row comparison. Add a
composite index in the same column order and direction. On MySQL, row-value
comparisons may not use the index as expected on some versions, so confirm
with EXPLAIN and fall back to the expanded form
(`created_at < ? OR (created_at = ? AND id < ?)`) if it does not.
