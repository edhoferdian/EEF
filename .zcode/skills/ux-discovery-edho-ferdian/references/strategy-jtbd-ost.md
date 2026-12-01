# Framing: outcomes, jobs and opportunities

## Outcomes over outputs

An **output** is something you ship ("a dashboard"). An **outcome** is a change
in customer behaviour that creates value ("managers check status without asking
the team"). Write the outcome first, with how you would see it (a behaviour you
can observe), then choose outputs.

## Jobs to be done

Describe what the person is trying to get done, in their context, not the
product feature.

- **Job statement:** "When [situation], I want to [motivation], so I can
  [expected outcome]."
- **Job map:** the steps of the job in order: define, locate, prepare,
  confirm, execute, monitor, modify, conclude. Look for steps where people
  struggle or improvise.
- **Four forces** behind a switch: push of the current situation, pull of the
  new solution, anxiety about the new one, habit of the old one. A change fails
  when anxiety and habit outweigh push and pull; reduce those, not just add
  pull.

## Opportunity solution tree

1. Top: the desired **outcome**.
2. Branches: **opportunities** (customer needs, pains, desires) found in
   research.
3. Under each opportunity: candidate **solutions**.
4. Under each solution: **assumption tests** (cheap experiments).

Pick one opportunity at a time. Compare solutions against it, never against
each other in the abstract. Retire a branch when its test fails.

## Assumption types

| Type | Question | Test |
|---|---|---|
| Desirability | do they want it? | interviews, fake-door |
| Usability | can they use it? | prototype test |
| Feasibility | can we build it? | spike |
| Viability | does it make business sense? | pricing test, unit economics |

Test the riskiest assumption first, with the cheapest method that can fail.

## Measuring outcomes (HEART)

Happiness, Engagement, Adoption, Retention, Task success: choose one or two
per outcome and the signals that show them (`product-tracking-edho-ferdian`
turns signals into events).

## Usage

| You say | Parameters |
|---|---|
| "tulis job statement dari riset ini" | `evidence` (required), `segment` (optional) |
| "buat opportunity solution tree" | `outcome` (required), `evidence` (required), `solutions_per_opportunity` (default 3) |
| "asumsi paling berisiko apa?" | `idea` (required) |
