# Design system tokens — named roles, a DESIGN.md, and a reuse test

Sites that look generated usually lack design decisions. A small system
fixes each decision once, with its reason, in a place every page can read.
This file covers token roles and the `DESIGN.md` convention. Mood and
direction come from `design-direction.md`.

**Which skeleton applies.** There are two `DESIGN.md` outlines in the repo and
they serve different jobs. The one below is the token baseline (colour,
type, space, shape, components, imagery). The one in
`design-engineering-edho-ferdian`'s `learn-taste.md` is a rules log (Motion,
Surfaces, Avoid) built from corrections during a session. Use both in one
file when a project needs both: start with this structure, and add the
Motion and Surfaces sections from the log when taste rules appear.

## Begin with what the project has

Read existing styles first: the Tailwind setup or stylesheet variables,
fonts, the logo with its brand colours, pages already shipped. Keep established brand colours and fonts and
design around them. Ask only about gaps that matter: the audience, the
feeling wanted, and sites the owner admires.

## Name by purpose, not by appearance

| Group | Roles to define |
|---|---|
| Colour | A neutral ramp for text, surfaces and borders; a primary used for actions and links; no more than one accent; status colours for success, warning, error; a dark-mode value for each |
| Type | One or two families, a 6-8 step scale with line heights, the weights in use |
| Space | A single 4- or 8-based scale, section spacing, content width |
| Shape | One scale of corner radii, plus a shadow or two if any |
| Components | Button (primary, secondary, quiet) with hover, focus and disabled; link; input; card; navigation; footer |
| Imagery | One icon set; rules for photos, screenshots and illustration |

Aim for body text of 16 px or more, lines of 60-75 characters, and text
contrast of 4.5:1 (3:1 for large text). Define tokens in one place (CSS
custom properties or the framework theme) and name them for their role
(`--color-primary`, `--space-4`), not their hue, wherever components consume
them. A raw value inside a component is either a mistake or a missing token.

## Two layers

Primitives hold the raw palette and scales. Semantic tokens map a role onto a
primitive (`--color-action` pointing at `--blue-600`). Components read only
semantic tokens, so dark mode or a rebrand edits one mapping.

## Is it the same job or a different one?

Before introducing a style, ask whether an existing token or component
already does that job. If so, reuse it even when it differs a little from
what you imagined. If the job is truly new, add a token or variant named by
role and write the reason in `DESIGN.md`. Two controls doing the same thing
should look the same, and two things that look the same should do the same
thing; drift is what happens when nobody asks.

## The DESIGN.md file

Keep it at the project root, brief, one section per group above. Every rule
carries its reason so that changing a rule means first changing its reason:

```markdown
# Design — <project>
## Color
- primary: buttons and links, `--color-primary`. Reason: one action colour.
## Typography
## Space
## Shape
## Components
## Imagery
## Avoid
- Gradient text on headings. Reason: reads as template output.
```

Reviews such as `page-review.md` check pages against it. Update it in the
same change that adds a token. Tokens do not change per language, but leave
room in components for longer text.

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

**Worked example.** Mode: extend; the request is "add an orange badge
colour". The set already has a warning colour for status. The badge marks
"new" items rather than status, so it is a different job: add
`--color-highlight` with a dark-mode value, record the reason in
`DESIGN.md`, and use it only in the badge. A later request for an orange
link colour matches the primary link's job, so reuse `--color-primary`.
