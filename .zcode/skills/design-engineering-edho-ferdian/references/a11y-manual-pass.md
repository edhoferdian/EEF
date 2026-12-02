# Accessibility manual pass — what automated scans cannot see

Automated tools (axe, Lighthouse, lint rules) find missing labels, contrast
failures and empty buttons. They cannot tell whether alt text is meaningful,
whether focus order makes sense, or whether an error message helps. This
pass covers that gap by hand. The compliance checklist (criterion numbers,
severities) is `code-review-edho-ferdian/references/accessibility-lens.md`;
React authoring patterns are `frontend-engineering-edho-ferdian`
`accessible-authoring.md`. This file is the human test routine between them.

Check the current WCAG version and criteria live before quoting numbers;
cite criteria by name when unsure.

## Order of work

Do the cheap, high-yield passes first. When a pass fails badly, record it and
say so in the report; fix only what the user picks (the default is
report-only), then continue with the remaining passes.

### 1. Automated scan (5-10 min)

Run the project's own scanner first so the manual time goes to what it
misses. Treat a clean scan as "no easy defects", not "accessible".

### 2. Keyboard only (15 min)

Put the mouse away and walk the whole task.

- Every interactive element reachable with `Tab`, in an order that matches
  the visual order.
- Focus indicator always visible, and never hidden behind a sticky header or
  a modal backdrop.
- Buttons act on `Enter`/`Space`; menus, tabs and radio groups use arrow
  keys; `Escape` closes overlays and returns focus to the trigger.
- No trap: focus can always leave a widget, except inside an open modal
  where it must stay until closed.
- After an action (open dialog, submit, delete) focus lands somewhere
  sensible, not on `<body>`.
- Anything done by dragging has a non-drag alternative.

### 3. Screen reader (20 min)

Use one real screen reader: VoiceOver on macOS/iOS, NVDA on Windows,
TalkBack on Android. Walk the same task with the screen off if you can.

- Landmarks and heading outline let you jump to the main content.
- Each control is announced with a name, a role and its state (expanded,
  selected, checked, invalid).
- Images carry a description that serves the task; decorative images are
  silent.
- Status changes (saved, error, loading finished) are announced without
  moving focus.
- Form errors are tied to their fields and read when the field is reached.

### 4. Visual and content pass (15 min)

- Zoom to 200% and reflow at a 320 px wide viewport: no lost content, no
  sideways scroll, no overlap.
- Increase text spacing in the browser: layout survives.
- Colour is never the only carrier of meaning (errors, required, status,
  chart series).
- Contrast of text, icons, borders and focus rings, in both themes.
- Motion: respect `prefers-reduced-motion`; nothing flashes more than three
  times a second; auto-playing media can be paused.
- Language: the page declares its language; link text makes sense out of
  context.

### 5. Cognitive and error handling (10 min)

- Labels and instructions stay visible, not only as placeholders.
- Errors say what is wrong and how to fix it; input is kept after an error.
- No time limit without a way to extend it; no puzzle-only authentication.
- Do not ask for the same information twice in one session.

## Report

One table: where, what happens to which user, the criterion by name, fix.
Order by who is blocked (cannot complete the task), then who is slowed,
then polish. State which of the five passes were actually run and with which
tool; "not tested with a screen reader" is a valid line and an honest one.

## Usage

**Loads when:** the user asks to check accessibility by hand, to test with
keyboard or screen reader, or after an automated scan came back clean but
something still feels off ("aksesibilitas", "bisa dipakai pakai keyboard
saja?").

**Example invocations**

- "Tes aksesibilitas manual form pendaftaran ini."
- "Run a keyboard and screen-reader pass on the checkout modal."
- "Scan sudah hijau, tapi cek lagi yang gak bisa ditangkap tool."

| Parameter | Required | Values | Default |
|---|---|---|---|
| target | required | page, component, flow | none (ask) |
| passes | optional | keyboard, screen-reader, visual, cognitive, all | all |
| screen-reader | optional | VoiceOver, NVDA, TalkBack, none available | whichever the user has |
| apply | optional | report-only, fix-picked | report-only |

**Worked example.** Target: a delete-confirmation dialog. Keyboard pass:
`Escape` closes it but focus returns to the top of the page, not the delete
button (slows keyboard users). Screen reader pass: the dialog is announced
without a title (blocks context). Report: two findings, fix both by
restoring focus to the trigger and labelling the dialog with its heading.
Not run: cognitive pass, no time budget.
