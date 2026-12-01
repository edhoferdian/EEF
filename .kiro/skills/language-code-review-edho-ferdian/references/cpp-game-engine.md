# Language Lens — C++ for Game Engines (and Unreal, Qt)

**FOLD-M, user-active.** Edho is building a C++ game engine, so this is the
second lens most likely to meet real code. Criteria are unverified against
that engine: confirm against the engine's own conventions and the project's
profiler before asserting a performance claim.

**Requires: `cpp.md` (load first).** That file owns RAII, ownership, Rule of
Five, locking and memory-safety items (CQ-14). This file adds only what is
specific to **real-time engine work**; it does not restate them.

**Detect.** C++ in scope **and** any of: a `CMakeLists.txt`/`premake5.lua`/
`xmake.lua` that builds an app with a main loop; directories or files named
`engine/`, `renderer/`, `ecs/`, `scene/`, `jobs/`; includes of `vulkan/`,
`d3d12.h`/`d3d11.h`, `GL/`, `Metal`, `SDL`, `GLFW`, `entt`, `flecs`, `imgui`.
**Unreal** items load for a `.uproject`, `*.Build.cs` or `UCLASS`/`UPROPERTY`
macros; **Qt** items load for `#include <Q...>`, `Q_OBJECT`, a `.pro` or
`find_package(Qt6 ...)`.

**Boundary — read before flagging anything.** Generic injection, secrets,
nesting and magic numbers belong to `references/review-checklist.md`. A
performance claim is a hypothesis until a profile says so: "don't optimize
without measurement" applies here, and a finding on a **cold path** (load
time, editor-only code, tools) is never HIGH on speed alone.

**Code placement.** Findings land as **CQ-14** (shared with `cpp.md`) with
the sub-tag `[engine]`; per-frame cost and stalls are reported under PERF.

---

## Ground-truth commands

```bash
cmake --build build --config RelWithDebInfo -j     # profile on RelWithDebInfo, never Debug
cmake -B build-asan -DCMAKE_CXX_FLAGS="-fsanitize=address,undefined -g" && cmake --build build-asan
cmake -B build-tsan -DCMAKE_CXX_FLAGS="-fsanitize=thread -g" && cmake --build build-tsan
clang-tidy -p build src/engine/**/*.cpp --checks='performance-*,bugprone-*,cppcoreguidelines-*'
cmake --build build --target clean-first -- -d stats     # or: ninja -d stats
ninja -C build -t compdb > /dev/null                # compile database for tooling
# build-time: clang -ftime-trace, then open in chrome://tracing or Perfetto
# runtime: Tracy / Superluminal / Optick / RenderDoc / PIX / Nsight; Unreal: Unreal Insights, `stat unit`
```

Say which profiler or capture backs a frame-time claim. Without one, cap it
at [Medium confidence].

---

## Lens criteria

### CRITICAL

- **GPU resource destroyed while in flight**: freeing a buffer, image,
  descriptor set, pipeline, command allocator or swapchain image that a
  submitted command list still references. Release through a **deferred
  deletion queue tied to a frame/fence value** (N frames in flight). Check
  fence waits before reuse of per-frame resources. Validation layers
  (Vulkan `VK_LAYER_KHRONOS_validation`, D3D12 debug layer + GPU-based
  validation) confirm it. **CQ-14 [engine].**
- **Data race between game, render and job threads**: the render thread
  reading transform or component data the game thread is mutating, with no
  double-buffering, command queue, or frame handoff. Confirm with TSan.
  **CQ-14 [engine].**
- **Dangling entity or handle**: caching a raw pointer into a component pool
  (pools reallocate when they grow) or reusing an entity id without a
  generation counter, so a stale handle silently addresses a new entity.
  **CQ-14 [engine].**
- **Missing or wrong synchronization/barrier**: image layout transitions,
  UAV barriers or resource state tracking omitted or guessed (D3D12 resource
  states, Vulkan pipeline barriers and access masks). Validation layers report
  it. **CQ-14 [engine].**

