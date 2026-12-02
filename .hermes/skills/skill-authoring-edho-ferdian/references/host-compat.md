# Host Compatibility — Claude-only tokens in exported copies

`skills/` is the source; `regen_all.py` exports copies for other hosts
(`.agents/skills`, `.hermes/skills`, `.kiro/skills`, `.zcode/skills`). Claude
Code expands a few substitutions inside a skill. Other hosts do **not**: they
leave the text as written, so a shell command that depends on one runs against
a path that does not exist, with no error that says why.

## The substitutions

The tokens are the session id, skill directory, plugin root and project
directory variables whose names start with `CLAUDE_`, and the `ARGUMENTS`
variable that carries the skill's call arguments. Exact list and pattern:
`CLAUDE_ONLY_RE` in `scripts/validate_skills.py`.

## What the check does

`check_host_compat` (check 10 in `scripts/validate_skills.py`) scans the
**generated** copies, not `skills/`: every `.md` and `.mdc` file in the
exported directories (`.agents`, `.hermes`, `.kiro`, `.zcode`, `.cursor`,
`.windsurf`, `.devin`). Inside a fenced block tagged `bash`, `sh`, `zsh`,
`shell`, `shellscript`, `console`, `powershell`, `pwsh`, `ps1`, `bat` or `cmd`,
or a fence with no tag at all (backtick or tilde), a line using one of the
tokens fails. Fences follow CommonMark: a fence closes only on a marker of the
same character and at least the opener's length, and a fence shown inside
another fence (for example a shell block inside a `text` or `markdown` block)
is content and is not scanned. The same token in prose or in a block with
another tag, such as `text`, does not fail. A line carrying the word
`claude-only-ok` is exempt. `$0` and `$1` are not checked, since they are
ordinary shell positional parameters.

The check **fails** if an export directory is missing or holds no files, or if
nothing was scanned: a run that scanned nothing must not pass. Run
`regen_all.py` first.

## Authoring rules

- In a shell block, prefer paths relative to the skill's own files, the
  current directory, or an explicit user-supplied path. Where the harness's
  location really is needed, say in prose how to find it and let the model
  substitute it.
- If a command only makes sense on Claude Code, mark the line `claude-only-ok`
  and tell the reader so in the sentence before the block.
- Show a forbidden pattern in a `text` fence, not a shell fence.
- Run `python scripts/validate_skills.py` after `regen_all.py`; the check
  reads the generated copies, so regenerate first.

## Usage

**Loads when:** a skill's shell example needs a path to its own files, the
validator reports a Claude-only substitution, or a skill is being checked for
use on another host.

**Example invocations**
- "Validator bilang ada token Claude-only di export, kenapa?"
- "Make this skill's script example work in Cursor and Codex too."
- "Check my skill for host-specific substitutions."

| Parameter | Required | Values | Default |
|---|---|---|---|
| skill | required | skill name | none |
| fix | optional | `report`, `rewrite` | `report` |

**Worked example.** A skill's fenced `bash` block runs a helper from its own
folder through the skill-directory variable. In `.agents/skills/...` the
variable stays literal and the helper is not found. Fix: change the line to
`bash scripts/helper.sh`, relative to the skill, with a sentence "run from the
skill's folder"; regen; `validate_skills.py` passes.
