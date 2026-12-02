---
name: video-style-edho-ferdian
description: >-
  Measure a reference video's look and pacing (colour grade as a 3D LUT, cut
  rhythm, overlays) and reproduce it: grade, cut and composite new footage,
  verify numerically, hand off an NLE timeline. Use for "tiru look video
  ini", "samakan grading", "bikin video dengan gaya referensi", "LUT dari
  referensi", "cut rhythm".
metadata:
  last_reviewed: "2026-09-24"
---

# Video Style — Edho Ferdian Mode

Two phases with one interface between them — the **style pack**:

1. **Distill** — measure reference footage into a pack.
   `references/distillation.md`.
2. **Apply** — generate or collect footage, grade and cut it against the
   pack, verify, hand off. `references/application.md`.

## The principle everything else follows

**Prompting cannot deliver a grade; measurement can.** In practice,
escalating colour instructions to a video model barely move the result
toward a measured target, while a deterministic grade computed from the
references lands on it in one pass at no generation cost. So:

- the generative model supplies **content, motion, framing and lighting
  structure**;
- the pack supplies **colour and rhythm**.

Generation prompts therefore contain no colour language at all — say
"Colour: none. Render neutral. Grading is applied afterwards." — and keep
*what happens* (the brief) separate from *how it looks* (the style steer),
or style words turn into objects ("teal" becomes a teal prop).

## Non-negotiables

- **Paid provider calls are opt-in per run.** Every stage must have a dry run
  that exercises plans, prompts, track layout and manifests without
  credentials or spending. A live run needs the user's explicit go-ahead and
  its own opt-in switch, not just an API key in the environment.
- **An ambiguous provider timeout is not retried as a new paid job.** Check
  the provider's request log first.
- **Verify numerically before claiming the look matches** — distribution
  shape, not only averages (`application.md` §6). A good-looking MAE has
  shipped visibly broken frames.
- **One genre, one pack.** Never silently reuse one look's measurements for
  another. A measured zero is data; distinguish it from a missing field.
- **Rights.** Reference footage and anything lifted from it (stills, plates)
  may be someone else's work; confirm the user may use it before minting
  assets, and never ship another app's UI or someone's burnt-in titles.
- **A render is not a saved project or creative approval.** Keep source
  assets and versioned project checkpoints; report what was actually saved.

## Tooling

The references specify the method; `references/code-recipes.md` gives
starting code to adapt per project. Typical stack: `ffmpeg` (decode, cut,
composite, re-encode), OpenCV + NumPy (Lab statistics, masks, plates),
PySceneDetect (shot boundaries), a LUT writer (`.cube`), optionally Blender
(3D props) and a VLM for the text spec. Resolve current library and provider
APIs live before writing against them — model IDs, endpoints and prices
drift monthly.

## References

- `references/distillation.md` — pack layout, the measurements that matter
  (zone chroma, median/MAD, contrast, background share), interface masking,
  adaptive cadence detection, overlay plates, grounding a VLM, LUT baking
  pitfalls.
- `references/application.md` — generating takes not shots, cutting rules,
  grading rules, overlays as elements, removing borrowed UI, the 3D branch,
  numeric verification, and NLE/Blender handoff.
- `references/promo-from-product.md` — a 30-60 s product film, engine-agnostic: rhythm, craft, sound and copy rules, brand-to-motion presets, energy arc, beat-sync loop with measured cut error, independent review gate, with/without-music delivery.
- `references/shot-cards.md` — schema and authoring guide for building your own shot-card library from your own work; no media or third-party cards.

## External docs (fixed — see skill-authoring-edho-ferdian's canonical contract)

Before calling a video/image/3D generation provider, PySceneDetect, or the
Resolve scripting API, resolve its current interface live (Context7 or the
provider's model page) — never from memory. Full contract:
`skill-authoring-edho-ferdian` §9.

## Surgical changes (fixed — see skill-authoring-edho-ferdian's canonical contract)

When adjusting an existing pipeline, change only the stage the task names;
do not re-measure a cached pack or re-render untouched shots as a side
effect. Full contract: `skill-authoring-edho-ferdian` §10.

## Worked examples

`references/worked-style-pack.md` — a 10 s clip from a pack: dry run first, takes not shots, grade, cut, numeric check, handoff. Read it when doing the work, not before routing.

`references/code-recipes.md` — PySceneDetect, OpenCV Lab statistics, baking a .cube LUT, ffmpeg grading/cutting/overlays, numeric verification, OTIO handoff. Read it when doing the work, not before routing.

## Usage

| You say | What it loads | Parameters it uses |
|---|---|---|
| "ukur gaya warna dari footage referensi ini" | `distillation.md` | `references` (required), `genre` (required) |
| "bikin video 10 detik dengan look dari pack tadi" | `application.md` | `brief` (required), `pack` (required), `run` (dry or live) |
| "color grade klip ini sesuai pack, tanpa generate baru" | `application.md` §3–6, no provider calls | `takes` (required), `pack` |
| "video promo 40 detik dari screenshot aplikasi" | `promo-from-product.md` | see its own `## Usage` |
| "buat shot card dari karya saya" | `shot-cards.md` | see its own `## Usage` |

| Parameter | Required | Allowed values | Default |
|---|---|---|---|
| `references` | yes (distill) | reference footage the user may use | none; rights are confirmed first |
| `genre` | yes | one name per look | none; one genre, one pack |
| `brief` | yes (apply) | what happens, how long | none; ask |
| `pack` | yes (apply) | a `stylepacks/<genre>/` folder | none |
| `run` | yes | `dry` or `live` | `dry`; live needs your explicit go-ahead |
| `takes` | no | already generated clips | generated only on a live run |

Output is a style pack, or a graded cut with an editable timeline beside
the MP4 and a numeric check against the pack's targets. A worked run is
in `references/worked-style-pack.md`.

## Hands off to (fixed — see skill-authoring-edho-ferdian §11)

When the work reaches one of these, load that skill with the Skill tool
and follow it — don't write its part from memory.

- Captions or copy for the video → `marketing-edho-ferdian`

## Language routing (fixed — see skill-authoring-edho-ferdian's canonical contract)

Communication to the user in Bahasa Indonesia; code, comments, prompts to
generation models, and generated files in English — fixed, never ask. Full
contract: `skill-authoring-edho-ferdian` §7.
