# Page review — a rubric for a rendered page

A page-level review of a live or rendered page, as a final gate after
building (`landing-page-recipe.md`) or as a standalone audit. It looks at
what visitors see, not only the code. Line-by-line code review is
`code-review-edho-ferdian`; a search-visibility audit is
`seo-audit-edho-ferdian`; deep accessibility is `a11y-manual-pass.md` in
`design-engineering-edho-ferdian`. This reference sits above them: one pass
over the whole page, ranked by what costs visitors the most.

## 1. See it for real

Open the page in a browser or from screenshots the user gives. Check at 375,
768 and 1440 px, in light and dark if both exist, and with the keyboard
alone. If nothing can be rendered, say so and review the source, stating
that the result was not seen. Never describe something as checked from
reading code alone.

## 2. Rubric

| Area | Look for |
|---|---|
| Message | Hero does not say what it is and for whom; two competing main actions; the action sits below the fold on a phone |
| Generic look | Default gradients, glass effects everywhere, everything centred, identical feature cards, emoji as icons, empty stock imagery |
| Consistency | Colours, fonts, spacing or radius off the tokens or `DESIGN.md`; several button styles for one job |
| Copy | Vague claims, filler, invented testimonials or numbers, buttons that do not say what happens |
| Layout | Sideways scroll, cramped or uneven spacing, lines over about 75 characters, broken phone navigation |
| Accessibility | Contrast under 4.5:1 for body text, missing alt text, heading order, no visible focus, unlabeled fields, colour-only meaning |
| Speed | Oversized images, layout shift on load, invisible text while fonts load, heavy scripts for small effects |
| States | Forms without error and success states, empty sections, dead links |
| Basics | Title, meta description, social preview, favicon, language attribute |

## 3. Rank findings

- **Must fix** — blocks people, breaks accessibility, or hides what the page
  is (no readable main action, unusable on a phone, invented proof).
- **Should fix** — makes the page generic, inconsistent or unfinished.
- **Nice to have** — polish.

Keep real problems apart from taste and label taste as taste. Each finding
gives: where, why it matters, a concrete fix in the site's existing style.

## 4. Close

Ask which findings to fix before changing anything. Fix the picked ones
using the project's tokens and components; if the root cause is the system
itself (no tokens, mixed styles), take it to `design-system-tokens.md`
instead of patching page by page. Re-render after fixes and re-check only
the affected rows.

## Usage

**Loads when:** the user asks to review a page, "cek halaman ini", audit a
landing page before launch, or after a page build as its final check.

**Example invocations**

- "Review halaman pricing ini sebelum rilis."
- "Run a page review on https://staging.example.com and rank what to fix."
- "Cek landing page ini, yang paling merugikan pengunjung apa?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| target | required | URL, local dev URL, screenshots, or file path | none (ask) |
| widths | optional | list of px widths | 375, 768, 1440 |
| themes | optional | light, dark, both | both if the page has both |
| apply | optional | report-only, fix-picked | report-only |

**Worked example.** Target: a staging landing page. Rendered at three
widths. Must fix: at 375 px the hero action is below the fold and the nav
overflows. Should fix: three button styles for the same job; feature cards
are identical with emoji icons. Nice: missing social preview image. User
picks the must-fix pair; both are fixed with existing tokens, then 375 px
is re-checked.