### HIGH — frame-time budget and allocation

- **Heap allocation on the hot path**: `new`/`malloc`, `std::vector` growth,
  `std::string` construction, `std::function` with captures, `std::shared_ptr`
  creation, or `std::make_unique` inside the per-frame update, per-entity
  loops, or the job tick. Use frame/linear arenas, pools, small-buffer
  types, or preallocated capacity. **CQ-14 [engine].**
- **Allocator design**: an arena with no reset point or lifetime, a pool with
  no ownership rule for who returns objects, `std::pmr` used inconsistently
  (container and allocator lifetimes disagreeing), a linear allocator handing
  out memory that outlives the frame, no alignment handling for SIMD or GPU
  upload (16/64-byte, `alignas`), no debug fill/poison or guard bytes in debug
  builds, no per-allocator tracking so leaks are only visible globally.
  **CQ-14 [engine].**
- **Frame-time budget not stated**: a new per-frame system with no budget
  (e.g. 16.6 ms at 60 Hz, split across game/render/GPU), no timing scope
  (`ZoneScoped`, `PROFILE_SCOPE`), and no spike guard. Ask for the budget and
  the measurement, not for micro-optimizations. **CQ-14 [engine].**
- **Blocking on the main/game thread**: file or network I/O, `Sleep`,
  synchronous asset load, shader compile, `vkQueueWaitIdle`/
  `WaitForSingleObject` in the frame, mutex held across a long operation.
  Move to async with a placeholder. **CQ-14 [engine].**
- **Unbounded per-frame work**: a loop proportional to total world size
  instead of the active/visible set, O(n²) collision or AI checks without a
  broadphase/spatial structure, logging every frame. **CQ-14 [engine].**
- **Job system misuse**: submitting tiny jobs whose scheduling cost exceeds
  the work, a job that blocks waiting for another job on the same worker pool
  (deadlock when all workers wait), shared mutable data between jobs without a
  declared read/write dependency, false sharing from per-thread counters in one
  cache line (`alignas(64)`), unbounded recursion in job spawning, work
  stealing queue with no shutdown path. **CQ-14 [engine].**
- **Threading model unclear**: no documented list of which thread owns the
  window, input, the graphics device and each subsystem; main-thread-only
  APIs (windowing, many platform calls) touched from workers. **CQ-14
  [engine].**

### HIGH — ECS and data-oriented design

- **Data layout fighting access pattern**: array-of-structs holding hot and
  cold fields together so the per-frame loop drags cold data through cache;
  pointer-chasing (`std::vector<std::unique_ptr<Component>>`, virtual
  `Update()` per entity) in a loop over thousands of entities. Prefer
  struct-of-arrays or archetype/sparse-set storage and iterate contiguous
  data. **CQ-14 [engine].**
- **Structural change during iteration**: adding/removing components or
  destroying entities while iterating a view/query, invalidating iterators or
  skipping entities; use deferred command buffers applied after the loop.
  **CQ-14 [engine].**
- **System order and dependencies implicit**: systems that rely on running in
  a particular order with no declared dependency or phase, producing
  one-frame-late or nondeterministic results; the scheduler cannot parallelize
  what it cannot see. **CQ-14 [engine].**
- **Big components and optional-by-null fields**: a component with many
  `optional`/pointer members instead of tag components or separate
  components; singleton/global state reached from systems instead of passed
  as a resource. **CQ-14 [engine].**
- **Non-determinism in simulation**: iteration over `std::unordered_map`,
  uninitialized padding in hashed/serialized structs, floating-point
  differences across threads, `rand()` unseeded per system, when replay,
  rollback or lockstep netcode depends on determinism. **CQ-14 [engine].**

### HIGH — rendering and graphics API lifetime

- **Per-frame resource creation**: creating pipelines, descriptor sets,
  samplers, render targets or shader modules each frame; use caches keyed by
  state hash, ring-buffered per-frame uploads, and persistent descriptors.
  **CQ-14 [engine].**
