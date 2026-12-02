# Worked Example — a 10 s piece from an existing style pack

## The ask

"Pakai pack `moody-night` yang sudah ada, bikin klip 10 detik jalan malam di
kota. Jangan keluar biaya dulu."

## Step 1 — dry run first

Paid calls are opt-in, so the first run is a dry run: it writes the plan,
the prompts, the track layout and the manifest without credentials or
spending. Read from the pack: `cadence.json` says shots average about 0.8 s,
so a 10 s piece is about a dozen cuts. The provider's minimum clip is longer
than a shot, so the plan groups shots into takes of about 5 s (two takes, not
a dozen calls).

Prompts say what happens and carry no colour words, with a line such as
"Colour: none. Render neutral. Grading is applied afterwards." The look comes
from `look.cube` later.

## Step 2 — the user's go-ahead

The plan shows two takes and the provider's cost. Only when the user says go
is the live switch set. If a call times out, check the provider's request log
before retrying so the same job is not paid twice.

## Step 3 — grade and cut

Grade each take with the pack, then cut inside the takes to the pack's shot
lengths. Overlays, if any, are elements from `plates/`, not a colour wash.

## Step 4 — verify numerically

Compare against the pack's targets, not the source clip's: share of frame
below L\* 10, per-zone chroma error (median), contrast, banding between
occupied histogram bins, and the mean and spread of shot length. Use the
same Lab dtype as the pack did.

The check is a small script written from `code-recipes.md` (numeric
verification) and kept with the project. Saying "matches the look" without
these numbers is not allowed.

## Step 5 — report

- Inspected: the pack's `cadence.json`, `grade.json`, `look.cube`.
- Produced: two takes, the graded cut, an editable timeline (FCPXML or EDL)
  beside the MP4, and a handoff note with the targets and a "do not apply
  `look.cube` again" line.
- Verified: the numeric check above. Not verified: how it feels in the
  user's editor, and creative approval, which belongs to the user.
