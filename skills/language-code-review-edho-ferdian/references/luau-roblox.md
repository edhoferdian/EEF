# Language Lens — Luau / Roblox

**FOLD-M, but user-active.** Edho builds a Roblox project in Luau, so this is
the most likely lens to meet real code. Its criteria are still unverified
against that project: confirm each against the project's own conventions
before asserting it, and say which ones you could not run.

**Detect.** `default.project.json` (Rojo), `*.rbxl`/`*.rbxlx`/`*.rbxm`,
`wally.toml`, `selene.toml`, `stylua.toml`, a `--!strict`/`--!nonstrict`
header, `.luau` files, or `game:GetService(...)` / `Instance.new(...)` in
`.lua` files. When Roblox Studio is connected over MCP (Studio tools such as
`script_read`, `search_game_tree`, `get_console_output`), read scripts and the
console from there instead of guessing at the DataModel; a Studio MCP's own
skill list can supply current API guidance.

**Boundary — read before flagging anything.** Generic injection, secrets and
nesting belong to `references/review-checklist.md`; plain Lua semantics are in
`lua.md` (load it for the shared items: globals, tables, `pcall`). Roblox
security (exploiters controlling the client) is reported here as correctness
under CQ-24 **and** cross-referenced to `security-review-edho-ferdian`,
which has no Roblox section yet: name that gap rather than inventing
criteria there. Roblox APIs change often: check the current Creator Docs (or
the Studio docs tool) for any API you are not sure still exists, per
skill-authoring §9, before calling it deprecated or missing.

**Code placement.** Findings land as **CQ-24 (Luau / Roblox anti-patterns)**
under Domain 1; frame-time and replication cost under Domain 3 with the same
tag in the title.

---

## Ground-truth commands

```bash
luau-analyze --mode=strict src/            # Luau's own type checker (also: `luau-lsp analyze`)
selene src/                                # lint; needs selene.toml with std = "roblox"
stylua --check src/                        # formatter
rojo build -o build/game.rbxlx             # confirms the project file resolves
wally install                              # reproduces Packages/ from wally.toml
```

In Studio (via MCP or the editor): run a **Play Solo** session and a **Server
and Clients** test with 2 players; read the Output window; use the
MicroProfiler (`Ctrl+F6`) and the Script Performance window for cost claims.
Network claims (latency, rubber-banding) need the Studio network simulator,
not code reading. Without Studio, cap runtime and replication findings at
[Medium confidence].

---

## Lens criteria

### CRITICAL (client/server trust)

- **Server trusts a RemoteEvent/RemoteFunction argument**: the handler uses
  a value sent by the client (damage, price, item id, position, target) without
  validating **type, range, ownership and state** on the server. Exploiters
  can fire any remote with any arguments, at any time, at any rate. The first
  parameter of `OnServerEvent` is the real `Player`; never accept a player
  identity as an argument. **CQ-24.**
- **Server authority missing for a gameplay-critical fact**: the client decides
  hit results, currency changes, inventory grants or cooldown completion and
  the server applies them. The server must compute or at least re-verify.
  **CQ-24.**
- **Purchase and reward granted before it is saved or verified**:
  `MarketplaceService.ProcessReceipt` returning `PurchaseGranted` before the
  grant is durably persisted, or not idempotent on `PurchaseId`, so a retry
  double-grants. **CQ-24.**
- **`RemoteFunction` invoked from server to client** (`InvokeClient`): a client
  can yield forever or throw, hanging the server thread. Use a `RemoteEvent`
  plus a timeout. **CQ-24.**

### HIGH

- **No rate limit or debounce on a remote** that spawns, damages, saves or
  fires `DataStore`/`HttpService` calls. **CQ-24.**
- **DataStore safety**:
  - raw `SetAsync` for read-modify-write instead of `UpdateAsync` (lost
    updates when two servers write);
  - calls not wrapped in `pcall`, no retry with backoff, request budget
    ignored (`DataStoreService:GetRequestBudgetForRequestType`);
  - saving on `PlayerRemoving` only: add `game:BindToClose` so a server
    shutdown still saves everyone, and wait for the saves to finish;
  - **no session lock / duplicate-session handling** across servers when the
    data is valuable (use a lock field via `UpdateAsync`, or a proven session
    library the project already uses);
  - writing a failed load's empty default over real data (a load error must
    block the save, not fall back to a blank profile);
  - key and value limits (4 MB value) and non-serializable values
    (Instances, functions, mixed-key tables, `NaN`). **CQ-24.**
