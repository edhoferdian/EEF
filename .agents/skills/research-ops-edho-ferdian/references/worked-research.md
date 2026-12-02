# Worked Research — "is this library still maintained?"

A quick-factual ask taken through the phases, to show how little a cheap
path needs. For a comparison with a matrix, see `research-playbook.md`.
`<library>` and `<owner>/<repo>` are placeholders; every fact in a real
report comes from a source you actually opened.

## The ask

"Cek fakta: `<library>` masih dipelihara gak? Mau dipakai di proyek baru."

## Step 1 — Phase 0 and 1: sort, then pick the path

- Already evidenced: none given.
- Needs verification: the user's feeling that "development seems slow".
- Open question: is there a recent release and active maintenance?

Local check first: does this repo already depend on it? `rg "<library>"
package.json pyproject.toml go.mod`. Not found, so the answer is not local.
Path announced: **quick factual**, two searches.

## Step 2 — Phase 2: primary sources only

```bash
gh api repos/<owner>/<repo> --jq '{pushed_at, archived, open_issues_count}'
gh release list --repo <owner>/<repo> --limit 3
```

Plus one search: `"<library>" deprecated OR unmaintained`, to catch a
maintainer notice the metadata does not show.

## Step 3 — Phase 3: cross-check

The repo metadata shows a recent push but the latest release is old. One
source does not settle "maintained": open the changelog or the release
notes to see whether the push was a release or only a docs commit.

## Step 4 — Phase 4: the short report

```markdown
**Answer:** Last release <version> on <date>; repository not archived.
[sourced: GitHub releases page, read <date>]
**Caveat:** pushes since then are docs-only per the commit list.
[inference: not a statement by the maintainers]
**Gap:** no maintainer statement about support policy found.
```

## Step 5 — Phase 5: reflection

- Label audit: each line carries exactly one label.
- Source count: both GitHub results were opened, not read from snippets.
- Dated: the report states the day it was checked, because "maintained"
  rots.
- Recurring? If the user will ask this monthly for many libraries, say it
  should become a monitor (`backend-engineering-edho-ferdian`).