- **Swapchain/resize handling**: no recreate path on resize/minimize/device
  lost, stale framebuffers, depth buffers and views after resize, assuming
  `VK_SUBOPTIMAL`/`OUT_OF_DATE` never happens. **CQ-14 [engine].**
- **CPU/GPU sync stalls**: mapping and reading back a buffer the GPU is still
  writing, waiting on a fence the same frame, single upload buffer reused
  without a ring. **CQ-14 [engine].**
- **Shader/CPU struct mismatch**: constant-buffer layouts differing from the
  C++ struct (std140/std430/HLSL packing rules, padding), matrix
  row/column-major mix-ups, and sRGB vs linear handling errors. A
  `static_assert(sizeof(T) == N)` and an offset check catch it. **CQ-14
  [engine].**
- **RAII wrapper for GPU objects missing or incomplete**: handles as bare
  integers/pointers with manual `Destroy` calls; the wrapper must defer
  release through the same frame-fence queue, not destroy in its destructor
  directly. **CQ-14 [engine].**
- **Validation and debug names off**: no debug names on resources, validation
  layers never run in CI or in a dev build. **CQ-14 [engine].**

### MEDIUM

- **Hot reload hazards**: reloading a DLL/shared library while objects of its
  types, vtables, `std::function` targets, static initializers, TLS or
  registered callbacks still live in the host; no state serialization across
  reload; function-pointer tables not rebuilt; ODR violations from
  duplicating headers with different layouts; Windows PDB locking blocking the
  rebuild (copy to a unique filename). Prefer a stable C-style plugin ABI or
  data-driven reload (assets, shaders, scripts) over code reload. **CQ-14
  [engine].**
- **Build-time bloat**: heavy headers (`<algorithm>`, `<regex>`, `<iostream>`,
  graphics SDK headers) included from widely used headers, no forward
  declarations, templates defined in headers when they need not be, no
  precompiled header or unity-build policy, one giant `Engine.h`, no module
  boundaries between engine layers (core/platform/renderer/game). Measure with
  `-ftime-trace` or Unreal's build insights. **CQ-14 [engine].**
- **Exceptions/RTTI policy inconsistent**: some modules built with
  `-fno-exceptions`/`-fno-rtti` and others not, mixing STL types across the
  boundary. **CQ-14 [engine].**
- **Debug-only cost in Release**: `assert` with side effects, expensive
  validation not behind a build flag, `std::vector::at` in hot loops; or the
  opposite, logic that only runs under `assert` (compiled out). **CQ-14
  [engine].**
- **Math and precision**: `float` for large-world positions (jitter far from
  the origin; use origin rebasing or double), `==` on floats, un-normalized
  quaternions, matrix inversion in a loop, `std::pow`/`sqrt` where cheaper
  forms suffice, SIMD wrappers with unaligned loads. **CQ-14 [engine].**
- **Asset and serialization versioning**: binary formats with no version
  field, `memcpy` of structs to disk (endianness, padding), no migration path.
  **CQ-14 [engine].**
- **Logging and assertions policy**: unbounded per-frame logs, no log levels
  or categories, crash handler absent so field crashes are undiagnosable.
  **CQ-14 [engine].**

---

## Unreal Engine specifics (when `.uproject` or `UCLASS` is present)

- **UObject lifetime and GC**: a raw `UObject*` stored in a non-`UPROPERTY`
  member or a plain C++ class is invisible to the garbage collector and can
  dangle; hold `UPROPERTY()` `TObjectPtr`, or `TWeakObjectPtr`/
  `TStrongObjectPtr` outside UObjects. Use `IsValid()`, not a null check,
  for objects that may be pending kill. Do not `new`/`delete` a `UObject`;
  use `NewObject`/`CreateDefaultSubobject`. **HIGH, CQ-14 [engine].**
- **`UPROPERTY`/`UFUNCTION` specifiers**: missing `UPROPERTY` on a reference
  the engine must track or serialize; `EditAnywhere`/`BlueprintReadWrite`
  exposed when read-only was meant; `Replicated` without `GetLifetimeReplicatedProps`
  entry (or `DOREPLIFETIME`); RPCs without `Server`/`Client`/`NetMulticast`
  and `WithValidation` where inputs come from clients. **HIGH.**
