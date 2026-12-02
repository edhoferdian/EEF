# Idea Refinement — from a vague idea to something specifiable

Use before `product-validation.md` and `spec-writing.md`, when the user has a
seed ("aku mau bikin ...") and neither the problem nor the scope is sharp.
Output is a one-page brief, not code.

## Three passes

1. **Understand and widen.** Restate the idea as a problem for a named person.
   Ask at most three questions: who, what they do today, what "better" means.
   Then offer 4-6 variations by changing one axis each: who it is for, what it
   does *not* do, a manual first version, a smaller piece, a different channel,
   removing a step. Keep them one line each.
2. **Evaluate and narrow.** For the 2-3 survivors compare: user value,
   feasibility with the user's real constraints (time, stack, budget), and
   the one assumption that would kill it. Name the cheapest test for that
   assumption. Say which you would pick and why; the user decides.
3. **Sharpen.** Write the brief:

```markdown
# <Idea>
Problem: <who, what hurts, evidence or "no evidence yet">
Direction: <the chosen variation, one paragraph>
Assumptions to test: <list, each with its cheapest test>
MVP scope: <what is in>
Not doing (and why): <what is out>
Open questions: <owner, what it blocks>
```

## Rules

- Do not pad the brainstorm; five good variations beat fifteen.
- No market-size or competitor claims without a source; mark them "unverified".
- A "not doing" list is mandatory; an idea with nothing excluded is not sharp.
- End by naming the next step: validate (`product-validation.md`), specify
  (`spec-writing.md`), or stop.

## Usage

**Loads when:** the request is an idea, not a requirement ("bikin aplikasi
untuk ...", "ide: ...", "brainstorm fitur").

**Example invocations**
- "Aku punya ide aplikasi pencatat hutang warung, bantu pertajam."
- "Brainstorm ways to cut onboarding time, then narrow."
- "Refine this idea into an MVP brief."

| Parameter | Required | Values | Default |
|---|---|---|---|
| idea | required | free text | none |
| breadth | optional | `3`-`8` variations | `5` |
| stop_after | optional | `variations`, `brief` | `brief` |

**Worked example.** Seed: "app hutang warung". Variations: paper-notebook
photo capture only; WhatsApp-bot ledger; per-customer QR statement; skip
accounts and only remind. Kill-assumption for the first: warung owners will
photograph the notebook weekly. Test: ask five owners to do it for one week.
Brief ends "Next: validate, not build".
