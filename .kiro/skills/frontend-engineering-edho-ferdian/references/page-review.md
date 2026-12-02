# Page review — one pass over a rendered page, ranked by cost

A whole-page check for something already built or live, useful as the last
gate after `landing-page-recipe.md` or as a stand-alone audit. It judges what
a visitor experiences, so it works from a rendered page rather than source
alone. Line-level code review belongs to `code-review-edho-ferdian`, search
visibility to `seo-audit-edho-ferdian`, and thorough accessibility testing to
`a11y-manual-pass.md` in `design-engineering-edho-ferdian`.

## Look at the real thing

Load the page in a browser, or use screenshots the user provides. View it
phone-sized (375 px), tablet-sized (768 px) and desktop-sized (1440 px), in
both colour themes if the site has them, and finally with the keyboard
alone. If nothing can be rendered here, say that, review the source, and
label the result as unseen. Never present something as verified from reading
code.

## What to inspect

- **Message.** Can a stranger tell what this is and who it is for? Is there
  exactly one main action, visible without scrolling on a phone?
- **Generic feel.** Stock gradients, glassy panels everywhere, centred
  everything, identical feature cards, emoji standing in for icons, filler
  illustrations.
- **Consistency.** Colour, type, spacing and corner radius should follow the
  tokens or `DESIGN.md`; one job should not have several button styles.
- **Copy.** Vague boasts, filler adjectives, invented quotes or figures,
  buttons that do not say what they do.
- **Layout.** Sideways scrolling, uneven or cramped spacing, text lines longer
  than about 75 characters, navigation that breaks on a phone.
- **Accessibility.** Body-text contrast below 4.5:1, missing image
  descriptions, jumbled heading order, invisible focus, unlabeled fields,
  meaning carried by colour alone.
- **Speed.** Oversized images, content jumping while loading, text hidden
  until fonts arrive, heavy scripts for minor effects.
- **States.** Forms lacking error or success feedback, empty or broken
  sections, dead links.
- **Basics.** Page title, description, social preview image, favicon,
  language attribute.

## Sorting what you found

Three tiers, by what the problem costs visitors:

1. **Must fix:** people are blocked, accessibility is broken, or the page's
   purpose is hidden (unreadable main action, unusable on a phone, made-up
   proof).
2. **Should fix:** the page looks generic, inconsistent or unfinished.
3. **Nice to have:** polish.

Separate genuine defects from taste and say which is which. For each item
state its location, why it matters and a specific fix in the site's own
style.

## Afterwards

Ask which items to address before touching anything. Apply the chosen ones
with the project's tokens and components. If the underlying cause is the
system (no tokens, mixed styles), move to `design-system-tokens.md` rather
than patching page by page. Re-render and recheck only the affected items.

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

**Worked example.** A staging landing page is rendered at three widths.
Must fix: at 375 px the main action sits below the fold and the menu
overflows. Should fix: three button styles do the same job, and the feature
cards are identical with emoji icons. Nice to have: no social preview image.
The user picks the first pair; both are fixed with existing tokens and 375 px
is rechecked.
