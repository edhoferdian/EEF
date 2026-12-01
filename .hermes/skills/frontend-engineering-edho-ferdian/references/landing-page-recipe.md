# Landing page recipe — plan sections, then build

A landing page fails when sections exist because pages "usually have" them.
Plan the page as a list of sections, each with one job, and cut any section
without a job. Words and positioning come from `marketing-edho-ferdian`;
structure across pages from `seo-audit-edho-ferdian` `information-architecture.md`;
visual direction from `design-direction.md`; tokens from
`design-system-tokens.md`.

## 1. Gather facts before layout

Collect what the page must say: what the product does, for whom, the one
action the page leads to, prices, real quotes, real numbers, logos the
owner may show. Ask for what is missing.

**Never invent** testimonials, customer logos, user counts, ratings,
awards or press mentions. Where proof belongs but is not provided, leave a
visibly marked placeholder in the code and in the report, for example
`[PLACEHOLDER: customer quote, needs permission and source]`, so it cannot
ship unnoticed. A placeholder with a build-time check (a grep for the
marker in CI) is better than a memory.

## 2. Plan the sections

Write the plan before code and show it to the user when the page is new or
the brief is open. One line per section: name, job, content source.

| Section | Its one job | Notes |
|---|---|---|
| Hero | Say what it is and for whom; offer one primary action | Plain headline, one supporting line, a real view of the product |
| Proof | Make the claim believable | Only real material; otherwise omit or placeholder |
| How it works / what you get | Show the product doing the job | Screens, short demos or examples beat icon cards |
| Pricing (if any) | Let people choose without a call | Plans, prices, periods, limits as text |
| Objections | Answer why not | Real questions from sales or support, not invented ones |
| Closing call to action | Repeat the primary action | Same wording as the hero |

Small products often need only hero, how it works and the closing action.
The order is a default; reorder when the audience's first doubt is price or
trust.

## 3. Copy rules

Specific over impressive; the reader's own words; one idea per heading;
buttons say what happens ("Start free trial", "Book a demo"). Skip filler
adjectives. Keep the main action unique per page: a second action is
secondary in weight.

## 4. Build rules

- Use the project's tokens and components; no raw colours or one-off sizes.
- Mobile first: one column on phones, text readable without zoom, tap
  targets at least 44 px, no sideways scroll.
- Vary layout so it reads as designed (not every block centred, not every
  block a card), with generous section spacing.
- Images sized and lazy-loaded below the fold; hero image or video does not
  shift layout.
- Page title, meta description, social preview image, favicon and a heading
  outline present before launch.

## 5. Render check

Never call the page done from code alone. Render it and look at:

1. 375 px (phone), 768 px (tablet), 1440 px (desktop).
2. Light and dark mode when both exist.
3. Keyboard only: reach every link and button, see the focus ring, close
   any overlay with `Escape`.
4. Slow connection: no blank hero while fonts or images load.

Then run `page-review.md` as the final gate. If nothing can be rendered
in this session, say so plainly and mark the result as unseen.

## Usage

**Loads when:** the user asks to build or redo a landing, marketing or
product page, or a "halaman depan" for a product or service.

**Example invocations**

- "Bikin landing page untuk aplikasi kasir ini, targetnya warung."
- "Build a landing page for our open-source CLI with hero, how it works, install."
- "Rancang section-nya dulu sebelum koding, aku belum punya testimoni."

| Parameter | Required | Values | Default |
|---|---|---|---|
| product | required | what it is, for whom | none (ask) |
| primary action | required | signup, book demo, install, contact | none (ask) |
| sections | optional | custom list | the six-row default, trimmed |
| proof available | optional | quotes, logos, numbers, none | none (use placeholders) |
| language | optional | id, en | the product's existing language |

**Worked example.** Product: a bookkeeping app for small shops, action:
"Coba gratis 14 hari". No testimonials supplied. Plan: Hero (what and for
whom, screenshot), How it works (three real screens), Pricing (two plans as
text), Objections (four questions the owner supplied), Closing action.
Proof section becomes `[PLACEHOLDER: shop owner quote + permission]`. After
building, render at 375/768/1440, both themes, keyboard only; report that
the placeholder remains.
