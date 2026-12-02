# Worktrees and Stacked PRs

Use when several branches or sessions work from one repository, when a PR
depends on another PR, or when merged branches and worktrees need cleaning.
Everyday commands are in `command-cookbook.md`.

## Working in a worktree

- Create: `git worktree add -b <branch> ../<repo>-<slug> <default-branch>`.
  A new worktree has no installed dependencies and none of the untracked env
  files; install and copy them deliberately.
- **Do not rely on the shell's current directory.** Use `git -C <path>` and
  absolute paths for edits and commits; verify the branch before committing.
- A branch can be checked out in only one worktree: git refuses to check it
  out in a second one. To hand a branch to another session, first switch your
  worktree off it (to another branch or a detached HEAD); do not try to
  force it.
- `git worktree list` shows who else is here. A worktree you did not create is
  occupied: do not move, prune or reset it.
- Check for a rebase or merge in progress before any git mutation. If another
  session's operation is live, stop touching that tree.

## Stacked PRs

PR B is based on PR A.

- Open B against A's branch so its diff shows only B's own commits. State the
  dependency in the description ("depends on #A, merge A first").
- **When A is amended, rebased or squash-merged, replay B's own commits only:**
  `git rebase --onto <new-A-or-default> <old-A-tip> B`, then
  `git push --force-with-lease`. A plain rebase replays A's old commits and
  conflicts against their rewritten twins.
- If A's content was amended (a new patch-id), a plain rebase duplicates it.
  Rebuild bottom-up: record each branch's own top commit, reset the child to
  its new base, cherry-pick that commit, repeat up the stack.
- After the stack lands, check `git log --oneline origin/<default>..HEAD`
  shows only your unmerged commits.
- Force-push only your own, unshared branches, with `--force-with-lease`.

## Safe cleanup

Delete only what you can **prove** is merged and unused:

1. `git fetch --prune`; list local branches (`git branch -vv`).
2. A branch is deletable only if its PR is merged (read the PR state), or its
   commits are reachable from the default branch, or `git diff
   origin/<default> <branch>` is empty. **In a rebase- or squash-merge repo
   ancestry is not proof**, since SHAs are rewritten; use PR state or the
   content diff. When in doubt, keep it.
3. Use `git branch -d` when the branch is reachable from the default branch
   (a normal merge or fast-forward). After a **squash or rebase merge**, `-d`
   refuses, because the commits are not ancestors; there `-D` is needed, but
   only once step 2 proved the merge through the PR's merged state or an empty
   content diff. Write the branch's tip SHA down first so it can be restored
   (`git branch <name> <sha>`). `-D` on anything not proven merged needs the
   user's explicit yes.
4. Remove a worktree only if you created it, `git -C <path> status` is clean,
   and nothing in it is unpushed. Use `git worktree remove <path>` without
   `--force`.
5. Never touch other sessions' branches, worktrees or `stash` entries. Report
   what you left and why.

## Usage

**Loads when:** the user asks about worktrees, stacked or dependent PRs,
re-basing a stack, or cleaning up branches after merge.

**Example invocations**
- "Bersihin branch yang sudah merge."
- "PR B bergantung ke PR A, A baru di-squash, gimana rebase B?"
- "Set up a worktree for the hotfix without disturbing this one."

| Parameter | Required | Values | Default |
|---|---|---|---|
| action | required | `create`, `restack`, `cleanup` | none |
| base | optional | branch or PR number | repository default branch |
| delete | optional | `none`, `proven-merged` | `none` until the candidate list is shown |

**Worked example.** Cleanup: 6 local branches. Four have merged PRs (read from
`gh pr list --state merged`), one has an empty content diff, one has two
unpushed commits. The first five are deleted (`-d` for the one that is an ancestor; `-D` for
the squash-merged ones, after their tip SHAs were noted); the sixth is kept
and reported. The clean worktree this session created is removed; another
session's worktree is listed as occupied and left alone.
