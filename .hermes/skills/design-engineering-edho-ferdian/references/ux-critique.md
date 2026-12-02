# UX critique — judge a screen or flow before polishing it

Use when the question is "is this design any good?" rather than "make it
move" or "make it pretty". Critique comes before polish: do not fine-tune a
screen whose job is unclear. Visual finishing lives in `interface-polish.md`;
worst-case data in `break-ui.md`.

## Inputs first

Ask for, or infer from the repo, three things. Without them the critique
is taste:

1. **Job** — what the person is trying to get done on this screen.
2. **Audience and context** — who, on what device, in what mood or hurry.
3. **Stage** — exploring (judge direction only), refining (judge flow and
   hierarchy), or final (judge details and states).

Match depth to stage. A sketch gets "is this the right idea?", not a
complaint about a 1 px misalignment.

## The five passes

Run them in order; each pass has one question.

| Pass | Question | Look at |
|---|---|---|
| 1. Two-second read | What does the eye hit first, and is that the right thing? | Squint or blur the screen; note the first three things you see |
| 2. Task path | Can the person finish the job without a detour? | Count taps/clicks and decisions from entry to done; unnecessary steps, dead ends, unclear next action |
| 3. Hierarchy | Is the reading order the intended order? | Size, weight, contrast, spacing, position; one primary action per view |
| 4. Consistency | Do like things look and behave alike? | Same job, same control; spacing, type and colour from the project's tokens |
| 5. Reach | Can everyone use it? | Contrast, tap-target size, text size, colour-only meaning; deeper checks go to `a11y-manual-pass.md` |

## Writing a finding

Every finding has four parts, in one or two lines:

- **Where** — the element or step, specific enough to find.
- **What** — what happens to the person, not what you dislike.
- **Why** — the principle or evidence it breaks (a hierarchy rule, a task
  step, a measured number).
- **Fix** — one concrete change that fits the existing design.

"The layout is confusing" is not a finding. "The Save button and the
Cancel button have the same weight, so the destructive-looking default
competes with the main action; make Save solid and Cancel a text button"
is.

Rank by cost to the person: **blocks** the task, **slows** it, **looks off**.
Separate real problems from preference, and label preference as such.
Include two or three things that work; they tell the author what to keep.

## Rules of conduct

- Critique the design, not the designer; propose, don't only reject.
- Stay inside the project's design language unless the brief is to change it.
- Never call a screen checked from code alone; if nothing was rendered,
  say the critique is of the source, not of what people see.
- When the fix is a motion or polish detail, hand off to
  `motion-review.md` or `interface-polish.md` instead of re-teaching it.
- Do not change anything until the user picks which findings to fix.

## Output shape

```markdown
## Critique — <screen or flow> (<stage>)
**Job:** … **Audience:** …

### Blocks the task
1. <where> — <what happens>. Why: <principle>. Fix: <change>.

### Slows the task
### Looks off
### Works well
- …

### Order of work
1. … 2. … 3. …
```

## Usage

**Loads when:** the user asks to review, critique or judge a design, a
mockup, a screenshot or a running screen, or asks "kenapa halaman ini
terasa aneh" before asking for fixes.

**Example invocations**

- "Kritik layar checkout ini, tahap sudah hampir final."
- "Give me a UX critique of the onboarding flow, focus on mobile."
- "Halaman ini bagusnya diapain? Nilai dulu sebelum diubah."

| Parameter | Required | Values | Default |
|---|---|---|---|
| target | required | screen, flow, screenshot, URL, or file path | none (ask) |
| stage | optional | exploring, refining, final | refining |
| focus | optional | hierarchy, task path, consistency, reach, mobile | all five passes |
| apply | optional | report-only, fix-picked | report-only |

**Worked example.** Target: a settings page, stage final. Pass 1 shows the
eye lands on a promo banner, not the settings. Pass 2 finds that changing
the email takes four screens. Findings: (1) banner outweighs the page
title: demote it to a one-line notice; (2) email change is buried: add an
inline edit. Works well: spacing follows the token scale. The user picks
finding 2; only that is changed.
