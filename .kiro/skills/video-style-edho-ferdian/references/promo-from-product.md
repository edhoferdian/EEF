# Promo from product — a short film built from real screens

Guidance for a half-minute to one-minute promotional film assembled from a
real product's interface. It does not depend on a rendering engine: a
code-driven renderer, a motion tool or an editor all fit. Colour and rhythm
measured from reference footage is covered in `distillation.md` and
`application.md`; reusable shot recipes are the user's own library
(`shot-cards.md`). Resolve any tool or provider API from its live docs.

## Start from a written brief

Settle these before the first shot: what the product does in one sentence,
who watches, the features that must appear (each earns at least one shot of
its own), the target length, the delivery formats and any claim that must
not be made. Use real screens, or faithful rebuilds of them. Never show a
feature that does not exist or sample data dressed up as real results.
Keep the decisions in one spec file so later edits have a trail.

## Pacing

**Give information time to register.** Once a key element has settled, let it
sit still before cutting. The brand mark deserves a hold of at least a
second both when it opens and when it signs off.

**Speed comes from acceleration.** Motion eased in and out, staggered, reads
as quality; steady-speed motion reads as cheap. When many similar items
arrive, let them accelerate and finish with a short pause of about half a
second.

**Err on the slow side.** Begin one notch slower than feels natural. The
opening move should be one complete arc lasting around three seconds, and
simulated interaction (typing, filtering, clicking) should run at a pace a
person could follow.

**Open with a single subject.** One element with a full move outshines a
crowd.

**Spend each technique once.** An animation device should star in one shot
only; duplicated shots and repeated taglines get cut.

**Ration whole-frame impacts.** Anything that jolts the entire picture or
camera (a scale pump, a shake, a flash) should be rare, a handful across the
film at most. By default, move elements rather than the frame.

## Picture craft

- Use genuine screenshots for existing pages; build UI by hand only for what
  does not exist yet.
- Keep the camera steady.
- Use highlights and sheen sparingly: once per shot, on the hero, clipped to
  its rounded edge.
- Face dense screens head-on; text close-ups may tilt, checked shot by shot.
- A flying element must come to rest in a real slot in the layout.
- Mock documents should look published: real typography, filled text, the
  whole layout in view.
- Measure the readable size of text in final pixels, not in design units:
  roughly one twentieth of the frame height for captions and about a
  thirtieth for secondary text.

## Sound

- Choose music and effects for the kind of film, not event by event: a firm
  electronic pulse and a cinematic vocabulary (whoosh, impact, riser,
  sparkle), not game-style blips.
- Keep one table pinning each effect to a frame with a note on the action it
  matches. For repeating effects, alternate two samples, lower the level
  step by step and tighten the gaps.
- Realistic sound beats decoration: typing gets keyboard sound, items
  dropping in get pops, each trimmed to the exact length of the action.
- Do sound after the picture is locked; any timing change means re-pinning
  the table.
- Measure two offsets: where your render pipeline starts the audio, and how
  far each sample's peak lies from its file start.
- Check licences for music and effects and keep the source and terms next to
  each file.

## Words

Write lines after the picture is final, against the final shots. A tagline
should combine who, the feature's name and a concrete benefit; swap abstract
metaphors for plain nouns. Notes placed inside 3D shots live in that shot's
own space and perspective. A caption card must not repeat the closing tagline.

## Matching motion to the brand

Choose the character from the brand itself, not from a stock
audience-to-style rule, then tune.

- **Calm and trustworthy:** long eased moves, slow, no overshoot, long
  holds, light surfaces with soft shadows.
- **Technical and precise:** short snappy eased moves, no overshoot,
  medium holds, dark or neutral palettes, thin lines.
- **Playful and friendly:** springy, mid speed, visible overshoot, short
  holds, saturated rounded forms.
- **Premium and editorial:** slow and deliberate, large type, slight
  overshoot at most, long holds, restrained high contrast.
- **Bold and energetic:** fast entry, hard stop, small overshoot, brief
  but exact holds, one high-chroma accent.

Record the chosen character and the brand tokens (colours, type, radius) in
the spec.

## Shaping the energy over time

A multi-feature film usually benefits from four phases: a quiet brand
opening (roughly a tenth of the runtime), a single hero shot that is the
slowest and richest (somewhat more than a tenth), a long climb through the
features (the bulk of the film, alternating busier and calmer shots, with
short caption cards between them), and a finale where the energy peaks
(about a seventh), pieces of the features gathering around the mark before
a final hold. Treat these as proportions you may adjust. For a very short
clip or a one-feature product, merge phases, but keep the held opening and
the peak ending.

