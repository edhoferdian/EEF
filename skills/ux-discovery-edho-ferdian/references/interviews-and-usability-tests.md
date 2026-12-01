# Interviews and usability tests

## Screener

Five to eight questions that admit the right people and exclude the wrong
ones: role or situation, how recently they did the relevant task, tools they
use, and one disqualifier (works at a competitor or at your company). Ask for
facts about behaviour, not opinions. Do not reveal what the right answer is.

## Interview guide (30 to 45 minutes)

| Block | Minutes | Content |
|---|---|---|
| Warm-up | 3 | who they are, consent to record, "no right answers" |
| Context | 7 | their role and typical week |
| The last time | 15 | "tell me about the last time you [did the task]": steps, tools, trouble, workarounds |
| Digging | 10 | follow up on specifics with "what happened next?", "why?", "how did you decide?" |
| Wrap-up | 3 | "what did I not ask?", thanks, next steps |

Rules: ask about the past, not the future; one question at a time; silence is a
tool; do not lead ("don't you find it annoying?"); do not pitch.

## Usability test plan

1. **Goals:** two or three questions about the design ("can people find
   export?").
2. **Tasks:** 5 to 7 realistic scenarios with a clear end state and **no
   interface words** in the instructions ("send the monthly report to your
   boss", not "click Share").
3. **Success criteria** per task: completed unaided, completed with a hint,
   failed, plus time and errors if useful.
4. **Facilitation:** think aloud, do not help; if stuck for more than a minute
   ask "what are you expecting to happen?"; record screen and voice.
5. **After each task** a one-line confidence rating; after the session, three
   open questions (best, worst, what was missing).
6. **Pilot** with one colleague first to fix broken tasks.

## Notes template

For each observation write three columns: **what happened** (observed), **what
they said** (verbatim, in quotes), **my interpretation** (kept separate and
marked). Never merge the columns while taking notes.

## Usage

| You say | Parameters |
|---|---|
| "buatkan panduan wawancara" | `goal` (required), `minutes` (default 40), `language` (default: participants') |
| "rencana usability test untuk prototipe ini" | `prototype` (required), `tasks` (default: 5 proposed from the main flows), `participants` (default 5) |
| "buat screener" | `target_user` (required), `exclude` (optional) |
