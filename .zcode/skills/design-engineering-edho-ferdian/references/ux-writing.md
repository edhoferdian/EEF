# UX writing — the words inside the interface

Buttons, labels, errors, empty states, confirmations, toasts, onboarding
hints. For marketing copy and landing pages use `marketing-edho-ferdian`;
for making prose sound like Ed, `humanize-edho-ferdian`. This file is about
short text that people read mid-task.

## Before writing

Know the screen, what the person is trying to do, and how they feel at that
moment (hurried, confused, annoyed after a failure). Ask for character limits
and the existing terms in the product. Read the project's current strings
first: new copy must use the vocabulary already there, and one thing gets one
name everywhere.

## Standards

Every string is **useful** (helps the task), **short** (every word has a job,
important word first), **plain** (the reader's words, no jargon), and
**human** (how a helpful person would say it). Active voice, direct verbs,
second person.

## Patterns

| Element | Pattern | Example |
|---|---|---|
| Button | Verb + object, says the outcome | "Save changes", "Send invoice"; not "OK", "Submit" |
| Error | What happened + why (if known) + how to fix | "Payment declined. Your bank refused the card. Try another card." |
| Field error | Field + the rule, next to the field | "Password needs at least 8 characters" |
| Empty state | What goes here + why empty + one action | "No projects yet. Create one to invite your team." |
| Confirmation | Name the thing and the consequence; buttons repeat the action | Title "Delete 3 files?", body "This can't be undone.", buttons "Delete files" / "Keep files" |
| Success | Say what changed, briefly | "Invoice sent to dina@example.com" |
| Loading | Say what is happening, or how long | "Importing 240 contacts..." |
| Tooltip | Adds something the label cannot; never repeats it | "Only visible to your team" |
| Placeholder | An example, never the label | "name@company.com" |

Blame never lands on the person: "That code didn't work" beats "You entered
an invalid code". Do not apologise for routine states; do apologise when
the product lost work.

## Voice versus tone

Voice is steady (who the product is); tone moves with the moment: calm
and brief on errors, light on success, plain and serious on money or data
loss. Humour never blocks a task and never appears in an error about lost
work.

## Capitalisation and punctuation

Pick one rule per product and keep it: sentence case for buttons, labels and
most headings is the safe default. No trailing period on short labels and
buttons; full sentences in body text keep theirs. Numbers as numerals in
UI. Dates and currency in the user's locale format.

## Languages and length

When the product ships in Indonesian and English, write both from the same
intent, not by translating word for word. Expect text to grow 20-40% in
translation, so leave room in buttons and tabs; avoid idioms, puns and
strings built by concatenation (pass whole sentences to the i18n layer).
Mind formal versus informal address in Indonesian and keep one register.

## Review checklist

- [ ] Same term for the same thing everywhere
- [ ] Buttons say what they do; destructive buttons name the target
- [ ] Every error says how to recover
- [ ] No placeholder-as-label; no "click here"
- [ ] Screen-reader text (aria-labels, alt) written, not forgotten
- [ ] Fits at the longest translation and on a narrow screen

## Usage

**Loads when:** the user asks for or reviews interface text: "tulis teks
error", "copy tombol", "empty state", "microcopy", "rapikan label", or a
review turns up vague strings.

**Example invocations**

- "Tulis ulang pesan error ini supaya jelas: 'Terjadi kesalahan'."
- "Write the empty state and confirm dialog for deleting a workspace."
- "Audit microcopy di alur checkout, bahasa Indonesia santai."

| Parameter | Required | Values | Default |
|---|---|---|---|
| element | required | button, error, empty state, confirmation, toast, onboarding, audit | none (ask) |
| language | optional | id, en, both | match the product's existing strings |
| tone | optional | neutral, warm, formal | match existing voice |
| limit | optional | max characters per string | none |

**Worked example.** Input: error "Something went wrong" on a failed upload.
Context: file over the size cap. Output: "Upload failed. The file is over
10 MB. Choose a smaller file." plus the button "Choose another file".
Alternative for a warmer product: "That file is a bit large (limit 10 MB).
Try a smaller one."
