# Language Lens — Zig

**FOLD-M.** Medium-depth and plausible; no evidence of a Zig project of
Edho's own yet. **Zig is pre-1.0 and its standard library and build API change
between releases**: read `build.zig.zon`/the `minimum_zig_version` field and
the toolchain version before judging any std call, and check the release's
docs for anything you are unsure still exists (skill-authoring §9).

**Detect.** `build.zig`, `build.zig.zon`, or any `.zig` file in scope.

**Boundary — read before flagging anything.** Generic injection, secrets,
nesting and magic numbers belong to `references/review-checklist.md`. Zig has
no hidden allocation and no garbage collector; this lens covers **explicit
allocator discipline, error unions, `defer`/`errdefer` cleanup, safety
modes, comptime, and `unsafe`-adjacent pointer work**. Memory-safety bugs
that survive the safety checks are CRITICAL here, the same precedent as
`c.md`, `cpp.md` and `rust.md`.

**Code placement.** Findings land as **CQ-28 (Zig allocator / error / safety
anti-patterns)** under Domain 1.

---

## Ground-truth commands

```bash
zig version
zig fmt --check src/
zig build                                   # compiles and resolves build.zig.zon
zig build test --summary all
zig build test -Doptimize=ReleaseSafe       # re-run with safety checks in an optimized build
zig test src/main.zig --test-filter "name"
```

`std.testing.allocator` reports leaks and double frees at the end of a test;
`std.heap.GeneralPurposeAllocator` (or `DebugAllocator` in newer releases) does
the same in debug runs. A leak or UAF claim is [Medium confidence] until one of
those confirms it.

---

## Lens criteria

### CRITICAL

- **Use-after-free / dangling slice**: a slice or pointer into an
  `ArrayList`/`HashMap` buffer held across an append that can reallocate; a
  returned pointer to a stack local; using memory after `allocator.free`.
  **CQ-28.**
- **Undefined behaviour in release modes**: safety checks (bounds, overflow,
  unreachable) exist in Debug and ReleaseSafe but are **removed** in
  ReleaseFast/ReleaseSmall, so code that "works" in tests can corrupt memory in
  a fast build. Flag logic that relies on a panic as error handling.
  **CQ-28.**
- **`@ptrCast`/`@alignCast`/`@intFromPtr` or `[*]T` pointer arithmetic without
  a stated layout or length invariant**. **CQ-28.**

### HIGH

- **Missing `defer`/`errdefer`**: an allocation or opened resource with no
  paired `defer allocator.free(...)`, or an early `try` return that leaks
  because cleanup was not `errdefer`. **CQ-28.**
- **Ownership not documented in the API**: a function returning an allocated
  slice with no note on who frees it and with which allocator; freeing with a
  different allocator than the one that allocated. **CQ-28.**
- **Hidden global allocator**: a library function that picks
  `std.heap.page_allocator` or a global allocator itself instead of taking an
  `std.mem.Allocator` parameter. **CQ-28.**
- **Swallowed errors**: `catch unreachable` on fallible I/O or allocation,
  `catch {}`, `_ = try x()` patterns that discard the result of a
  must-handle call; `@panic` for recoverable conditions. **CQ-28.**
- **`anyerror` in a public signature** where a specific error set is
  knowable; inferred (`!T`) error sets on exported functions that make the
  public surface change silently. **CQ-28.**
- **Integer rules**: `@intCast` to a smaller type without a range check,
  mixing signed and unsigned, using `+` where wrapping (`+%`) or saturating
  (`+|`) is the intended semantics. **CQ-28.**
- **Data race**: shared mutable state across `std.Thread`s without a
  `Mutex`/atomic. **CQ-28.**

### MEDIUM

- **`comptime` overuse**: heavy compile-time computation or generic code that
  is only instantiated once, error messages that become unreadable;
  `anytype` where a concrete type or a named interface (a struct of function
  pointers) is clearer. **CQ-28.**
- **Arena misuse**: an `ArenaAllocator` for long-lived, individually freed
  objects; no `deinit` on the arena; resetting an arena while pointers into it
  are still held. **CQ-28.**
- **String handling**: assuming `[]const u8` is UTF-8 without validating,
  using `std.mem.eql` on user text for case-insensitive comparisons,
  sentinel-terminated (`[:0]`) vs plain slice mismatch at a C boundary.
  **CQ-28.**
- **C interop**: `extern` structs without `extern`/`packed` layout stated,
  `callconv(.C)` omitted on a callback, `[*c]T` leaking beyond the boundary
  (wrap it in a slice at the edge). **CQ-28.**
- **Build file**: absolute paths, undocumented options, dependencies without
  a hash in `build.zig.zon`, no `test` step. **CQ-28.**
- **Naming and formatting**: deviations from `zig fmt` and the standard
  naming style (types `PascalCase`, functions `camelCase`, variables
  `snake_case`). **CQ-28.**

---

## Testing lens

- Inline `test "..." {}` blocks run with `zig build test`; use
  `std.testing.allocator` so every test is a leak check.
- Run the suite in both Debug and ReleaseSafe; consider ReleaseFast for
  performance-sensitive code and compare results.
- Fuzz with `std.testing.fuzz` where the toolchain supports it, or an external
  fuzzer against a C-ABI export.

---

## False-positive traps

- `catch unreachable` immediately after a check that makes failure impossible
  (a pre-sized buffer, a capacity just reserved) is the intended idiom.
- `std.heap.page_allocator` in a one-shot CLI `main` is fine; the finding is
  for library code.
- Arena allocators with a single `defer arena.deinit()` at a request or frame
  boundary are the correct use.
- `@panic` in a test helper or at an unreachable state is acceptable.

## Escalate to general domain when…

- Untrusted input reaches `std.process.Child`, a parser, or a C call:
  `security-review-edho-ferdian`.
- Build errors against a changed std API: `build-fix-edho-ferdian`.
- The C side of the boundary: `c.md`.

---

## Usage

**When it loads.** `build.zig`/`build.zig.zon` or `.zig` files in scope.

**Example invocations.**

- ID: "review kode Zig ini, alokasinya sudah di-free semua?"
- ID: "cek penggunaan allocator dan error di modul ini"
- EN: "review this Zig module for leaks and error handling"
- EN: "audit the C interop layer"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `zig_version` | recommended | e.g. `0.14`, `0.15`, `master` | read from the toolchain or `.zon`; stated in the report |
| `optimize_mode` | optional | `debug`, `release-safe`, `release-fast`, `release-small` | assumes the project's shipped mode |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```zig
pub fn load(path: []const u8) ![]u8 {
    const alloc = std.heap.page_allocator;
    const file = try std.fs.cwd().openFile(path, .{});
    const buf = try alloc.alloc(u8, 4096);
    const n = try file.readAll(buf);
    return buf[0..n];
}
```

- **[HIGH, CQ-28]** `file` is never closed: add `defer file.close()`.
- **[HIGH, CQ-28]** The function picks `page_allocator` itself and returns a
  sub-slice `buf[0..n]`; the caller cannot free it correctly because the
  slice length no longer matches the allocation. Take an `Allocator`
  parameter and return an owned slice (`alloc.realloc` or `dupe`), and
  document ownership.
- **[HIGH, CQ-28]** If `readAll` fails, `buf` leaks: `errdefer alloc.free(buf)`.
  Confirm with a test under `std.testing.allocator`.