- **Blueprint/C++ boundary**: heavy logic in `Tick` of a Blueprint, per-frame
  `BlueprintImplementableEvent` calls from a hot C++ loop, `BlueprintCallable`
  functions with side effects but no `const` correctness or thread-safety
  note, no `BlueprintNativeEvent` default, hard references that drag asset
  load chains (use soft references/`TSoftObjectPtr` and async load). **MEDIUM.**
- **Tick discipline**: `PrimaryActorTick.bCanEverTick = true` by default on
  every actor, `Tick` doing work that a timer or event would do; use
  `SetActorTickEnabled`, tick intervals, and timers. **MEDIUM.**
- **Memory and containers**: `std::` containers holding `UObject` pointers
  (GC cannot see them), `TArray` copying large structs by value in loops,
  missing `Reserve`, `FString` building in hot paths, `FName` creation per
  frame. **MEDIUM.**
- **Module and build rules**: `*.Build.cs` public vs private dependencies
  wrong (leaking private includes), IWYU not followed, editor-only code not
  behind `WITH_EDITOR`, `#include` of generated header not last.
  **MEDIUM.**
- Ground truth: `UnrealBuildTool`, `RunUAT BuildCookRun`, automation tests
  (`Automation RunTests`), `stat unit`/`stat game`, Unreal Insights.

## Qt specifics (when `Q_OBJECT` or `find_package(Qt6)` is present)

- **Parent-child ownership**: a `QObject` with a parent is deleted by the
  parent; `delete`-ing it too (double free) or giving it a parent *and* a
  `std::unique_ptr`/`QScopedPointer` is a bug; objects without a parent need
  an owner. Use `deleteLater()` when deleting from inside a signal handler
  of the same object. A parent must live in the same thread as the child.
  **HIGH, CQ-14.**
- **Signals and slots**: connecting with the old `SIGNAL()`/`SLOT()` strings
  (no compile-time check) instead of the pointer-to-member/functor syntax;
  lambdas capturing `this` or locals by reference connected without a context
  object (dangling when the receiver dies; pass `this` as the context);
  duplicate connections; a slot with a long operation blocking the sender;
  `Qt::DirectConnection` across threads. **HIGH.**
- **Event loop**: blocking the GUI thread (synchronous I/O, `sleep`,
  `waitFor*`, nested `QEventLoop::exec` / `processEvents` as a crutch), GUI
  objects (`QWidget`, `QPixmap`, QML items) touched from another thread
  (use queued signals or `QMetaObject::invokeMethod`), worker `QObject`
  with `moveToThread` after construct but a parent still set. **HIGH.**
- **Containers and strings**: implicit-sharing copies mutated through
  non-const access in a loop (detach), `QString` conversions to/from
  `std::string` in hot paths, `foreach`/`Q_FOREACH` over a non-const
  container copy (use range-for on a `const` reference). **MEDIUM.**
- **Model/view**: a `QAbstractItemModel` that does not emit
  `beginInsertRows`/`dataChanged` correctly, or reads from a thread other than
  its owner. **MEDIUM.**
- **QML boundary**: heavy JavaScript in bindings, C++ objects exposed to QML
  with ownership unclear (`QQmlEngine::setObjectOwnership`), property
  notifications missing (`NOTIFY`). **MEDIUM.**
- Ground truth: `clazy` (Qt-specific static checks), `ctest` with
  `QTest`, `qmllint`, Qt Creator's or `valgrind`/ASan runs for ownership.

---

## Testing lens

- Deterministic simulation tests: fixed timestep, fixed seed, run N frames,
  compare a state hash; run twice and across thread counts.
- Soak test: run the loop for minutes with allocator tracking; allocation
  count per frame should be flat (zero in steady state for hot systems).
- GPU: run the validation layers in CI with a software rasterizer
  (SwiftShader, WARP) so rendering code is exercised without a GPU runner.