- **Deprecated scheduler**: global `wait()`, `spawn()`, `delay()` instead of
  the `task` library (`task.wait`, `task.spawn`, `task.defer`, `task.delay`,
  `task.cancel`). The globals throttle and have worse error behaviour.
  **CQ-24.**
- **Connection and instance leaks**: `:Connect` on `Heartbeat`/`Touched`/
  `PlayerAdded`/`ChildAdded` never `:Disconnect()`ed, no `Maid`/`Janitor`/
  `Trove`-style cleanup, instances removed with `Parent = nil` instead of
  `:Destroy()`, per-player tables not cleared on `PlayerRemoving`. **CQ-24.**
- **Yielding in the wrong place**: `WaitForChild` without a timeout on an
  object that may never exist (infinite yield warning), `Humanoid` or
  character assumed present at script start (use `CharacterAdded` and
  `player.Character or player.CharacterAdded:Wait()`), `:Wait()` inside an
  event handler that blocks other work. **CQ-24.**
- **Heavy work in a per-frame event** (`RunService.Heartbeat`/`RenderStepped`/
  `Stepped`): allocations, `GetDescendants`, `FindFirstChild` chains,
  `Raycast` per part per frame, property writes to hundreds of instances.
  `RenderStepped` is client-only and runs before render: keep it to camera
  and input. **CQ-24.**
- **Replication cost**: firing a remote every frame, sending whole tables,
  `Instance` properties changed on the server at high frequency for visual
  effects that belong on the client, no `StreamingEnabled` consideration for
  large worlds. **CQ-24.**
- **Parallel Luau misuse**: touching instances outside what is allowed in a
  parallel phase (`task.desynchronize()` and `Actor:ConnectParallel` code can
  read but not write most properties; synchronize with `task.synchronize()`
  before writes), sharing mutable tables between Actors (use `SharedTable`/
  messages), or desynchronizing work that is too small to pay for itself.
  **CQ-24.**

### MEDIUM

- **Type-checking mode**: a module with no `--!strict`/`--!nonstrict`
  directive in a codebase that otherwise uses types, `--!nocheck` without a
  reason, `any` leaking through exported function signatures, no
  `export type` for module-public data, missing return type annotations on
  module APIs. New code should be `--!strict`. **CQ-24.**
- **Nil-unsafe access**: `workspace.Map.Door` chains instead of
  `FindFirstChild`/`WaitForChild` where the instance may be streamed out or
  not yet replicated; unchecked `FindFirstChildOfClass` results. **CQ-24.**
- **Fragile instance lookup by name or hierarchy** instead of
  `CollectionService` tags, attributes or a referenced `ObjectValue`.
  **CQ-24.**
- **Service access**: `game.Workspace`/`game.Players` rather than
  `game:GetService("...")`; `GetService` called repeatedly inside hot
  functions instead of cached at the top of the module. **CQ-24.**
- **Module patterns**: `ModuleScript` that mutates shared state at require
  time with side effects, circular `require`, a "God" `Main` script,
  `script.Parent` chains instead of the Rojo-mapped project layout, client
  code placed in `ServerScriptService` or secrets/config in
  `ReplicatedStorage` (which replicates to every client). **CQ-24.**
- **`Instance.new(class)` then property writes then `Parent`** is the right
  order; setting `Parent` first replicates each later change. Also flag
  `Instance.new("Part", parent)` (the two-argument form is discouraged).
  **CQ-24.**
- **Time and randomness**: `tick()` (deprecated) or `os.time()` for gameplay
  timing instead of `os.clock()`/`workspace:GetServerTimeNow()`; a shared
  `Random.new()` recreated per call; `math.randomseed` ceremony. **CQ-24.**
- **Table hygiene**: building lists with `table.insert(t, 1, x)` in a loop,
  `table.clone`/`table.freeze` unused for constants, `#` on a dictionary.
  **CQ-24.**
- **`HttpService` calls without `pcall`**, JSON decode of untrusted text
  unchecked, hard-coded webhook URLs or API keys in a script (anyone with
  place access can read them; keep secrets in server-only storage or the
  Secrets feature). **CQ-24.**
- **UI**: `PlayerGui` UI built per-frame in code, `ScreenGui` with
  `ResetOnSpawn` left true by accident, `MouseButton1Click` vs `Activated`
  for cross-device input. **CQ-24.**

---

## Project layout and tooling (Rojo, Wally, Selene, StyLua)

- **Rojo**: `default.project.json` maps `src/server` → `ServerScriptService`,
  `src/client` → `StarterPlayerScripts`, `src/shared` → `ReplicatedStorage`.
  Flag secrets or server-only logic under `shared`, and `*.server.lua`/
  `*.client.lua` naming that disagrees with where the file is mapped.
