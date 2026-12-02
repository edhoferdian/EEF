# Hook Path Audit — do the hooks still point at real files?

A hook whose script path no longer exists fails quietly: the session carries on
and the guard you thought was active never runs. This is a read-only audit of
every hook command in the settings and plugin files. The hook lifecycle and
authoring rules are in `harness-operation.md`; this file is the path check.

## Overlap

`inventory-scripts.md` lists settings, MCP and plugin inventory; this file
adds only the hook-command path check. Reuse that file's enumeration of
settings and plugins rather than listing them again.

## What to read

User settings, project settings and local settings (`settings.json`,
`settings.local.json`), and the `hooks` file of each installed plugin. List
each hook with its event, matcher and `command`. Never print env values or
tokens that appear in a command; mask them.

## Splitting a command

Split the command the way a shell would before judging any path:

- Take the program and every argument that looks like a script or file path
  (`.js`, `.py`, `.sh`, `.ps1`, anything under `hooks/` or `scripts/`).
- Follow a nested `sh -c "..."` or `bash -lc '...'` into its inner command, up
  to about three levels, and note where you stopped.
- Handle quoting and `~`. A command with an unclosed quote is a typo, report
  it as one.
- A path containing a variable or placeholder the harness fills at run time
  (a plugin-root or project-dir variable, `$HOME`, `%USERPROFILE%`) is
  resolved against the real value for that surface, or reported as "not
  audited" if you cannot resolve it. Never guess a value.
- A path built by string concatenation inside inline code is not audited;
  say so.

## Resolving

| Path form | Resolve against |
|---|---|
| Absolute | itself |
| `~/...` | the user's home |
| Relative in a project hook | the project directory |
| Relative in a plugin hook | the plugin's root (a plugin hook normally names its scripts through the plugin-root variable; a bare relative path there is worth a note; check the current plugin docs before asserting how it resolves) |

Do not accept a relative path because it exists under some *other* root. A
project-scoped hook that only resolves under the home or a plugin root is
broken in a project that lacks it; report it as "satisfied only by another
root".

## Report

One row per hook: event, command (masked), path, resolved to, status
(`ok`, `missing`, `not executable` where the platform has a bit,
`satisfied by another root`, `not audited: <why>`), and the fix. Counts at the
top. Findings are warnings; do not edit a settings file without the user's
yes, and keep a backup before any change (see the change-log rules in the main
skill).

## Usage

**Loads when:** a hook seems not to fire, after moving or reinstalling a
plugin or the config directory, or as part of a config health pass.

**Example invocations**
- "Hook saya kayaknya gak jalan, cek path-nya."
- "Audit every hook command in my settings and the plugins."
- "Setelah pindah folder, hook mana yang rusak?"

| Parameter | Required | Values | Default |
|---|---|---|---|
| scope | optional | `user`, `project`, `plugins`, `all` | `all` |
| follow_nested | optional | depth `0`-`3` | `3` |
| fix | optional | `report`, `propose` | `report`; edits need a yes |

**Worked example.** `.claude/settings.json` has a PreToolUse hook
`node scripts/hooks/guard.js`. The project has no `scripts/hooks/`, but the
user's home does. Status: `satisfied by another root`; in this project the
guard never runs. Proposed fix: point to an absolute path or install the file
in the project. A second hook, `bash -c "python ${PLUGIN_ROOT}/x.py"`, is
`not audited: placeholder unresolved`.
