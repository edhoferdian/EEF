---
name: legal-ops-edho-ferdian
description: >-
  Draft agreement paperwork from one template plus a JSON spec per
  counterparty (NDA, referral fee, non-circumvention, master services), add
  deals by Schedule A, and prepare e-sign envelopes as drafts. Not legal
  advice. Use for "bikin perjanjian dari template", "master agreement", "NDA
  untuk banyak partner", "siapkan envelope e-sign".
metadata:
  last_reviewed: "2026-09-24"
---

# Legal Ops — Edho Ferdian Mode

Two linked workflows that turn paperwork into tracked, diffable source:

1. **Drafting** — one counsel-approved template, one JSON spec per
   counterparty, one build step. `references/agreement-drafting.md`.
2. **Envelope preparation** — placing signature/date/text fields in a web
   e-signature composer through an already signed-in browser session, then
   saving a draft for the operator. `references/esign-field-placement.md`.

## Non-negotiables

- **Not legal advice.** This skill produces documents and automation; it does
  not decide whether terms are enforceable, appropriate, or compliant in a
  jurisdiction. Every clause must come from, or be reviewed by, qualified
  counsel. Say so to the user whenever you hand over a document.
- **Everything is a DRAFT.** A successful build or conversion proves an
  artifact exists — not legal completeness, signing authority, or readiness
  to send. There is no "execution copy" mode; an execution version is a
  separate, reviewed record.
- **The agent never signs, declines, voids, sends, or enters credentials.**
  Sending an envelope requires an explicit operator instruction bound to the
  exact envelope (see the hard gate in the e-sign reference), consistent
  with `safe-execution-edho-ferdian` Gate 2.
- **Notices to counterparties go through approval.** A Schedule A notice or
  any contractual message reaches a counterparty only via
  `counterparty-comms-edho-ferdian`'s approval loop.
- **Signed documents are immutable.** Later changes produce a new draft or a
  notice; the executed file is never edited or regenerated in place.

## Workflow at a glance

1. Put the counsel-approved template and each counterparty's spec under
   version control; generated `.md`/`.docx` output stays out of it.
2. Build with `scripts/build-agreement.js` (Node 18+, no dependencies;
   pandoc optional for `.docx`). Diff the Markdown against the previous
   draft before anyone reviews it.
3. After counsel review, prepare the envelope in the e-sign composer:
   calibrate, place fields per recipient, capture evidence, save as draft.
4. The operator reviews the draft envelope and the evidence screenshot, then
   sends it themselves or gives a bound send instruction.
5. For later deals under an executed agreement, follow the Schedule A notice
   procedure — confirm authority first, approve the exact notice, record
   delivery evidence, then rebuild an internal consolidated **draft** view.

## References

- `references/agreement-drafting.md` — template placeholders, spec format
  and validation, role table, build command and failure modes, signature
  page geometry, and the Schedule A notice procedure.
- `references/esign-field-placement.md` — trusted browser target checks,
  recipients and signing order, coordinate calibration, per-recipient field
  placement, evidence capture, the hard gate, and a checklist.
- `references/master-template.example.md` — skeleton template with
  bracketed placeholders for counsel-approved clauses.
- `references/spec.example.json` — example counterparty spec.

## External docs (fixed — see skill-authoring-edho-ferdian's canonical contract)

pandoc options and a specific e-signature provider's composer UI change over
time — resolve them live (Context7 or the provider's current docs) before
automating against them. Full contract: `skill-authoring-edho-ferdian` §9.

## Surgical changes (fixed — see skill-authoring-edho-ferdian's canonical contract)

When editing a template or spec, change only the clause or field the task
names and rebuild; never reflow or "tidy" counsel-approved wording as a side
effect — a cosmetic diff in legal text still needs review. Full contract:
`skill-authoring-edho-ferdian` §10.

## Worked examples

`references/worked-agreement.md` — JSON spec per counterparty, a renderer that refuses missing values, Schedule A amendments, and an e-sign envelope kept as a draft. Read it when doing the work, not before routing.

## Usage

| You say | What it loads | Parameters it uses |
|---|---|---|
| "bikin NDA dari template untuk 5 partner" | `agreement-drafting.md`, `scripts/build-agreement.js` | `template`, one `spec.json` per counterparty, `out-dir` |
| "tambah deal baru di Schedule A untuk Acme" | `agreement-drafting.md` Schedule A procedure | `counterparty`, `schedule row`, authority confirmation |
| "siapkan envelope e-sign, jangan dikirim" | `esign-field-placement.md` | `document`, `recipients` (in signing order), `composer session` |
| "Build the master agreement as Markdown only" | build step with `--markdown-only` | `template`, `spec`, `out-dir` |
| "jadwal tanda tangan jadi satu draft gabungan" | consolidated internal draft view | `executed agreement`, `schedule rows` |

| Parameter | Required | Allowed values | Default |
|---|---|---|---|
| `template` | yes | counsel-approved Markdown template with bracketed placeholders | none; the skill does not write clauses |
| `spec` | yes, one per counterparty | JSON as in `references/spec.example.json` (legal name, role, signer, schedule) | a missing value stops the build |
| `out-dir` | yes | a folder for generated output, kept out of version control | none |
| `--markdown-only` | no | skip the `.docx` conversion | off; `.docx` needs pandoc, and a failed conversion exits 1 |
| `recipients` | for e-sign | name, email and signing order per signer | none; asked |

Output is a `<file> MASTER.md` with a DRAFT banner (and a `.docx` unless
skipped) or an e-sign envelope saved as a draft with an evidence
screenshot. Not legal advice, and nothing is signed or sent without your
bound instruction. A worked run is in `references/worked-agreement.md`.

## Hands off to (fixed — see skill-authoring-edho-ferdian §11)

When the work reaches one of these, load that skill with the Skill tool
and follow it — don't write its part from memory.

- Sending the agreement to the counterparty → `counterparty-comms-edho-ferdian`

## Language routing (fixed — see skill-authoring-edho-ferdian's canonical contract)

Communication to the user in Bahasa Indonesia; code, comments, and generated
files in English — fixed, never ask. The agreement's own language is the one
counsel chose for the template, not this rule. Full contract:
`skill-authoring-edho-ferdian` §7.
