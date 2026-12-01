# Worked Example — add Indonesian to an English-only app

## The ask

"App ini cuma Inggris. Tambah bahasa Indonesia, dan pastikan nanti gak ada key
yang ketinggalan."

## Step 1 — plan

Mode `add-language`, preceded by a short `plan` pass. Facts read from the repo:
Vue 3 with vue-i18n, packs in `locales/en.json`, 214 keys, no registry, three
`|| 'Save'` style fallbacks found by grep, enum labels for order status stored
as English strings in the database.

Decisions recorded: source `en`, new locale `id` (status `beta` until review),
UI plus emails in scope, PDFs deferred, no RTL.

## Step 2 — registry and gate first

`locales.config.json`:

```json
{
  "source": "en",
  "packs": "locales/{code}.json",
  "locales": [
    { "code": "en", "scripts": ["Latin"], "status": "live" },
    { "code": "id", "scripts": ["Latin"], "status": "beta" },
    { "code": "en-XA", "status": "pseudo" }
  ]
}
```

Run `node skills/i18n-edho-ferdian/scripts/locale-gate.mjs --self-test`
(passes), then the gate. With an empty `locales/id.json` it prints 214 `parity`
lines and ends `RED: 214 problem(s)`. That is the baseline: the red list is the
work list.

## Step 3 — extract and fix the structural problems

- The three call-site fallbacks are replaced by plain lookups, and a lint
  selector bans the pattern.
- Order statuses become codes in the table with a typed map
  `Record<OrderStatus, Key>`; a `required-keys.txt` generated from the enum
  makes the gate check every status label in every locale.

## Step 4 — translate

Mode `sync`, `targets: id`. Keys are grouped by feature (checkout, orders,
settings), each read in its component for context. Drafts are written through
the file-writing tool, never through a shell heredoc. The keep-as-is list gets
the product name and two plan names.

## Step 5 — gate and sweep

```text
$ node scripts/locale-gate.mjs --config locales.config.json --required required-keys.txt --keep-as-is keep-as-is.txt
FAIL untranslated id settings.menu: identical to source and not on a keep-as-is list
RED: 1 problem(s), 0 warning(s), 3 locale(s)
```

"Menu" is a true cognate, so it is added to `id`'s `sameAsSource`. Green. Then
the pseudo-locale sweep over every route finds a toast built in a script and a
chart title that were never extracted: two more keys, back to Step 4.

## Step 6 — release

`id` stays `beta` until a native reviewer's name and date are recorded; then
the status flips to `live` and the gate's `review` rule starts enforcing it.

## Report (what the user sees)

Ringkasan dalam Bahasa Indonesia: 216 key diterjemahkan, 2 string yang
terlewat ditemukan lewat sweep, 3 fallback dihapus, gate hijau di CI, `id`
berstatus `beta` menunggu review penutur asli.
