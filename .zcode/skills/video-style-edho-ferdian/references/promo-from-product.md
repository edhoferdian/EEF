# Promo from product — a 30-60 s product film, engine-agnostic

For a short promotional film built from a real product's screens. The method
is independent of the engine: a code-driven renderer, a motion tool or an
editor all work. Colour and rhythm measurement from reference footage is
`distillation.md` / `application.md`; reusable shot recipes are the user's own
library (`shot-cards.md`). Provider and library APIs are resolved live, never
from memory.

## 0. Brief first

Before any shot: the product's job in one sentence, the audience, the
features that must appear (a list, each of which earns at least one shot),
the runtime, the delivery formats, and what must not be claimed. Capture
real screens or faithful recreations; do not show features that do not exist
or data presented as real results. Record decisions in one spec file so a
later change has an audit trail.

## 1. Rhythm rules

- **Let information land.** After a key element settles, hold still before
  the next cut. Give the brand mark at the start and end at least a full
  second.
- **Speed is acceleration.** Use eased, staggered motion, never constant
  speed. For many similar elements, speed up as they arrive and end with a
  half-second stop.
- **Slower than first instinct.** Default one notch slower. The main action
  of the opening shot is a full arc of about three seconds; simulated
  interaction (typing, filtering, clicking) runs at human speed so a viewer
  could follow along.
- **Only one hero at the start.** One subject with a complete move beats a
  crowd.
- **One technique, one starring role.** A given animation trick is the hero
  of one shot in the whole film; repeated shots and repeated taglines go.
- **Whole-frame impacts are rationed.** Anything that moves the entire
  frame or camera (scale pump, shake, flash) appears at most three times in
  the film; by default only the elements move.

## 2. Craft rules

- Real screenshots for existing pages; hand-built UI only for new ones.
- Keep the camera steady; no hand-held shake on a product film.
- Highlights and shine effects are rare: at most once per shot, on the
  hero, clipped inside its rounded edges.
- Dense-information shots face the camera straight on; text close-ups may
  tilt, verified shot by shot.
- A fly-in ends in a real slot in the layout, never floating above it.
- Mock documents look published: real typography, filled text, the full
  layout in frame.
- Text meant to be read has a minimum height measured in final pixels
  (about 5% of frame height for captions, 3% for secondary text).

## 3. Sound rules

- Choose music and effects by film type, not by event: a firm electronic
  beat and cinematic effect vocabulary (whoosh, impact, riser, sparkle),
  not game-style bleeps.
- Pin every effect to a frame in one table with a note on the action it
  matches. When several repeat, alternate two samples, step the volume
  down and tighten the gaps.
- Foley beats decoration: typing gets a keyboard sound, items dropping in
  get pops, trimmed to the exact length of the action.
- Do sound after the picture is locked; any change to timing means
  re-pinning the whole table.
- Measure two offsets: the output track's start offset in your render
  pipeline, and the lag between a sample's file start and its peak.
- Music and effects must be licensed for your use; keep the source and
  licence next to the file.

## 4. Copy rules

Write the lines after the picture is locked, for the final shots. Tagline
form: team or product, feature name, concrete benefit; replace abstract
metaphor with a specific noun. Notes inside 3D shots live in the same 3D
space and perspective as the shot. No second tagline in a caption card.

## 5. Brand-to-motion presets

Pick one row from the brand's own character, then adjust; never apply a
fixed audience-to-style table.

| Brand character | Easing and speed | Overshoot | Hold | Palette and surface |
|---|---|---|---|---|
| Calm, trustworthy | Long ease-out, slow | None | Long | Light, soft shadows |
| Technical, precise | Short, snappy, linear micro-moves | None | Medium | Dark or neutral, thin lines |
| Playful, friendly | Springy, mid speed | Visible | Short | Saturated, rounded |
| Premium, editorial | Slow, deliberate, large type | Slight | Long | Restrained, high contrast |
| Bold, energetic | Fast in, hard stop | Small | Short but exact | High-chroma accent |

Write the chosen row and the brand tokens (colours, type, radius) in the spec.

## 6. Energy-arc skeleton

A default curve for a 30-60 s multi-feature film. It is a starting point;
deviating on purpose is fine if the spec says why. For a 15 s clip or a
single-feature product, merge segments but keep the held opening and the
peak close.

| Segment | Share of runtime | Energy | Job |
|---|---|---|---|
| 1. Brand open | 8-12% | Low | Mark appears, holds, hands over to the product |
| 2. One hero | 12-15% | Medium, slowest and richest | One subject, one full move, introduces the product's basic unit |
| 3. Feature climb | 55-65% | Alternating medium-high and low | One feature per shot; breathing caption cards between shots |
| 4. Close | 13-16% | Peak of the film | Representative pieces of shown features gather around the mark; hold on the sign-off |

