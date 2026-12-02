# Session Handoff and Close-out

Use at a real boundary: a phase or PR is done, a blocker needs the user, the
work pivots, or the user says "lanjut nanti" / "hand off" / "udah selesai".
The test: could someone who never saw this chat pick up the exact next action
and trust what is marked done? Chat does not survive; the repo, the memory
files and the snapshot do. (The snapshot format itself is in
`execution-loop.md`; this file is the discipline around it.)

## Write through, not at the end

Write state as it happens, not in a burst at the boundary: a decision goes to
the register when made, a finished unit is committed with its verification
noted, a deferred item goes to the open-threads list the moment you defer it,
a lesson goes to instincts the same turn. Then a context compaction costs
nothing. Never be mid-edit at a boundary: finish the unit or WIP-commit it and
say what is incomplete.

## Step 1: reconcile with reality first

Before writing any status, re-query the facts; the disk is often ahead of
your memory of it.

- `git fetch`, `git log --oneline -10 origin/<default>`, `git status`,
  `git worktree list`, and the PR list/state.
- A PR may have merged since you last looked; "awaiting review" may now be
  "merged", and a commit made after the merge is orphaned (new branch + PR).
- A blocker found earlier in the session may be gone. Re-probe it; if it is
  unblocked, do the work instead of handing it off.
- Claims about deployments or other repos rot in days: write them with a date
  and the command that re-verifies them.
- After a rebase-merge, commit ancestry cannot prove merged-ness (SHAs are
  rewritten). Compare content or read the PR state.

## Step 2: other sessions may be active

Run `git worktree list` first. Treat any worktree, branch or in-flight
operation you did not create as occupied: do not prune it, and do not touch a
tree with a rebase or merge in progress. `git fetch` before the first edit of
a shared file, not before the commit. Edits to a shared tracker are
read-modify-write: reconcile the other session's entries, do not overwrite.
The branch and its last pushed SHA are the resume pointer; the worktree path is
only a hint.

## Step 3: the record

Status (done and *how verified* / in progress / not started), decisions with
the reason, branch + commits + PRs, verification run and **what is
unverified**, blockers with the exact event that unblocks each, and the exact
next action (a command or an edit, never "continue the work"). Absolute dates.
Say which claims this session measured and which it inherited; a claim copied
forward and re-bolded without a new measurement is the riskiest line in the
record, so re-measure it. Write corrections in place, marked as corrections.
Close entries in the same pass that finishes the work: a stale "in progress"
is worse than none.

## Step 4: close-out (the "done" case)

When the work is finished and nothing resumes: land or park the in-flight
unit, move deferred items to the open-threads list, stop the dev servers,
watchers and background loops you started (kill by PID or port, and only your
own; do it after your last gate, not before), remove only worktrees and
branches you created and can prove merged (`worktree-and-stacked-prs.md`), and
leave the main checkout on the default branch.

## Step 5: resume prompt (optional)

Only when work remains, and only if the user wants one. Write it to a file, not
just to chat: enter the right repo and branch first, read the snapshot, state
the blocker above the task, end with the exact first action. Present it in a
copyable block. Do not start follow-on sessions on your own.

## Usage

**Loads when:** the user pauses, ends or switches work, asks for a handoff or
close-out, or a session is about to be closed with work remaining.

**Example invocations**
- "Handoff, saya lanjut besok."
- "Wrap this up; what's left and how do I resume?"
- "Udah selesai, tutup sesi dengan rapi."

| Parameter | Required | Values | Default |
|---|---|---|---|
| mode | optional | `handoff` (work remains), `close-out` (done) | inferred from open items |
| resume_prompt | optional | `yes`, `no` | `yes` only when work remains and the user asks |
| scope | optional | task or branch name | the current branch |

**Worked example.** The session believes "PR #31 awaiting review". Step 1
shows it merged an hour ago and a local commit sits on the merged branch.
Record: "PR #31 merged (verified `gh pr view`, 2026-12-02). Follow-up commit
`a1b2c3d` moved to `fix/rounding` off the default branch, PR not opened.
Unverified: the rounding fix was run against mocks only. Next action:
`git switch fix/rounding && python -m pytest tests/test_tax.py`."
