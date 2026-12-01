# Design system tokens — roles, DESIGN.md, one decision at a time

Generic-looking sites usually have no decisions behind them. A small design
system makes each decision once, with a reason, and writes it where every
page can read it. This reference covers token roles and the `DESIGN.md`
convention. The rules log skeleton (motion, surfaces, avoid list) is in
`design-engineering-edho-ferdian` `learn-taste.md`; this file defines the
token part and the same-or-different rule. Direction and mood come from
`design-direction.md`.

## Start from what exists

Read the project first: Tailwind config or CSS variables, fonts, logo and
brand colours, pages already built. If the brand already has colours or a
font, keep them and build around them. Ask only what is missing and matters:
who the site is for, the feeling it should give, sites the owner likes.

## Roles, not swatches

Give each value a role so people choose by purpose.

| Group | Roles |
|---|---|
| Colour | Neutral scale (text, surface, border); one primary (actions, links); at most one accent; success, warning, error; dark-mode value per role |
| Type | One or two families, a scale of 6-8 sizes with line heights, the weights actually used |
| Space | One scale (4- or 8-based), section spacing, content width |
| Shape | One radius scale, one or two shadows or none |
| Components | Button (primary, secondary, quiet) with hover/focus/disabled; link; input; card; nav; footer |
| Imagery | One icon set; rules for photos, screenshots, illustration |

Targets: body text at least 16 px, lines 60-75 characters, text contrast at
least 4.5:1 (3:1 for large text). Define the tokens in one place (CSS custom
properties or the framework theme) and name them by role (`--color-primary`,
`--space-4`), never by hue (`--blue-500`) at the usage layer. A raw value in
a component is a defect or a missing token.

## Two layers

- **Primitives** — the raw palette and scales.
- **Semantic tokens** — roles that point at primitives (`--color-action`
  to `--blue-600`). Components use only semantic tokens, so dark mode and
  rebrands change one mapping.

## The same-or-different rule

Before adding a style, ask: is this the same job as something that exists?
If yes, reuse the existing token or component, even if it is slightly
different from what you pictured. If the job is truly different, add a
new token or variant, name it by role, and record why in `DESIGN.md`.
Two buttons that do the same thing must look the same; two things that look
the same must do the same thing. Drift is the failure to ask this.

## DESIGN.md convention

Keep `DESIGN.md` at the project root, short, one section per group above
plus Motion and Avoid. Each rule carries its reason so it can be changed by
changing the reason first:

```markdown
# Design — <project>
## Color
- primary: buttons and links, `--color-primary`. Reason: single action colour.
## Typography
## Space
## Shape
## Components
## Imagery
## Avoid
- Gradient text on headings. Reason: reads as template output.
```

Pages and reviews (`page-review.md`) check against it. Update it in the same
change that adds a token. If the project has i18n, tokens do not change per
language, but allow for text growth in components.

## Usage

**Loads when:** the project has no design system or a messy one, a new
token or component is proposed, or someone asks for `DESIGN.md`, "design
system", "token warna", "konsistensi style".

**Example invocations**

- "Buatkan DESIGN.md dan token untuk situs ini dari brand yang ada."
- "Set up colour and spacing tokens for this Tailwind project."
- "Boleh gak aku tambah warna baru? Cek aturan sama atau beda."

| Parameter | Required | Values | Default |
|---|---|---|---|
| mode | required | create, extend, audit | create if none exists, else extend |
| source | optional | existing styles, brand assets, reference sites | the repo |
| dark mode | optional | yes, no | follow the site |
| output | optional | DESIGN.md, theme file, both | both |

**Worked example.** Mode: extend. Request: "add an orange badge colour."
Existing set has a warning colour for status. Same job? The badge marks
"new" items, not status, so it is a different job; add `--color-highlight`
with a dark-mode value, record the reason in `DESIGN.md`, and use it only
in the badge component. A second request for an orange link colour is the
same job as the primary link: reuse `--color-primary`.
