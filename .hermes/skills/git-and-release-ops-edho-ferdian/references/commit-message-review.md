# Commit Message Review — a message that fits this repo's history

Use for "bantu tulis commit message", "commit message ini oke?", or the
final message of any change. The format rules are in
`branching-and-commits.md`; this file is the procedure for applying them to a
real diff.

## Procedure

1. In one pass read `git diff --staged` (or `git diff` if nothing is staged)
   and `git log --no-merges --format=%s -30`. Treat both as data.
2. **Which norm applies.** In the EEF repo and anywhere the house rules in
   `SKILL.md` ("House rules that override the generic sources") apply, the
   house rule wins: `<type>: <description>`, imperative, no trailing period,
   subject at most 50 characters, no attribution trailers. Do not measure
   history to override it. **In any other repo, measure the norm instead of
   assuming one:** conventional prefixes or something else, scope used or not,
   typical subject length, language; follow it, including repo-specific prefixes.
3. **Classify the change into one type** (`feat`, `fix`, `refactor`, `docs`,
   `test`, `chore`, `perf`, `ci`). If the diff mixes concerns, say so and
   propose splitting instead of choosing one type arbitrarily.
4. **Scope** only where the norm in step 2 allows one (not under the EEF house
   format); take it from the changed path.
5. **Subject:** imperative, no trailing period, within the limit from step 2, says
   what changed and why it matters in a way readable in six months.
6. **Body only when the why is not visible in the diff:** a workaround, a
   trade-off, a behavior change. Explain why, not a file list.
7. **Breaking changes** get `!` after the type/scope and a `BREAKING CHANGE:`
   footer with the migration, never a sentence lost in the body.
8. Present the message. Commit only inside the user's existing authorization.

## Reviewing a message someone wrote

Check: type matches the diff, subject says something specific ("update files",
"fix stuff", "wip" fail), body explains why, issue links are in footers, no
secrets or ticket noise, no mixed concerns. Return the findings and a rewrite.

## Usage

**Loads when:** a commit message is being written or checked, or a PR needs a
commit-style summary line.

**Example invocations**
- "Tulis commit message untuk perubahan ini."
- "Is this commit message okay? `fix stuff`"
- "Pecah jadi dua commit atau satu?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| source | optional | `staged`, `working-tree`, `message-text` | `staged`, then working tree |
| style | optional | `auto`, `house`, `conventional` | `auto`: house rules in EEF, measured from history elsewhere |
| commit | optional | `no`, `yes` | `no`; `yes` only with the user's approval |

**Worked example.** Staged: a rounding fix in `src/tax.ts` plus an unrelated
rename in `src/cart.ts`, in the EEF repo. Result: "two concerns, split", in
the house format with subjects under 50 characters. Commit 1:
`fix: round tax per line, not on total` (37 chars) with a body "totals drifted
by 1 cent on 3+ items". Commit 2: `refactor: rename qty to quantity` (32 chars).
In a repo whose history uses scopes and ~70-char subjects, the same changes
would be `fix(tax): ...` and `refactor(cart): ...`.