- **Wally**: commit `wally.toml` and `wally.lock`; `Packages/` and
  `ServerPackages/` are generated and normally gitignored; pin versions, do
  not edit packages by hand.
- **Selene**: `selene.toml` with `std = "roblox"`; unused variable and
  shadowing warnings are real defects here, not noise.
- **StyLua**: committed `stylua.toml`; formatting diffs are not review
  content once CI enforces it.
- Build outputs (`*.rbxl`, `build/`) are not source; do not review them as
  code.

---

## Testing lens

- Unit-test pure modules with a Roblox-compatible runner the project already
  uses (Jest-Lua or TestEZ) executed through `run-in-roblox`, Lune, or Studio;
  keep gameplay logic in modules with no direct `game:GetService` calls so it
  is testable.
- A test that fires a remote must assert the server **rejects** a malformed
  payload, not only that the happy path works.
- Playtest with 2+ clients; many bugs only appear on the second player or
  after a player leaves and rejoins.

---

## False-positive traps

- `wait()` in an old, untouched module is pre-existing debt: MEDIUM at most,
  not HIGH on code the change did not introduce.
- `RenderStepped` for camera or input code is the correct place; do not flag
  it as heavy per-frame work.
- `Instance.new` with a parent in a plugin or one-off command-bar script is
  fine.
- A `RemoteEvent` the client fires only to *request* something the server then
  fully validates and decides is the correct pattern, not a trust bug.
- `--!nocheck` on a vendored or generated file is expected.
- Client-side prediction (the client moves first, the server reconciles) is
  fine when the server remains authoritative.

## Escalate to general domain when…

- The exploit is a remote that can grant currency, items or admin: raise it as
  CRITICAL here and route the threat model to `security-review-edho-ferdian`.
- A frame-time or memory claim needs a profile: `performance-audit-edho-ferdian`.
- A Luau type error blocks the build: `build-fix-edho-ferdian`.

---

## Usage

**When it loads.** Roblox/Rojo/Wally/Selene markers, `--!strict` headers, or
Roblox service calls in scope. Loads `lua.md` for the shared semantics.

**Example invocations.**

- ID: "review script Roblox ini, aman dari exploiter gak?"
- ID: "cek DataStore saya, takut datanya hilang saat server shutdown"
- ID: "audit RemoteEvent di `src/server` dan cek strict mode"
- EN: "review this Roblox inventory module for remote validation"
- EN: "audit my Luau project layout for Rojo and Wally conventions"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `focus` | optional | `trust` (remotes and authority), `data` (DataStore, purchases), `perf` (frame and replication), `types`, `layout`, `all` | `all` |
| `studio` | optional | `connected`, `none` (`none` caps runtime findings at Medium) | `connected` if a Studio MCP is present |
| `strictness` | optional | `lenient`, `normal`, `strict` (flags missing `--!strict` as MEDIUM) | `normal` |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```lua
-- ServerScriptService/Shop.server.lua
local DataStoreService = game:GetService("DataStoreService")
local store = DataStoreService:GetDataStore("Coins")
local buy = game.ReplicatedStorage.BuyItem

buy.OnServerEvent:Connect(function(player, itemId, price)
	local coins = store:GetAsync(player.UserId)
	if coins >= price then
		store:SetAsync(player.UserId, coins - price)
		giveItem(player, itemId)
	end
end)

game.Players.PlayerRemoving:Connect(function(player)
	store:SetAsync(player.UserId, getCoins(player))
end)
```

- **[CRITICAL, CQ-24]** `price` comes from the client: an exploiter sends
  `price = -1000000` and gains coins, or `0` to buy for free. The server must
  look up the price from its own item table and validate `itemId` type and
  existence.
- **[HIGH, CQ-24]** `GetAsync`/`SetAsync` are unwrapped and read-modify-write
  across two calls; two servers can overwrite each other. Use `UpdateAsync`
  inside `pcall` with retry. A failed `GetAsync` also leaves `coins` as `nil`
  and the comparison errors.
- **[HIGH, CQ-24]** Saving only in `PlayerRemoving` loses data on server
  shutdown; add `game:BindToClose`. No debounce or rate limit on `BuyItem`.
- **[MEDIUM, CQ-24]** `game.ReplicatedStorage` should be
  `game:GetService("ReplicatedStorage")`; no `--!strict` header. Confirm the
  trust finding with a 2-client Studio test sending a tampered payload.
