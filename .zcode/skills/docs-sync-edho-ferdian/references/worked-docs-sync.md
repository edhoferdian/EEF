# Worked Example: syncing docs after a feature ships

## The ask

"Fitur export CSV sudah rilis. Update dokumentasi dan sinkronkan README."

## Step 1: detect

- `git log --oneline -- src/export/` shows 6 commits since the last README
  change.
- Grep for `export` and `src/export` in `README.md` and `docs/` finds the
  README's Usage section and `docs/api.md`.
- `docs/CODEMAPS/` exists, so this is a refresh, not a first generation.

## Step 2: refresh the codemap

Read `src/export/` first, then update `docs/CODEMAPS/export.md`: key modules,
data flow, entry points. The "Last Updated" date is set to today. The
dependency section: `salak` is not on PATH, so it reads "Deferred — Salak not
installed" and no import scan is attempted.

## Step 3: validate freshness

```bash
# 1. path check: the script in references/automated-checks.md section 1, run on README.md and docs/api.md
lychee --offline README.md docs/       # 2. relative links
node --check docs/snippets/export.js   # 3. the snippet the README quotes
```

Findings:

| Doc | Finding | Evidence | Fix |
|---|---|---|---|
| README.md:57 | Path moved | `src/lib/csv.ts` now `src/export/csv.ts` (`git log --follow`) | Update path |
| docs/api.md:23 | Flag removed | `--delimiter` absent from `app export --help` | Remove the row |
| README.md:61 | Staleness unclear | wording is loose, code unchanged | Flag only, no rewrite |

The third row is ambiguous, so it is reported and left alone.

## Step 4: apply

Only the two confirmed rows are edited. Nothing under `/project-memory/` is
touched, and nothing is written from memory: each edit points at a file read
in this run.

## Step 5: report

```text
Generated: none. Refreshed: docs/CODEMAPS/export.md.
Fixed: README.md:57, docs/api.md:23. Flagged: README.md:61 (unclear).
Dependencies: deferred, Salak not installed.
```

## What to check yourself

Re-run the three checks from Step 3. They should now be clean apart from
the flagged row, and `git diff --stat` should list only the README, the API
doc and the one codemap.
