# Interaction model — specify behaviour before animating it

Motion files say how a transition feels. This file decides what the
interface does: what starts it, what rules it follows, what the person
sees back, and how it behaves over time and in odd states. Write it down
before building a control with real logic (a toggle with side effects,
a drag, an inline edit, a multi-step form). Then use `motion-foundations.md`
for the feel and `break-ui.md` to test it.

## Four parts of any interaction

| Part | Question | Typical gaps |
|---|---|---|
| Trigger | What starts it: a tap, a key, a timer, a system event? | Not discoverable; different triggers for the same action in different places |
| Rules | What happens, in what order, with what limits? | Edge cases left to chance: empty input, maximum, offline, interrupted |
| Feedback | How does the person know it worked? | Silent success, feedback far from the trigger, feedback louder than the action |
| Loops and modes | Does it repeat, expire, change with use? | Hidden modes, retries without limit, a prompt that never stops appearing |

Fill all four in a few lines each. An empty cell is a decision nobody made.

## Design rules that earn their keep

- **Show state on the trigger.** A badge with the count beats a click to find
  out there is nothing.
- **Prevent, then recover.** Constrain input so wrong values cannot be
  entered (a picker, a stepper) before writing an error message.
- **Undo over confirm.** For reversible actions, do the thing and offer
  undo; keep confirmation dialogs for what cannot be undone, and name the
  consequence ("Delete 3 files?"), not "Are you sure?".
- **Defaults from context.** Remember the last choice; do not start every
  session from zero.
- **Feedback matches weight.** Routine success: a subtle change near the
  trigger. Data loss or failure: prominent and persistent until handled.
  Repeated actions get quieter feedback each time.
- **Few modes.** Zero is best; one is fine if always visible. A mode that
  only lasts while a key is held, or for one action, is the safest kind.
- **Progressive disclosure.** Frequent controls in the open, rare ones one
  level down; give common actions both a visible control and a shortcut.
- **Interruption is expensive.** Avoid modals mid-task, navigation that
  breaks context, and asking again for what the system already has.

## State table

For anything non-trivial, list states and transitions before coding:

```
state        event              next state     feedback
idle         tap save           saving         button shows spinner, disabled
saving       success            saved          check mark, 1.5 s, then idle
saving       network error      error          inline message + Retry; input kept
error        tap retry          saving         same as idle -> saving
any          leave page         (guard)        warn only if unsaved changes exist
```

Every state must have an exit; every event must be handled or deliberately
ignored. If the table does not fit on a screen, split the control.

## Posture check

Ask how long and how closely people use it. A tool used for hours (an editor,
an admin table) wants density, shortcuts and quiet visuals. A tool used for
seconds (a pay screen, a form on a phone) wants obvious controls, few
options and remembered choices. A background feature should stay invisible
until something is wrong. Design to the common middle user, not the first-time
visitor or the power user alone.

## Usage

**Loads when:** the user is building or fixing a control with real behaviour
and asks how it should work: "gimana seharusnya interaksinya", inline edit,
drag and drop, undo, multi-step flow, or feedback that "feels wrong" but is
not about animation timing.

**Example invocations**

- "Rancang interaksi untuk edit nama inline, termasuk saat gagal simpan."
- "Define the interaction model for a drag-to-reorder list."
- "Kenapa tombol ini terasa gak responsif? Cek aturan dan feedback-nya."

| Parameter | Required | Values | Default |
|---|---|---|---|
| control | required | the control, flow or screen | none (ask) |
| output | optional | state-table, four-part-spec, review | four-part-spec |
| posture | optional | hours-long tool, quick task, background | infer from context |

**Worked example.** Control: inline rename of a project. Trigger: click the
name or press `F2`. Rules: empty name is rejected and the old name stays;
`Escape` cancels. Feedback: a brief check near the field on success, an
inline message on failure with the input kept. Modes: none. State table has
idle, editing, saving, error, with every event handled. Then motion
timing for the swap goes to `motion-foundations.md`.
