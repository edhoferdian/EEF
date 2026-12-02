# Worked Example: from a red PR to a tagged release

## The ask

"PR #31 siap merge belum? CI-nya merah. Kalau sudah beres, bikin release."

## Step 1: readiness

Three conditions must hold before review (`references/pr-and-triage.md`):
green checks, no conflicts, branch current with its target.

```bash
gh pr view 31 --json mergeable,baseRefName,headRefName
gh pr checks 31
git fetch origin && git log --oneline HEAD..origin/main
```

Result: one check red (`unit`), mergeable, and `origin/main` has 2 commits
the branch lacks. Verdict so far: **not ready**, two reasons.

## Step 2: CI triage (flaky or real, before any rerun)

```bash
gh run list --branch feat/export --limit 5
gh run view <run-id> --log-failed | tail -100
```

The log shows `expected 3 rows, got 2` in `export.test.ts`, the same on the
last two runs. That is a real failure, not a flake, so no rerun. Reproduce
locally, fix the cause, push. A flake would instead get a quarantine note
(`e2e-testing-edho-ferdian/references/flake-quarantine.md`).

## Step 3: update the branch

The branch is owned by one person and not shared, so rebase. If others had
pushed to it, merge instead.

```bash
git fetch origin
git rebase origin/main
```

Conflict handling and the abort path are in `references/command-cookbook.md`.
Pushing the rewritten branch is yours to approve.

## Step 4: merge is your call

Once `gh pr checks 31` is all green, the verdict is **ready**. The merge
command (`gh pr merge 31 --squash --delete-branch`) is shown, not run,
unless you ask.

## Step 5: release 1.5.0

Since the last tag the commits are `feat:` and `fix:` only, no breaking
change, so this is a minor bump on a library.

```bash
git log v1.4.0..HEAD --pretty="- %s (%h)" --no-merges
git tag -a v1.5.0 -m "v1.5.0"
```

Changelog entry (Keep a Changelog, written for the reader):

```markdown
## [1.5.0] - 2026-12-02
### Added
- CSV export from the reports page.
### Fixed
- Export no longer drops the last row of a filtered list.
```

Pushing the tag, `gh release create`, and any registry publish are
outward-facing and wait for your explicit yes. Deployment belongs to
`deployment-ops-edho-ferdian`.

## Report

State: inspected, verified locally (reproduced the failing test), not pushed,
not merged, not tagged remotely. List what you still have to approve.
