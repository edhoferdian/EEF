# Design handoff and QA — from "looks right" to "built right"

Two directions of the same bridge. **Handoff** turns a design into a spec a
developer cannot misread. **QA** compares what was built against that spec.
Use either alone or both in sequence. Rules for the project's own values
live in its `DESIGN.md` (skeleton in `learn-taste.md`); token roles in
`frontend-engineering-edho-ferdian` `design-system-tokens.md`.

## Handoff: what a developer needs

If it is not written down, the developer will guess. Cover:

1. **Purpose and context** — what the screen does and for whom, one short
   paragraph. A reason ("this collapses on mobile because use is
   one-handed") lets the builder make good calls the spec did not foresee.
2. **Layout and responsive behaviour** — grid, content width, what changes
   at each breakpoint.
3. **Tokens, not raw values** — reference `space-4`, `color-primary`,
   `text-heading-lg`; raw hex or pixel numbers only when no token exists,
   flagged as a gap.
4. **Components and variants** — which existing component, which variant,
   which props; anything new named and justified.
5. **States for every interactive element** — resting, hover, focus,
   pressed, disabled, loading, failed, empty, succeeded.
6. **Content rules** — character limits, truncation, longest and shortest
   realistic data, localisation growth.
7. **Motion** — trigger, duration, easing token, reduced-motion fallback
   (values from `motion-foundations.md`).
8. **Accessibility** — focus order, names and roles, keyboard behaviour,
   announcements; see `a11y-manual-pass.md`.
9. **Edge cases** — offline, slow network, partial data, permission denied.
10. **Open questions** — what the designer has not decided, owned by name.

A good handoff has measurable acceptance lines ("title truncates at two
lines with an ellipsis") rather than adjectives ("looks clean").

## QA: compare built against intended

Run on a rendered build, not on code reading.

| Check | How |
|---|---|
| Layout | Overlay or side-by-side at 375, 768, 1440 px; note spacing and alignment gaps |
| Tokens | Computed styles use tokens; grep for stray hex values and one-off sizes |
| States | Trigger each state on purpose, including error and empty |
| Content | Feed worst-case text and data (`break-ui.md`) |
| Motion | Timing and easing match spec; reduced motion honoured |
| Accessibility | Keyboard path and focus rings; contrast in both themes |
| Cross-device | One real phone and one desktop browser beyond the dev one |

Log each gap as: where, expected, actual, severity (blocks, off, nit),
owner. File blocking ones first; batch nits into one pass. Re-run the failed
checks after the fix, not the whole list.

## Handoff anti-patterns

- A screenshot with no states, sizes or reasons.
- Values copied from a design tool that are not in the token set.
- "Same as before" with no pointer to where before is.
- QA done only by the author of the change.

## Usage

**Loads when:** the user asks to hand a design to engineering, write a spec,
or check that a build matches the design ("handoff", "spec buat developer",
"cek hasilnya sesuai desain gak", "design QA").

**Example invocations**

- "Buat spesifikasi handoff untuk halaman profil ini."
- "QA the new pricing page against the design at three widths."
- "Compare the build to DESIGN.md and list the gaps."

| Parameter | Required | Values | Default |
|---|---|---|---|
| direction | required | handoff, qa, both | both |
| source | required | design file, screenshot, DESIGN.md, or description | none (ask) |
| widths | optional | list of px widths | 375, 768, 1440 |
| output | optional | spec doc, gap list | by direction |

**Worked example.** Direction: qa on a pricing page. At 375 px the plan
cards overflow by 12 px (blocks); the primary button uses a hard-coded
`#2563eb` instead of the primary token (off); the hover state is missing
(off). Each is logged with expected versus actual and an owner, the
overflow is fixed first, then only those three checks are re-run.
