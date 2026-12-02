---
name: git-and-release-ops-edho-ferdian
description: >-
  Git and release workflow: branching, conventional commits, merge vs
  rebase, conflicts, PR readiness, CI failure triage, releases, changelogs.
  Load it even for a quick commit-message question. Use for "strategi
  branch", "commit message-nya apa", "rebase atau merge", "PR ini siap merge
  belum", "CI merah", "bikin release".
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

`references/worked-pr-release.md` — one PR from readiness check and a red CI to a tag and a changelog, with the commands and what stays your call.

## Usage

| You say | Mode or reference it loads | Parameters |
|---|---|---|
| "commit message-nya apa?" | `references/commit-message-review.md` | `source` = staged, working tree or message text |
| "rebase atau merge ke main?" | `references/command-cookbook.md`, "Update a branch with main" | whether the branch is shared |
| "PR #31 siap merge belum?" | `references/pr-and-triage.md`, pre-review readiness | PR number |
| "CI merah" | CI failure triage in `references/pr-and-triage.md` | PR or branch |
| "bikin release 1.5.0" | `references/release-and-changelog.md` | `version` or bump level; library or application |
| "bersihin branch yang sudah merge" | `references/worktree-and-stacked-prs.md` | `action` = cleanup |

| Parameter | Required | Values | Default |
|---|---|---|---|
| `source` | optional | staged, working tree, message text | staged, then working tree |
| PR or issue | required for readiness and triage | number, URL or `owner/repo#n` | none |
| `version` | optional | an explicit version, or major, minor, patch | derived from the commits since the last tag |
| project kind | detected | library (consumers pin to a version) or application | decides whether strict SemVer applies |
| commit, push, merge, tag push, publish | gated | only on your explicit ask | not done; a draft or a command is shown instead |

Output: the exact commands or message text, or a short readiness verdict
with the failing check named. Commit messages follow the house format and
carry no attribution trailers. Worked file: `references/worked-pr-release.md`.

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
