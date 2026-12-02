# Language Lens — TypeScript

**FOLD-M.** Medium-depth and plausible; not yet verified against a project
of Edho's own. Treat findings with the Ground-truth rule in `SKILL.md`.

**Detect.** A `tsconfig.json` at the repo root (or in a workspace package),
or any `.ts`/`.tsx`/`.mts`/`.cts` file in review scope. This is the base
layer for the TypeScript frameworks: load `react.md`, `angular.md`,
`nestjs.md`, `vue.md` or `react-native.md` on top when their manifest signal
also matches. Plain JavaScript files go to `javascript-node.md` instead.

**Boundary — read before flagging anything.** Generic injection, secret
handling, function length/nesting/magic numbers and generic N+1 are owned by
`references/review-checklist.md` in the general skill. This lens adds only
what is specific to **TypeScript's type system and compiler configuration**:
where the types lie, where they are switched off, and where runtime and
declared shape diverge.

**Code placement.** Findings land as **CQ-17 (TypeScript type-system and
config anti-patterns)** under Domain 1. Type holes that become exploitable
(unvalidated input trusted as a typed object) are cross-referenced to
`security-review-edho-ferdian`, not re-argued here.

---

## Ground-truth commands

```bash
npx tsc --noEmit -p tsconfig.json          # confirms every type finding below
npx tsc --noEmit --showConfig              # the strictness the project really runs with
npx eslint . --ext .ts,.tsx                # typescript-eslint rules (no-floating-promises, no-explicit-any)
npx knip                                   # unused exports/files/deps, when the project uses it
npx vitest run --coverage                  # or jest; behaviour, not type design
```

A finding that `tsc` or typescript-eslint would report is not [High
confidence] until you ran it. Reading a cast and calling it unsafe is
reasoning, not verification.

---

## Lens criteria

### HIGH

- **`strict` off or partly off** (`strict: false`, `noImplicitAny: false`,
  `strictNullChecks: false`) in a project that is not mid-migration: every
  other type finding in the file becomes weaker. Check `tsc --showConfig`,
  not only the root file, because `extends` can undo it. **CQ-17.**
- **Type assertion standing in for validation**: `JSON.parse(s) as Config`,
  `await res.json() as User`, `req.body as CreateOrder`. The compiler now
  believes a shape the runtime never checked. The fix is a schema parse at the
  boundary (zod, valibot, a hand-written guard) and a type derived from it.
  **CQ-17.**
- **`any` leaking through a public signature** (parameter, return type,
  exported constant, generic default). One `any` at an API edge disables
  checking in every caller. Prefer `unknown` plus narrowing. **CQ-17.**
- **Floating promise**: an `async` call whose result is neither awaited,
  returned nor `.catch`-ed (or `void`-marked on purpose). A rejection becomes
  an unhandled rejection and the caller continues as if it succeeded.
  `@typescript-eslint/no-floating-promises` confirms it. **CQ-17.**
- **Non-null assertion (`!`) on a value that can truly be absent**: map
  lookups, `array.find`, `querySelector`, optional env values. It silences
  the compiler without adding a runtime check. **CQ-17.**
- **`@ts-ignore` / `@ts-nocheck` without a reason**; prefer `@ts-expect-error`
  with a comment, because it fails when the underlying error disappears.
  **CQ-17.**
- **Discriminated union handled without exhaustiveness**: a `switch` over a
  `kind`/`type` tag with no `never` check in `default`, so adding a variant
  compiles silently and falls through. **CQ-17.**

### MEDIUM

- **Enum pitfalls**: numeric `enum` (reverse mappings, accepts any number in
  older compilers) or `const enum` exported across a package boundary
  (breaks under `isolatedModules`/transpile-only builds). A string-literal
  union or `as const` object is usually the lighter choice. **CQ-17.**
- **Wide object types**: `object`, `{}`, `Function`, `Object` where a
  precise interface exists. `{}` accepts everything except null/undefined.
  **CQ-17.**
