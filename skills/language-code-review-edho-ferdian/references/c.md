# Language Lens — C

**FOLD-M.** Medium-depth and plausible; not yet verified against a project
of Edho's own.

**Detect.** Any `.c` file (or a `.h` header with no C++ siblings) in scope, or
a `Makefile`/`meson.build`/`CMakeLists.txt` with `LANGUAGES C` / `project(...
C)`. A `.h` in a mixed project belongs to whichever language includes it; when
both exist, load `cpp.md` too. Embedded targets (`avr`, `arm-none-eabi`,
`ESP-IDF`, `Arduino`) add the **Embedded** items below.

**Boundary — read before flagging anything.** Generic injection, secrets,
function length and magic numbers belong to `references/review-checklist.md`.
C security items (format strings, `system()` with input) live in
`security-review-edho-ferdian`; raw memory-safety violations are flagged here
as CRITICAL, the same precedent `cpp.md` and `rust.md` set. This lens covers
**C's manual memory, undefined behaviour, integer rules and API contracts**.

**Code placement.** Findings land as **CQ-20 (C memory-safety / UB /
contract anti-patterns)** under Domain 1.

---

## Ground-truth commands

```bash
make -j CFLAGS="-std=c11 -Wall -Wextra -Wpedantic -Wconversion -Wshadow -Werror"
clang-tidy src/*.c -- -std=c11                    # bugprone-*, clang-analyzer-*
cppcheck --enable=all --inconclusive src/
make CFLAGS="-fsanitize=address,undefined -g -O1" && ./run_tests   # ASan + UBSan
make CFLAGS="-fsanitize=thread -g -O1" && ./run_tests              # TSan for threaded code
valgrind --leak-check=full --error-exitcode=1 ./run_tests          # where ASan is unavailable
```

Memory-safety claims (use-after-free, overflow, leak) cap at [Medium
confidence] until a sanitizer or Valgrind run confirms them.

---

## Lens criteria

### CRITICAL

- **Buffer overflow**: `strcpy`, `strcat`, `sprintf`, `gets`, or `memcpy`/
  `read` with a length not bounded by the destination's real size. Use
  `snprintf`, `strlcpy`-style helpers, or an explicit length check.
  **CQ-20.**
- **Use-after-free / double free / free of a non-heap pointer**; a pointer
  not set to `NULL` after `free` in a structure that outlives the call.
  **CQ-20.**
- **Unchecked allocation**: `malloc`/`calloc`/`realloc` result dereferenced
  without a NULL check, or `p = realloc(p, n)` which leaks the original on
  failure. **CQ-20.**
- **Integer overflow reaching a size**: `malloc(count * size)` with unchecked
  multiplication, signed overflow (undefined), `int` used for a length or
  index where `size_t` is meant, signed/unsigned comparison hiding a
  negative. Use `calloc` or an overflow-checked multiply. **CQ-20.**
- **Uninitialized read**, including a struct partly filled and then written to
  a file or socket (leaks padding bytes). **CQ-20.**
- **Returning a pointer to a local (stack) object**, or storing one past the
  frame's lifetime. **CQ-20.**

### HIGH

- **Resource leak on an error path**: early `return` between acquire and
  release (file, socket, lock, malloc). The `goto cleanup;` single-exit
  pattern is the idiomatic C fix. **CQ-20.**
- **Unchecked return values** of `fread`, `fwrite`, `fclose`, `snprintf`
  (truncation), `pthread_*`, `close`. **CQ-20.**
- **Undefined behaviour**: shift by ≥ width, `NULL` arithmetic, strict
  aliasing violation by casting between unrelated pointer types, `memcpy` with
  overlapping ranges (use `memmove`), modifying a string literal. **CQ-20.**
- **API without a stated ownership/size contract**: a function taking
  `char *buf` with no length parameter, or returning a pointer without saying
  who frees it. **CQ-20.**
