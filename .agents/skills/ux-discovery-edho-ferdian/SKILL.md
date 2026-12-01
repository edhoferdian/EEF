---
name: ux-discovery-edho-ferdian
description: >-
  UX research: plan interviews and usability tests, synthesize, map
  journeys. Use for "riset user", "wawancara pengguna", "usability test",
  "journey map".
metadata:
  last_reviewed: "2026-12-01"
---

# UX Discovery — Edho Ferdian Mode

Discovery answers "what should we build, and for whom?" before design and code
start. It sits upstream of `dev-kickoff-edho-ferdian`'s product validation:
discover, then validate, then build.

**Guardrail: never invent participants, quotes, numbers or findings.** If
there is no evidence yet, produce a plan for getting it, and mark every
assumption as an assumption.

## Stages

| Stage | Use it when | Read |
|---|---|---|
| `plan` | You must decide which method fits the question | `references/method-selection.md` |
| `test` | You need an interview guide, screener or usability-test plan | `references/interviews-and-usability-tests.md` |
| `synthesize` | You have notes, transcripts or survey data to turn into findings | `references/synthesis.md` |
| `map` | You need a journey map or service blueprint | `references/journey-and-blueprint.md` |
| `frame` | You must turn findings into outcomes, jobs and opportunities | `references/strategy-jtbd-ost.md` |
| `ideate` | You want a thinking partner for options, not a list of ideas | `references/ideation-partner.md` |

Infer the stage from the request. Ask one question at most: the research
question, if it is missing.

## Rules

1. **Start from the question**, not the method. "Why do trials not convert?"
   and "which layout is clearer?" need different methods.
2. **Separate observation from interpretation** in every note and finding.
3. **Evidence labels** on every claim: observed, reported by participants,
   inferred, assumed.
4. **Small samples are for patterns, not percentages.** Do not quote a
   percentage from five interviews.
5. **Outputs are decisions**: each finding ends in what to do, change or learn
   next, with an owner.

## Usage

| You say | Stage | Parameters |
|---|---|---|
| "rencanakan wawancara user untuk fitur X" | `plan` then `test` | `goal` (required, one sentence), `participants` (default 5), `format` (default: remote, 30 minutes) |
| "ini catatan wawancara, apa temuannya?" | `synthesize` | `evidence` (required: path or pasted notes), `question` (default: asked once) |
| "buat journey map checkout" | `map` | `journey` (required), `persona` (optional), `state` (`current` or `future`; default `current`) |
| "apa outcome dan peluangnya?" | `frame` | `evidence` (required), `outcome` (optional; default proposed from evidence) |

Worked example: `references/worked-discovery.md`.

## Hands off to (fixed — see skill-authoring-edho-ferdian §11)

When the work reaches one of these, load that skill with the Skill tool
and follow it — don't write its part from memory.

- Deciding whether the idea should exist, specs, backlog → `dev-kickoff-edho-ferdian`
- Critiquing a built screen, accessibility, UX copy → `design-engineering-edho-ferdian`
- Positioning, personas for marketing, competitors → `marketing-edho-ferdian`
- Measuring behaviour after launch → `product-tracking-edho-ferdian`
- Web research on facts and tools (not users) → `research-ops-edho-ferdian`

## Language routing (fixed — see skill-authoring-edho-ferdian's canonical contract)

Communication to the user in Bahasa Indonesia; guides, findings and artifacts
in English unless the participants or the product are Indonesian — then the
participant-facing scripts follow the participants' language. Full contract:
`skill-authoring-edho-ferdian` §7.