- **Re-declaring a shape that already exists** instead of deriving it
  (`Pick`, `Omit`, `ReturnType`, `z.infer`, `typeof value`), so two copies
  drift. **CQ-17.**
- **Optional-property soup**: one interface with ten optional fields that are
  really three states; model it as a discriminated union. **CQ-17.**
- **`import type` missing under `verbatimModuleSyntax`/`isolatedModules`**, or
  a barrel file re-exporting a whole package so the bundler cannot tree-shake.
  **CQ-17.**
- **`Object.keys(obj).forEach(k => obj[k])` index errors patched with a cast**
  instead of a typed key helper or `Object.entries`. **CQ-17.**
- **Loose `tsconfig` flags**: `skipLibCheck` hiding your own `.d.ts` errors,
  `noUncheckedIndexedAccess` off in code that indexes arrays heavily,
  `exactOptionalPropertyTypes` ignored where `undefined` vs missing matters.
  **CQ-17.**
- **Date/number/BigInt at the JSON boundary**: type says `Date`, runtime value
  is an ISO string; `bigint` fields that `JSON.stringify` throws on. **CQ-17.**

---

## Testing lens

- Type-level tests (`expectTypeOf`, `tsd`) for exported generic utilities;
  a generic helper with no type test is a refactor hazard.
- `as any` in a test to reach a private member is acceptable once; five of
  them signal a design that needs a seam.
- Mocks typed as `any` hide interface drift; use `vi.mocked`/`jest.Mocked<T>`
  or a hand-written fake that satisfies the real interface.

---

## False-positive traps

- `as const` and `satisfies` are not assertions in the unsafe sense; they
  keep or narrow information. Do not flag them.
- `!` right after a check the compiler cannot follow (a helper that asserts,
  a `Map.has` then `Map.get` in one tick) is acceptable with a short comment.
- `any` inside a clearly marked adapter for an untyped third-party module is
  the boundary doing its job, provided it does not escape the adapter.
- `@ts-expect-error` in a test that proves a type is *rejected* is the point
  of the test, not a smell.

## Escalate to general domain when…

- The type hole is exploitable (unvalidated body into a query or file path):
  hand the security reading to `security-review-edho-ferdian`.
- A build break is a `tsc` error, not a design question: `build-fix-edho-ferdian`.
- Bundle size or render cost needs measurement: `performance-audit-edho-ferdian`.

---

## Usage

**When it loads.** `tsconfig.json` present or `.ts`/`.tsx` in scope. It is a
base layer: framework lenses load on top.

**Example invocations.**

- ID: "review kode TypeScript ini, fokus ke type safety"
- ID: "cek tsconfig dan cast `as` di folder `src/api`"
- EN: "review this TypeScript module for type holes"
- EN: "audit the strictness settings and any `any` in the public API"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `scope` | optional | `diff`, path, `repo` | `diff` |
| `strictness` | optional | `lenient` (flag HIGH only), `normal`, `strict` (include MEDIUM config items) | `normal` |
| `migration` | optional | `yes` when the repo is mid-migration to `strict`, which lowers config findings to INFO | `no` |

**Worked example.**

```ts
export async function loadOrder(id: string) {
  const res = await fetch(`/api/orders/${id}`);
  const order = (await res.json()) as Order;
  audit(order.id);            // returns a Promise, not awaited
  return order.items!.length; // items is optional in the API
}
```

- **[HIGH, CQ-17]** `await res.json() as Order` asserts a shape that was never
  checked; parse with a schema and derive `Order` from it. Confirm with
  `tsc --noEmit` (it passes, which is exactly the problem).
- **[HIGH, CQ-17]** `audit(order.id)` is a floating promise; a rejection is
  unhandled and `loadOrder` reports success. `no-floating-promises` flags it.
- **[MEDIUM, CQ-17]** `order.items!` silences a genuinely optional field;
  return `order.items?.length ?? 0` or make the schema require it.