To plan frames: count the features; set aside budgets for the opening, the
hero, the finale and the caption cards; divide what remains across the
feature shots; and **reserve each shot's hold frames before animating**, not
afterwards. Alternate energetic shots with steadier ones and put the densest,
document-like shot shortly before the finale. Choose the transition for each
seam and take its frames from neighbouring shots.

## Cutting to music

If a track is fixed up front, validate its beat grid before storyboarding;
if durations do not fit, change durations, not the user's wording.

1. **Fit a grid to the whole beat sequence.** A beat tracker's single tempo
   figure can be off by a few percent; a straight-line fit through every
   detected beat gives the real tempo and phase. Keep times in seconds and
   round to frames only at the very end.
2. **Settle half or double time.** Test half, equal and double
   candidates; the right grid puts most kicks on whole beats.
3. **Isolate the drums** when the mix is dense, and detect on that track.
4. **Sort hits by frequency band**: low for impacts, middle for swaps and
   cuts, high for how dense small motion may be. The list is a pool of
   candidates, not a trigger list.
5. **Accept a grid on measured criteria**: the share of grid beats that
   coincide with real transients (about 98% or better), the mean absolute
   error (roughly 10 ms or under), drift across the track (a few ms), and a
   first beat that lands on a genuine onset. Keep every candidate and the
   reason the winner won.
6. **Author the timeline in beats** through one helper, so a new track means
   changing two constants. Steady, regular cuts follow the grid; isolated
   accents and the final hold pin to real transients; sound effects align
   by their internal peak, not their file start.
7. **Measure cut error after rendering.** Detect cuts and impacts in the
   output and compare with the target beats. Visible error starts around
   100 ms, which is 3 frames at 30 fps and 6 frames at 60 fps; aim to stay
   inside it and treat about 70 ms as good. Correct a systematic offset in
   the offset constant rather than nudging single cuts.

Music dictates timing, not size: a strong track has a kick on nearly every
beat, so moving elements on the beat is fine while whole-frame hits stay with
the few strongest accents.

## Independent final review

Before delivery, someone who did not make the film reviews it in a clean
context. Withhold your reasoning, history and expected outcome. Provide the
rendered file with a key frame per shot, the brief and must-show list, the
decision table, the feature-to-shot map, the visual direction and brand
tokens, and the shot list, captions and sound plan. Anything missing is
reported as "cannot verify", never guessed.

The reviewer covers four areas. **Product:** is the positioning clear and
every claim supportable? **Features:** does each must-show feature have a
clear shot, and does every shot add something new? **Direction:** do type,
palette and motion character match the spec, with nothing forbidden
present? **Craft:** holds, readable text size, restrained whole-frame
impacts, sound pinned to frames. Each item comes back pass, fail or cannot
verify, with a timestamp or frame. Do your own frame-by-frame look at the
render first.

## Handing it over

Deliver two versions: one with music, one with only effects and voice, plus
the caption text and the shot list. The music-free cut lets the user add a
track or finish elsewhere. Keep the spec, sound table and beat data with the
project.

## Usage

**Loads when:** the user wants a promotional or launch film made from a real
product's screens: "video promo produk", "buat video demo 45 detik",
"trailer app", "sinkronkan dengan musik".

**Example invocations**

- "Bikin video promo 40 detik untuk aplikasi kasir ini dari screenshot-nya."
- "Plan a 30 s product film with an energy plan and cut it to this track."
- "Review final video ini secara independen sebelum aku kirim."

| Parameter | Required | Values | Default |
|---|---|---|---|
| product brief | required | job, audience, must-show features | none (ask) |
| runtime | optional | seconds | 45 |
| music | optional | track path, none yet | none yet (no beat sync) |
| brand character | optional | one of the characters above or custom | derive from brand tokens |
| engine | optional | any renderer or editor | the project's existing one |
| outputs | optional | with music, without music, both | both |

**Worked example.** A bookkeeping app, 45 s, four must-show features
(invoicing, reminders, reports, bank import). Plan: the mark opens and
holds a second; a hero shot of one invoice filling in over about three
seconds; four feature shots, one per feature, with two caption cards between
them; a finale where pieces of all four features gather around the mark and
hold. A supplied track fits at 124 BPM with 99% of beats on transients and
3 ms drift. After rendering, the worst cut sits 2 frames off at 30 fps
(about 67 ms). An independent reviewer flags that the reminders shot repeats
the invoicing motion; it is reworked. Delivered with and without music.
