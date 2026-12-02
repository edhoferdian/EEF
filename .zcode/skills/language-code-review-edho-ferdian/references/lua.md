# Language Lens — Lua (5.x / LuaJIT, embedded scripting)

**FOLD-M.** Medium-depth and plausible; not yet verified against a project
of Edho's own.

**Detect.** `.lua` files in scope, a `.luacheckrc`, `.rockspec`, `conf.lua`/
`main.lua` (LÖVE), `init.lua` (Neovim), or Lua embedded in a C/C++ host (look
for `lua_State`, `luaL_newstate`, `sol2`, `lua.h`). **Roblox projects use
Luau, not Lua**: if `default.project.json`, `*.rbxl`/`*.rbxm`, a `wally.toml`,
or `--!strict` headers are present, load `luau-roblox.md` instead and use this
file only for the plain-Lua items it points at.

**Boundary — read before flagging anything.** Generic injection, secrets and
nesting belong to `references/review-checklist.md`. This lens covers **Lua's
semantics**: globals, tables, 1-based indexing, `nil`, metatables, coroutines,
the C API stack, and version differences (5.1/LuaJIT, 5.3, 5.4).

**Code placement.** Findings land as **CQ-23 (Lua idiom and embedding
anti-patterns)** under Domain 1.

---

## Ground-truth commands

```bash
luac -p file.lua                      # syntax check (use the interpreter version you target)
luacheck . --std max                  # undefined/unused/shadowed globals; the main source below
stylua --check .                      # formatter, when the project uses it
busted                                # tests; or: lua tests/run.lua
luajit -bl file.lua > /dev/null       # LuaJIT bytecode listing, confirms LuaJIT syntax limits
```

---

## Lens criteria

### HIGH

- **Accidental globals**: an assignment without `local` creates a global
  shared by the whole VM, visible to every script, and a typo silently makes a
  new one. `luacheck` reports it (W111/W113). **CQ-23.**
- **Wrong nil/length assumptions on tables**: `#t` on a table with holes is
  unspecified; `t[#t+1]` after setting a middle element to `nil`; `ipairs`
  stopping at the first `nil`; `table.insert(t, nil)` no-ops. Use an explicit
  count or `table.pack`/`select('#', ...)`. **CQ-23.**
- **Off-by-one from 1-based indexing** when porting 0-based logic, and
  `string.sub`/`string.find` index conventions (inclusive, negative indices).
  **CQ-23.**
- **`pcall` result ignored or error swallowed**: `pcall(f)` returns `false,
  err`; dropping `err` hides failures. Rethrow with `error(err, 0)` or log
  with a traceback (`xpcall` + `debug.traceback`). **CQ-23.**
- **String building in a loop** with `..` (quadratic); collect in a table and
  `table.concat`. **CQ-23.**
- **Metatable/inheritance bugs**: `__index` chains that mutate the shared
  class table through an instance, `setmetatable` after fields are read,
  forgetting `rawset` inside `__newindex`, `:` vs `.` call mismatch passing
  `nil` as `self`. **CQ-23.**
- **Coroutine misuse**: resuming a dead coroutine without checking
  `coroutine.status`, errors inside a coroutine lost because
  `coroutine.resume` returns them as values, yielding across a C-call
  boundary in 5.1. **CQ-23.**
- **Embedding (C API) stack discipline**: unbalanced `lua_push*`/`lua_pop`,
  `lua_tostring` pointer used after the value is popped, missing
  `luaL_checkstack`, unprotected `lua_call` (use `lua_pcall`), userdata with no
  `__gc` for a native resource, holding a raw pointer to Lua-owned memory.
  Also route the memory-safety reading to `c.md`/`cpp.md`. **CQ-23.**
- **Running untrusted scripts without a sandbox**: `load`/`dofile` with the
  full `_G`, `os.execute`, `io`, `require` exposed to user content; build a
  restricted environment table (5.2+: `load(chunk, name, "t", env)`; 5.1:
  `setfenv`). Cross-reference `security-review-edho-ferdian`. **CQ-23.**

### MEDIUM

- **Version assumptions**: using `//`, `goto`, integer subtype, `<const>`
  (5.3/5.4) in code that must run on 5.1/LuaJIT, or `unpack` vs
  `table.unpack`, `setfenv` vs `_ENV`. State the target in the report.
  **CQ-23.**
- **Numeric pitfalls**: `==` on floats, integer vs float division and keys
  (`t[1]` vs `t[1.0]` normalize in 5.3+), `tonumber` returning `nil` for bad
  input unchecked. **CQ-23.**
- **`require` hygiene**: a module that returns nothing or sets a global
  instead of returning a table; circular `require`; side effects at load.
  **CQ-23.**
- **Table allocation in hot loops** (per-frame `{}` or closure creation) in a
  game script; reuse tables. **CQ-23.**
- **Deep `if`/`elseif` chains** on a string tag instead of a dispatch table.
  **CQ-23.**
- **Reading `os.time()`/`os.clock()` for ordering** (resolution and
  wall-clock jumps); use a monotonic source the host provides. **CQ-23.**

---

## Testing lens

- `busted` with spies/stubs; for embedded Lua, run scripts against a host
  stub so tests do not need the full application.
- Run `luacheck` in CI with a committed `.luacheckrc` that lists the host's
  allowed globals, instead of disabling `W113` everywhere.

---

## False-positive traps

- Globals deliberately defined by the host (`love`, `vim`, a game's API
  table) belong in `.luacheckrc` `globals`, not in a finding.
- `#t` on a sequence the code builds with `t[#t+1]` and never punches holes
  into is fine.
- A module-level `local M = {}` returning `M` is the standard module pattern.
- Setting a global in a one-off script (`init.lua` configuration) is usually
  the host's contract.

## Escalate to general domain when…

- User-supplied Lua is executed: `security-review-edho-ferdian`.
- The C/C++ side of the binding owns the memory bug: `c.md` or `cpp.md`.
- It is Roblox: `luau-roblox.md`.

---

## Usage

**When it loads.** `.lua` files, a `.luacheckrc`/rockspec, or a Lua host
embedding marker, and no Roblox markers.

**Example invocations.**

- ID: "review skrip Lua game LÖVE ini"
- ID: "cek binding Lua di engine C++ saya, stack-nya seimbang gak?"
- EN: "review this Neovim plugin written in Lua"
- EN: "audit the embedded Lua scripting layer for sandboxing"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `lua_version` | recommended | `5.1`, `5.3`, `5.4`, `luajit` | detected from rockspec or host, else asked once |
| `host` | optional | `love`, `neovim`, `embedded-c`, `standalone` | inferred |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```lua
function collect(items)
  result = {}
  for i = 0, #items do
    result[#result + 1] = items[i].name
  end
  return table.concat(result, ", ")
end
```

- **[HIGH, CQ-23]** `result` is an accidental global; it is shared across
  calls and re-entrancy corrupts it. `local result = {}`. `luacheck` W111.
- **[HIGH, CQ-23]** Loop starts at `0` and `items[0]` is `nil`, so
  `.name` errors; Lua sequences are 1-based: `for i = 1, #items`.
- **[MEDIUM, CQ-23]** `function collect` is a global too; make it `local` or
  put it on the module table.
