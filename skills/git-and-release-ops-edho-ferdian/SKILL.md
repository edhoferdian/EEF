---
name: git-and-release-ops-edho-ferdian
description: >-
  Git and release workflow with this ecosystem's binding conventions:
  branching, conventional commits, merge vs rebase, conflicts, PR readiness,
  CI failure triage, releases and changelogs. Load it even for a quick
  commit-message question. Use for "strategi branch", "commit message-nya
  apa", "rebase atau merge", "PR ini siap merge belum", "CI merah", "bikin
  release".
metadata:
  last_reviewed: "2026-10-08"
---

# Git & Release Ops — Edho Ferdian Mode

## Why this skill exists (D-005)

Until now this ecosystem's git conventions came from the installed global
harness rules (`~/.claude/rules/ecc/common/git-workflow.md`). That is a live <!-- d034-ok: historical mention, not a live pointer -->
dependency on the harness this ecosystem is decommissioning. This skill is
the native replacement.

## House rules that override the generic sources

- **Commit format:** `<type>: <description>` — types `feat, fix, refactor,
  docs, test, chore, perf, ci`. Imperative mood, no trailing period, subject
  ≤ 50 chars, body explains *why*.
- **No attribution trailers.** No `Co-Authored-By`, no tool signature lines.
  (Standing convention for this ecosystem.)
- **Commit or push only when asked.** If the current branch is the default
  branch, branch first.

## References

- `references/branching-and-commits.md`
- `references/pr-and-triage.md`

- `references/release-and-changelog.md` — tagging conventions and tag
  immutability, trunk-based vs release-branch cutting, Keep a Changelog
  format with Conventional-Commits-driven generation, and semantic version
  bump rules split for libraries (the "zero code changes" MAJOR test) versus
  applications (which may legitimately use date/build versioning instead of
  strict SemVer).

- `references/issue-review.md` — verify one issue against a pinned SHA,
  duplicates by root cause only, draft-only (never close or assign).
- `references/commit-message-review.md` — write or check a message against
  the repo's measured history; split mixed diffs.
- `references/worktree-and-stacked-prs.md` — worktree hygiene, restacking
  with `--onto`, and cleanup that deletes only provably merged branches and
  clean worktrees.
- Plain-language release notes: the section in `references/release-and-changelog.md`.

## Worked examples

`references/command-cookbook.md` — exact non-interactive commands for commits, rebases, conflicts, undo, bisect, PRs, CI triage and releases. Read it when doing the work, not before routing.

## Hands off to (fixed — see skill-authoring-edho-ferdian §11)

When the work reaches one of these, load that skill with the Skill tool
and follow it — don't write its part from memory.

- Reviewing before merge → `code-review-edho-ferdian`
- CI failing on a build step → `build-fix-edho-ferdian`
- Shipping the release → `deployment-ops-edho-ferdian`
- README or docs the release changes → `docs-sync-edho-ferdian`

## Language routing (fixed — see skill-authoring-edho-ferdian's canonical contract)

Communication to the user (branch/PR/CI discussion) in Bahasa Indonesia;
commit messages, PR titles/bodies, and changelog entries in English —
fixed, never ask. Full contract: `skill-authoring-edho-ferdian` §7.