- Benchmarks (Google Benchmark, a frame-capture harness) with noise handling;
  a perf regression gate on frame time p95, not the average.
- Job system tests under TSan with randomized scheduling.

---

## False-positive traps

- Allocation in **load, init, editor or tooling** code is not a hot-path
  finding; verify the call path is per-frame before flagging.
- `std::vector` inside a system that `reserve`s once and reuses its capacity
  each frame does not allocate in steady state.
- `virtual` calls on a small, rarely iterated set (a handful of
  subsystems) are fine; the finding is per-entity virtual dispatch at scale.
- `std::function` stored once at setup and called per frame is cheaper than
  one constructed per frame; check where it is *created*.
- A frame spike that is a one-time shader/PSO compile at load, with a
  warm-up step, is expected.
- Qt: `new QObject(parent)` with no matching `delete` is correct ownership,
  not a leak.
- Unreal: raw `AActor*` members are tracked when declared `UPROPERTY`; flag
  only the untracked ones.

## Escalate to general domain when…

- A speed claim needs a profile or a benchmark protocol:
  `performance-audit-edho-ferdian`.
- A memory-safety bug is exploitable from file or network input (asset
  loaders, netcode parsers): `security-review-edho-ferdian`.
- A build error rather than design: `build-fix-edho-ferdian`.
- Lua or Luau gameplay scripting embedded in the engine: `lua.md`.

---

## Usage

**When it loads.** Loads **after** `cpp.md` when the C++ in scope looks like
engine/real-time code (markers above). Unreal and Qt sections activate on
their own markers.

**Example invocations.**

- ID: "review kode engine game C++ saya, fokus ke ECS dan alokasi per frame"
- ID: "cek resource Vulkan ini, aman dihancurkan gak saat masih dipakai GPU?"
- ID: "audit class Unreal ini, UPROPERTY dan GC-nya benar?"
- EN: "review this renderer for resource lifetime and frame-fence handling"
- EN: "audit the job system for deadlocks and false sharing"
- EN: "review this Qt widget code for ownership and thread affinity"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `frame_budget_ms` | optional | e.g. `16.6`, `8.3`, or `unknown` (then ask for it once) | `16.6` assumed and stated |
| `gfx_api` | optional | `vulkan`, `d3d12`, `d3d11`, `opengl`, `metal`, `none` | detected from includes |
| `framework` | optional | `custom`, `unreal`, `qt`, `sdl`, `godot-cpp` | detected |
| `focus` | optional | `memory`, `ecs`, `threading`, `rendering`, `build-time`, `hot-reload`, `all` | `all` |
| `profiler_evidence` | optional | `provided`, `none` (`none` caps perf findings at Medium) | `none` |

**Worked example.**

```cpp
void RenderSystem::Update(float dt) {
    for (auto& e : m_entities) {                      // std::vector<std::unique_ptr<Entity>>
        auto mesh = std::make_shared<MeshInstance>(e->GetMesh());
        m_queue.push_back(mesh);
        if (e->NeedsReload()) { m_device.WaitIdle(); e->Reload(); }
    }
}

void Renderer::DestroyTexture(Texture& t) { vkDestroyImage(m_dev, t.image, nullptr); }
```

- **[CRITICAL, CQ-14 engine]** `DestroyTexture` destroys the image
  immediately; a command buffer from the previous frame may still sample it.
  Push the handle to a deletion queue released after that frame's fence.
  Confirm with the Vulkan validation layer.
- **[HIGH, CQ-14 engine]** `make_shared` per entity per frame is a heap
  allocation plus an atomic refcount on the hot path, and `m_entities` is a
  vector of owning pointers (pointer chasing). Use contiguous instance data
  and a frame arena. Needs a Tracy/Superluminal capture to size the cost
  (Medium until measured).
- **[HIGH, CQ-14 engine]** `m_device.WaitIdle()` inside the entity loop stalls
  the CPU until the GPU drains, on every reload; defer the reload to a loading
  step or a fence-guarded queue.