Procedure: count features N; budget frames for segments 1, 2, 4 and the
caption cards first; split the remainder over segment 3; **reserve the hold
frames of every shot before animating**, not after. Alternate high-energy
shots with steadier ones; put the densest, document-like shot just before the
close. Choose a transition style for each seam and take its frames from the
neighbouring shots' budgets.

## 7. Beat-sync loop (when music is chosen up front)

Music first: until the beat grid is validated, do not storyboard. If the
timing does not fit, change durations, never the user's words.

1. **Fit a grid.** Detect beats, then fit an evenly spaced line to the whole
   beat sequence for true tempo and phase; the single tempo number from a
   detector can be off by percent. Keep all times in float seconds; round to
   frames only at the last step.
2. **Resolve half and double time.** Score 0.5x, 1x and 2x candidates;
   the right grid puts most kicks on whole beats.
3. **Separate drums when the mix is thick**, and detect on the drum track.
4. **Classify hits** by band: low for impacts, mid for swaps and cuts, high
   for micro-motion density. The hit list is a pool of candidates, not a
   trigger list.
5. **Accept the grid with numbers**: share of beats that land on a real
   transient (aim for 98% or more), mean absolute error (under about 10 ms),
   drift over the track (under about 5 ms), and a valid first beat. Save
   all candidates and the reason for the winner.
6. **Write the timeline in beats**, converted by one helper, so a change of
   track edits two constants. Dense regular cuts use the grid; sparse
   accents and final holds pin to real transients; effects align by their
   internal peak, not their file start.
7. **Measure the cut error after rendering.** Detect each cut and impact in
   the output and compare to the target beat. Aim for every cut within about
   three frames (the visible threshold); two frames or better is good. Fix
   systematic offsets in the offset constant, not by nudging single cuts.

Music sets timing, not amplitude: kicks are on nearly every beat of a strong
track, so move elements on the beat but keep whole-frame hits to the three
strongest accents.

## 8. Independent final-review gate

Before delivery, a reviewer who did **not** make the film checks it from a
clean context. Do not give the reviewer your reasoning, history or the
outcome you expect. Inputs: the rendered file and a key frame per shot, the
brief and must-show features, the decision table, the feature-to-shot map,
the visual direction and brand tokens, the shot list, captions and sound
plan. A missing input is "cannot verify", never guessed.

Check four groups: **product** (positioning clear, no claim the product
cannot support), **features** (each must-show feature has a clear shot, each
shot adds new information), **visual direction** (type, palette, motion
character match the spec, nothing forbidden appears), **craft** (the rules
above: holds, readable text sizes, no excessive whole-frame hits, sound pinned
to frames). Report per item pass, fail or cannot verify, with the frame or
timestamp. Render and look at frames yourself before asking anyone else.

## 9. Delivery

Deliver a pair: **with music** and **without music** (effects and voice
only), plus the caption text and the shot list. The version without music
lets the user lay their own track or edit elsewhere. Keep the spec, the
sound table and the beat data with the project.

## Usage

**Loads when:** the user wants a promotional or launch film made from a real
product's screens: "video promo produk", "buat video demo 45 detik",
"trailer app", "sinkronkan dengan musik".

**Example invocations**

- "Bikin video promo 40 detik untuk aplikasi kasir ini dari screenshot-nya."
- "Plan a 30 s product film with an energy arc and cut it to this track."
- "Review final video ini secara independen sebelum aku kirim."

| Parameter | Required | Values | Default |
|---|---|---|---|
| product brief | required | job, audience, must-show features | none (ask) |
| runtime | optional | seconds | 45 |
| music | optional | track path, none yet | none yet (no beat sync) |
| brand character | optional | one preset row or custom | derive from brand tokens |
| engine | optional | any renderer or editor | the project's existing one |
| outputs | optional | with music, without music, both | both |

**Worked example.** Product: a bookkeeping app, 45 s, six features. Open on
the mark, hold one second. One hero shot: a single invoice card fills in over
three seconds. Four feature shots with two caption cards between them. Close
with pieces of five features gathering around the mark, holding at the end.
Track supplied: a grid fit gives 124.0 BPM, 99% of beats on transients,
drift 3 ms. After rendering, cuts measure within two frames. A separate
reviewer flags a feature shot with no new information; it is merged. Delivered
with and without music.