- **Macro hazards**: function-like macro evaluating an argument twice
  (`MAX(a++, b)`), missing parentheses around parameters or the whole body,
  multi-statement macro not wrapped in `do { } while (0)`. Prefer `static
  inline`. **CQ-20.**
- **Data race**: shared state across `pthread`/C11 threads without a mutex or
  `_Atomic`; `volatile` used as a synchronization primitive (it is not).
  **CQ-20.**

### MEDIUM

- **Missing `const`** on pointers a function only reads; missing `static` on
  file-local functions and globals. **CQ-20.**
- **`bool` hand-rolled** instead of `<stdbool.h>`; plain `int` flags in a
  struct that could use a bit-field or enum. **CQ-20.**
- **Header hygiene**: no include guards or `#pragma once`, a definition (not a
  declaration) in a header, missing `extern "C"` guard in a header consumed by
  C++. **CQ-20.**
- **`errno` read without resetting or checking the return first**. **CQ-20.**
- **Magic sizes** like `char name[64]` repeated without a named constant, so
  the bound in `snprintf` and the array drift apart. **CQ-20.**
- **Warnings disabled or no `-Wall -Wextra` in the build**. **CQ-20.**

### Embedded (only when an embedded target is detected)

- **Blocking or allocating inside an ISR**; no `volatile` on a variable shared
  with an ISR, or a non-atomic multi-byte read of it.
- **`malloc` after init** in a firmware that must not fragment its heap.
- **Stack depth unbounded** (recursion, large local buffers) on a small task
  stack; check the linker map or the RTOS high-water mark.
- **Unaligned access** by casting a byte buffer to a wider struct pointer.

---

## Testing lens

- Unity/CMocka/Check or a plain assert harness, run under ASan+UBSan in CI.
- Tests for the failure branch of every allocation or `fopen` (inject failure
  with a wrapper or `--wrap` linker option).
- Fuzz parsers (`libFuzzer`, AFL++) rather than hand-writing malformed inputs.

---

## False-positive traps

- `goto cleanup` is the accepted C error-handling idiom; do not flag it as
  `goto` abuse.
- A cast between `uint8_t *` and `char *` is allowed by aliasing rules; casts
  between unrelated struct types are not.
- `strncpy` into a buffer you then terminate by hand is awkward, not wrong;
  report it as MEDIUM, not as an overflow, unless the terminator is missing.
- A `static` buffer in a single-threaded tool is not a reentrancy bug.

## Escalate to general domain when…

- A format string or `system()` argument is attacker-controlled:
  `security-review-edho-ferdian`.
- The file is C++ in disguise: `cpp.md`.
- Build or linker errors rather than design: `build-fix-edho-ferdian`.

---

## Usage

**When it loads.** `.c` files, a C `CMakeLists.txt`/`Makefile`, or an embedded
toolchain marker.

**Example invocations.**

- ID: "review kode C ini, cek memory safety"
- ID: "audit parser `.c` ini, ada overflow atau kebocoran?"
- EN: "review this C module for UB and error-path leaks"
- EN: "audit the firmware ISR code for volatile and stack issues"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `target` | optional | `hosted`, `embedded` | auto-detected |
| `standard` | optional | `c99`, `c11`, `c17`, `c23` | read from build flags |
| `sanitizers` | optional | `run`, `skip` (`skip` caps memory findings at Medium) | `run` when buildable |

**Worked example.**

```c
char *read_name(FILE *f) {
    char buf[32];
    fscanf(f, "%s", buf);
    char *out = malloc(strlen(buf));
    strcpy(out, buf);
    return out;
}
```

- **[CRITICAL, CQ-20]** `%s` into `buf[32]` has no width: input longer than 31
  bytes overflows the stack. Use `"%31s"` or `fgets`.
- **[CRITICAL, CQ-20]** `malloc(strlen(buf))` omits the terminator, so
  `strcpy` writes one byte past the allocation; use `strlen(buf) + 1`.
- **[HIGH, CQ-20]** `malloc` and `fscanf` results are unchecked. Confirm with
  an ASan run on a 40-character input.
