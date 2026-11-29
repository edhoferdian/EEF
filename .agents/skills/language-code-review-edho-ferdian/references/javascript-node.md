# Language Lens — JavaScript / Node.js

**FOLD-M.** Medium-depth and plausible; not yet verified against a project
of Edho's own.

**Detect.** A `package.json` with no `typescript` dependency and no
`tsconfig.json`, or any `.js`/`.mjs`/`.cjs` file in scope. For a TypeScript
project, load `typescript.md` instead and treat this file as a supplement for
the Node runtime items only (event loop, streams, process lifecycle). For
Nest, load `nestjs.md`; for React/Vue/Angular, their own lens.

**Boundary — read before flagging anything.** Generic injection, secrets,
nesting and magic numbers belong to `references/review-checklist.md`. Node
security items (prototype pollution, `child_process` with user input, path
traversal in `fs`) live in `security-review-edho-ferdian`. This lens covers
**JavaScript semantics and the Node runtime**: coercion, async control flow,
the event loop, streams, module systems and process lifecycle.

**Code placement.** Findings land as **CQ-18 (JavaScript / Node idiom
anti-patterns)** under Domain 1; event-loop blocking that costs latency is
reported under PERF with the same CQ-18 tag in the title.

---

## Ground-truth commands

```bash
node --check src/index.js                 # syntax only
npx eslint . --max-warnings 0             # no-undef, no-unused-vars, eqeqeq, no-return-await
npm test                                  # or: node --test
npm audit --omit=dev                      # dependency advisories
node --trace-warnings --unhandled-rejections=strict src/index.js
node --cpu-prof src/index.js              # confirms event-loop blocking claims
```

---

## Lens criteria

### HIGH

- **Unhandled rejection / missing `await`**: an `async` function called
  without `await` or `.catch`, or `forEach(async ...)` which discards the
  promises entirely. Since Node 15 an unhandled rejection terminates the
  process by default. Use `for...of` with `await`, or `Promise.all`/
  `allSettled` on `map`. **CQ-18.**
- **Event-loop blocking in a request path**: `fs.readFileSync`,
  `crypto.pbkdf2Sync`, `JSON.parse` of a huge body, a regex with nested
  quantifiers (ReDoS), or a tight CPU loop inside a handler. Move it to a
  worker thread or a stream. Confirm with `--cpu-prof`. **CQ-18.**
- **Callback-style API mixed with promises** without `util.promisify`/
  `fs/promises`, producing a path where an error is thrown inside a callback
  and escapes every `try/catch`. **CQ-18.**
- **Loose equality and truthiness bugs**: `==` against non-null values,
  `if (count)` where `0` is valid, `||` used for defaults where `??` is meant
  (`port || 3000` swallows `0`). **CQ-18.**
- **Stream misuse**: `pipe` without error handling on each stage (errors do
  not propagate, handles leak); prefer `stream.pipeline` /
  `stream/promises`. Ignoring backpressure by `await`-less `write()` in a loop.
  **CQ-18.**
- **Shared mutable module state in a server**: a module-level cache, array or
  counter mutated per request without a bound, so memory grows and requests
  leak data into each other. **CQ-18.**
- **No graceful shutdown**: no `SIGTERM` handler closing the server and
  draining connections, so a deploy drops in-flight requests. **CQ-18.**

### MEDIUM

- **ESM/CJS confusion**: `require` in an `"type": "module"` package,
  `__dirname` in ESM (use `import.meta.dirname`/`fileURLToPath`), default
  vs named import mismatch of a CJS package. **CQ-18.**
- **`var`, implicit globals, missing `"use strict"` in CJS** where a typo
  creates a global. **CQ-18.**
- **Array/object mutation through `sort`, `reverse`, `splice`** on shared
  state; prefer `toSorted`/`toReversed` on supported runtimes. **CQ-18.**
- **`Date` arithmetic with local time**, or `new Date(string)` of a
  non-ISO string whose parse differs between engines. **CQ-18.**
- **Floating-point money** (`0.1 + 0.2`) instead of integer minor units or a
  decimal library. **CQ-18.**
- **`process.env` read deep inside functions** with no startup validation, so
  a missing variable fails at the first request, not at boot. **CQ-18.**
- **`console.log` as the logging layer** in a service: no level, no
  structure, no redaction. **CQ-18.**
- **Unpinned engines**: no `engines` field and no `.nvmrc`, so CI and prod
  run different Node majors. **CQ-18.**

---

## Testing lens

- `node:test` or Vitest/Jest: fake timers (`mock.timers`, `vi.useFakeTimers`)
  instead of real `setTimeout` waits.
- A test that passes because an `await` was forgotten (the assertion runs
  after the test ended) is the most common false green; lint with
  `require-await` and `no-floating-promises` equivalents.
- Network and fs calls mocked at the module boundary, not by patching
  globals that leak between tests.

---

## False-positive traps

- `==` against `null` (`x == null`) is the idiomatic "null or undefined" check.
- A sync fs call in a CLI start-up path or a build script is fine; it only
  matters in a long-lived server's request path.
- `forEach` with a sync callback is not a finding; only `forEach(async ...)`.
- A module-level `Map` used as a bounded LRU with eviction is a cache, not a leak.

## Escalate to general domain when…

- Input reaches `child_process`, `fs` paths, `eval` or `vm`:
  `security-review-edho-ferdian`.
- A latency claim needs a flamegraph: `performance-audit-edho-ferdian`.
- The project is TypeScript: `typescript.md` first.

---

## Usage

**When it loads.** `package.json` without TypeScript, or `.js`/`.mjs`/`.cjs`
files in scope.

**Example invocations.**

- ID: "review service Node ini, cari yang bikin event loop macet"
- ID: "cek penanganan async dan shutdown di `server.js`"
- EN: "review this Express handler for async and stream mistakes"
- EN: "audit the Node scripts for unhandled rejections"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `runtime` | optional | `server`, `cli`, `script` (a `cli`/`script` relaxes sync-IO findings) | auto-detected |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```js
app.post("/import", async (req, res) => {
  const rows = JSON.parse(fs.readFileSync(req.body.path, "utf8"));
  rows.forEach(async (r) => { await db.insert(r); });
  res.send({ ok: true });
});
```

- **[HIGH, CQ-18]** `forEach(async ...)` fires every insert unawaited; the
  response says `ok` before any row is written and a failure becomes an
  unhandled rejection. Use `for (const r of rows) await db.insert(r)` or a
  bounded `Promise.all`.
- **[HIGH, CQ-18]** `readFileSync` plus a large `JSON.parse` blocks the loop
  for every other request; stream and batch. Confirm with `--cpu-prof`.
- Path from `req.body.path` is a traversal risk: cross-reference
  `security-review-edho-ferdian` rather than writing it up here.
