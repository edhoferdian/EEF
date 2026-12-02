# Landing page recipe — decide each section's purpose, then build

Pages go wrong when sections appear because pages "normally have them".
Draw the page as a list of sections, give each a single purpose, and drop
any that lack one. Words and positioning come from `marketing-edho-ferdian`;
site-wide structure from `seo-audit-edho-ferdian`'s
`information-architecture.md`; look and mood from `design-direction.md`; the
values themselves from `design-system-tokens.md`.

## Facts first

Collect what the page must communicate: what the product does and for whom,
the single action it should lead to, prices, genuine quotes, genuine
figures, and logos the owner may display. Ask about anything missing.

Do not fabricate testimonials, customer logos, user counts, ratings, awards
or press mentions. Where proof belongs but was not supplied, leave a loud
placeholder in both the code and the report, for example
`[PLACEHOLDER: customer quote, needs permission and source]`. A CI grep for
that marker keeps one from slipping through unnoticed.

## Section plan

Write one line per section: its name, its purpose and where its content
comes from. Share the plan with the user if the page is brand new or the brief is
loose. A usual sequence, to adapt:

- **Hero** — states what the product is and who it serves in plain words,
  adds one supporting line, offers one primary action, and shows the real
  product.
- **Proof** — makes the claim credible, using only real material; skip it or
  placeholder it otherwise.
- **How it works or what you get** — demonstrates the product doing its
  job with screens, short clips or worked examples rather than icon cards.
- **Pricing**, if relevant — plan names, prices, periods, limits, as text.
- **Objections** — real questions from sales or support, not invented ones.
- **Closing action** — the hero's action, worded the same way.

Simple products may need just the hero, the demonstration and the closing
action. Move sections around if the audience's first doubt is cost or trust.

## Writing

Prefer the specific to the impressive, use the reader's vocabulary, and keep
one idea per heading. Buttons state what happens next ("Start free trial",
"Book a demo"). Skip filler adjectives. A second action on the page ranks
below the first.

## Building

- Use the project's tokens and components; no loose colours or one-off sizes.
- Start from the phone: one column, text legible without zooming, touch
  targets of at least 44 px, no horizontal scroll.
- Vary the composition so it looks designed (not every block centred or boxed)
  and give sections ample space.
- Size images, lazy-load those below the fold, and stop the hero media from
  shifting the layout.
- Before launch ensure a page title, description, social preview image,
  favicon and a sensible heading outline.

## Render check

Never call it finished from code alone. Look at it:

1. at 375, 768 and 1440 px;
2. in light and dark mode when both exist;
3. using only the keyboard: reach every link and button, see the focus ring,
   dismiss overlays with `Escape`;
4. on a slow connection: no empty hero while fonts or images load.

Finish with `page-review.md`. If rendering is impossible in this session,
say so and mark the result as unseen.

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
| sections | optional | custom list | the usual sequence, trimmed |
| proof available | optional | quotes, logos, numbers, none | none (use placeholders) |
| language | optional | id, en | the product's existing language |

**Worked example.** A bookkeeping app for small shops, action "Coba gratis
14 hari", no testimonials supplied. Plan: hero (what and for whom, with a
screenshot), how it works (three real screens), pricing (two plans as text),
objections (four questions from the owner), closing action. Proof becomes
`[PLACEHOLDER: shop owner quote + permission]`. After building, render at
375/768/1440, both themes and keyboard only, and report that the placeholder
is still open.
