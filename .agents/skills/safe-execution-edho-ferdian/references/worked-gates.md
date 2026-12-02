# Worked Gates — an agent asked to "clean up and reset"

One autonomous task through all four gates. Names and SHAs are illustrative;
the commands are the ones `gate-recipes.md` lists.

## The ask

"Bersihkan branch lama, lalu reset `feat/export` ke `origin/main` dan
rapikan `src/export/`." The agent runs unattended.

## Step 1 — Choose gates

Unattended, destructive, a subtree to edit: Gates 1 + 2 + 3 + 4
(`Choosing gates`).

## Step 2 — Gate 3: freeze

Write scope: `src/export/`. An edit to `src/billing/` is refused with the
reason, not silently allowed. Reads stay open.

## Step 3 — Gate 1: facts before the first edit of `src/export/csv.ts`

```bash
rg -n "from .*export/csv|require\(.*export/csv" src
```

Produced: three importers, the public function `buildCsv`, the column names
of the sample file (synthetic values), and the user's instruction quoted
verbatim. Only then is the edit allowed.

## Step 4 — Gate 2: the reset

```text
Destructive: git reset --hard origin/main on feat/export
Touches: 3 local commits and 2 modified files (listed by git status)
Rollback: git branch backup/feat-export-<timestamp>, git stash push -u
Instruction: "reset feat/export ke origin/main"
```

Rollback prepared first (`git branch backup/...`). The branch deletions get
their own statement; each deleted branch is listed with its SHA so
`git branch <name> <sha>` restores it. A step with no writable rollback is
not run.

## Step 5 — Verify

```bash
git status --short
git branch --list "backup/*"
```

The first shows only the intended files; the second shows the backup branch
exists.

## Step 6 — Gate 4 and the report

Substantial task (3 or more edits), so the memory files must be touched
before "done". Report one state per item: `src/export/csv.ts` verified
locally (named test passed), reset `committed`, nothing `pushed`, branch
deletions `blocked` pending the user's yes.
