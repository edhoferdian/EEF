# Shot cards — build your own library of reusable shot recipes

A shot card is a short, written recipe for one kind of shot you like and
can repeat: what happens on screen, how it is timed, and what goes wrong.
This file gives the schema and an authoring guide so **you build your own
library** from your own references and your own projects. No cards, media
or sound ship with this skill, and nothing here is taken from anyone's
collection. Cards feed `promo-from-product.md` when a shot slot needs a
recipe.

## What a card is for

Without cards, every shot is invented from scratch and drifts in style. With
cards, a slot in the energy arc ("one hero", "feature climb", "close") is
filled by choosing a recipe, adapting it to the product, and checking it
against the card's own failure notes. A card records a method, never a
finished clip.

## Where cards come from (own sources only)

- A shot in your own finished project that worked.
- A reference you are allowed to study, broken down frame by frame into
  moves, timings and easing, and then **written in your own words as a
  method**. Never keep the clip, its text, its brand assets or its code.
- An experiment you ran on purpose to answer one question.

If you cannot say what the shot does without pointing at someone else's
asset, the card is not ready. Respect the licence and terms of any
reference; a reference you may watch is not a reference you may copy.

## Schema

Store one card per file, plain text with front matter, in a folder the
user owns (for example `shot-cards/`).

```markdown
---
id: hero-card-fill            # short kebab-case, unique
title: One card fills in      # human name
role: hero                    # open | hero | feature | caption | transition | close
energy: medium                # low | medium | high | peak
duration: 90-120 frames @30   # range, with the frame rate stated
inputs: [one UI card image, brand colours, two lines of real text]
---

## Intent
One or two sentences: what the viewer should understand or feel.

## Recipe
Numbered moves with timing, in relative terms (start, offset, duration) and
the easing used. State what is anchored to the beat if music is present.

## Parameters
| Name | Default | Range | Effect |
|---|---|---|---|

## Pairs well with / avoid after
Neighbouring shots, transitions, caption cards.

## Failure notes
Known traps: what looks cheap, what reads poorly, what breaks at other
aspect ratios, whole-frame impacts that eat the film's allowance.

## Source
Own project, own experiment, or own study of a reference (name it and its
licence status). No attachments from third parties.

## Check
A self-test question and a measurable pass condition (for example: text
height at least the readable minimum in final pixels).
```

## Authoring guide

1. **One idea per card.** If the recipe has an "and", split it.
2. **Write moves, not looks.** Timing, easing, order and anchoring
   transfer to new products; colours and screenshots do not, so make them
   inputs.
3. **State the energy and role** so cards can fill arc slots.
4. **Record the failure notes at the moment you hit them.** They are the
   most valuable part.
5. **Keep it engine-agnostic.** Describe the move in plain terms. If you
   include code, keep it in a separate example file for one named engine and
   treat it as a sketch.
6. **Version by use.** Mark a card `verified` after it has shipped in a film
   and survived the independent review gate; until then it is `draft`.

## Engines and licences

Any renderer works: a code-driven one, a motion-graphics tool, a timeline
editor. A popular code-driven option is Remotion; it has its own licence
terms (free use has conditions that depend on who uses it and how), so
read its current licence and pricing before using it in a commercial
project, and resolve its API from the live docs.

## Library hygiene

- Keep an index file listing id, role, energy, status and one line.
- Do not mix cards of different brands' signature looks into a "house
  style"; the brand-to-motion preset in the spec sets the look.
- Never store third-party media in the library. Keep a licence note beside
  any sound or music you reference.

## Usage

**Loads when:** the user wants to start or extend a library of reusable
video shot recipes, or turn a shot they liked into something repeatable:
"bikin kartu shot", "simpan resep animasi ini", "library shot saya".

**Example invocations**

- "Bantu aku bikin shot card dari shot pembuka di proyek yang kemarin."
- "Create a card for this kinetic-text caption I built, with failure notes."
- "Audit folder shot-cards saya: mana yang masih draft?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| source | required | own project shot, own experiment, or own study of a permitted reference | none (ask) |
| role | optional | open, hero, feature, caption, transition, close | infer from the shot |
| engine notes | optional | engine name, or none | none (engine-agnostic) |
| library folder | optional | path | `shot-cards/` |

**Worked example.** The user finished a promo where a single invoice card
slid in, filled its fields one by one at human typing speed, and held for a
second. Card `hero-card-fill`: role hero, energy medium, 90-120 frames at 30
fps. Recipe: card eases in over 20 frames, fields fill with staggered
starts, a 30-frame hold at the end. Failure note: filling faster than
reading speed made viewers lose the content. Status `draft` until it passes
the review gate in a shipped film.
