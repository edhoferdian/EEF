# Language Lens — Shell (Bash and PowerShell)

**FOLD-M.** Medium-depth and plausible; not yet verified against a project
of Edho's own. Edho works on Windows 10, so PowerShell items matter in
practice.

**Detect.** `.sh`/`.bash`/`.zsh` files, a `#!/bin/bash`/`#!/usr/bin/env bash`
shebang, a `Makefile` recipe or CI `run:` block of shell → **Bash** section.
`.ps1`/`.psm1`/`.psd1` files, or PowerShell blocks in CI → **PowerShell**
section. Dockerfile `RUN` lines and GitHub Actions steps are in scope when the
shell inside them is non-trivial; the container/CI structure itself belongs to
`container-ops-edho-ferdian`.

**Boundary — read before flagging anything.** Generic secrets, injection and
nesting belong to `references/review-checklist.md`. Command injection through
unquoted expansion or `Invoke-Expression` is reported here as a correctness
bug and cross-referenced to `security-review-edho-ferdian`. This lens covers
**quoting, error handling, portability and idiom**.

**Code placement.** Findings land as **CQ-21 (shell scripting
anti-patterns)** under Domain 1.

---

## Ground-truth commands

```bash
shellcheck -x -S style script.sh              # the source of most Bash findings
shfmt -d -i 2 script.sh                       # formatting diff
bash -n script.sh                             # syntax only
bats test/                                    # Bash tests, when the project has them
```

```powershell
Invoke-ScriptAnalyzer -Path . -Recurse -Severity Warning,Error   # PSScriptAnalyzer
Invoke-Pester -Output Detailed                                   # Pester tests
pwsh -NoProfile -Command "Set-StrictMode -Version Latest; . ./script.ps1"
```

A ShellCheck-detectable finding is not [High confidence] until you ran it;
cite the SC code in the finding.

---

## Lens criteria — Bash

### HIGH

- **No strict mode in a non-trivial script**: missing `set -euo pipefail`
  (or an equivalent explicit error handling), so a failed step is ignored and
  later steps act on partial state. Note the known limits of `set -e` inside
  `if`, `||` and subshells before demanding it blindly. **CQ-21.**
- **Unquoted expansion** (`$var`, `$(cmd)`, `$@`) in a path, `rm`, `cp`,
  `test` or a loop: word splitting and globbing. Quote everything; use
  `"$@"`. SC2086. **CQ-21.**
- **Destructive command on a possibly empty variable**: `rm -rf "$DIR/"`
  where `DIR` may be unset; use `${DIR:?must be set}`. **CQ-21.**
- **Parsing `ls` output**, `for f in $(ls)`, or `cat file | while read` that
  loses a variable to a subshell. Use globs, `find -print0 | xargs -0`, or
  `while IFS= read -r line; do ...; done < file`. **CQ-21.**
- **`cd` without a guard**: `cd "$dir"; rm -rf *` continues in the wrong
  directory when `cd` fails; use `cd "$dir" || exit 1`. SC2164. **CQ-21.**
- **`eval` or unquoted `bash -c "$input"`** with data that is not constant.
  **CQ-21.**
- **Temp files with predictable names** (`/tmp/out`) and no `trap ... EXIT`
  cleanup; use `mktemp`. **CQ-21.**

### MEDIUM

- **Bashisms under `#!/bin/sh`** (`[[ ]]`, arrays, `local` in strict POSIX),
  or `#!/bin/bash` hard-coded where `#!/usr/bin/env bash` is needed on macOS
  and NixOS. **CQ-21.**
- **Backticks** instead of `$(...)`; `[ ]` with `-a`/`-o`; `echo` for data
  that can start with `-` or contain backslashes (use `printf '%s\n'`).
  **CQ-21.**
- **Useless `cat`**, `grep | awk` chains, repeated `sed` on one file in a loop
  (performance on large inputs). **CQ-21.**
- **Missing `--` before user-supplied filenames** to `rm`, `mv`, `grep`.
  **CQ-21.**
- **No usage message, no exit-code convention, no `-h`** in a script others
  will run. **CQ-21.**
- **Hard-coded absolute paths** or GNU-only flags (`sed -i ''` vs `sed -i`,
  `readlink -f`) in a script claiming portability. **CQ-21.**

---

## Lens criteria — PowerShell

### HIGH

- **Missing `Set-StrictMode -Version Latest` and `$ErrorActionPreference =
  'Stop'`** in a script, so non-terminating errors are skipped and typos in
  variable names read as `$null`. **CQ-21.**
- **`Invoke-Expression` (`iex`)** on constructed strings; use splatting or
  the call operator `&` with an argument array. **CQ-21.**
- **Native-command exit codes ignored**: `$LASTEXITCODE` is not checked after
  `git`, `npm`, `msbuild`; `$?` is true for a cmdlet but misleading for
  native exes. **CQ-21.**
- **Destructive cmdlet without `-WhatIf` support or a guard**:
  `Remove-Item -Recurse -Force $path` where `$path` may be empty or `/`;
  advanced functions should declare `[CmdletBinding(SupportsShouldProcess)]`.
  **CQ-21.**
- **`2>&1` on native commands in Windows PowerShell 5.1**, which wraps stderr
  lines in `ErrorRecord` objects and can make a successful run look failed.
  **CQ-21.**
- **Encoding assumptions**: `>`/`Out-File`/`Set-Content` default encodings
  differ between 5.1 and 7; pass `-Encoding utf8` (or `utf8NoBOM` on 7+) for
  files other tools read. **CQ-21.**
- **Secrets as plain `[string]`** parameters or in `Write-Host`/transcripts;
  use `[SecureString]`/`[PSCredential]` or the platform secret store.
  **CQ-21.**

### MEDIUM

- **`Write-Host` for data** that should be output objects (`Write-Output`) or
  `Write-Verbose`/`Write-Information`; breaks pipelines. **CQ-21.**
- **Aliases and positional parameters in committed scripts** (`gci`, `%`,
  `?`); use full cmdlet and parameter names. **CQ-21.**
- **Pipeline where `Where-Object` filters late**: `Get-ChildItem -Recurse |
  Where-Object Name -eq x` instead of `-Filter`/`-Include`. **CQ-21.**
- **String-built paths** (`"$a\$b"`) instead of `Join-Path`; hard-coded `C:\`
  paths and backslashes in a script meant for PowerShell 7 on other systems.
  **CQ-21.**
- **Array `+=` in a loop** (quadratic); use `[System.Collections.Generic.
  List[object]]` or let the pipeline collect. **CQ-21.**
- **No comment-based help or `param()` block validation** attributes
  (`[ValidateNotNullOrEmpty()]`, `[ValidateSet()]`) on a reusable function.
  **CQ-21.**

---

## Testing lens

- Bats for Bash, Pester 5 for PowerShell; test functions by sourcing or
  dot-sourcing, not by running the whole script with side effects.
- Run the script against a scratch directory created by `mktemp -d` /
  `New-TemporaryFile`, never the real tree.
- Assert exit codes and stderr, not just stdout.

---

## False-positive traps

- Intentional word splitting (`$FLAGS` holding several flags) should be an
  array in Bash, but if ShellCheck is disabled for that line with a comment,
  it is a documented choice.
- `set -e` is deliberately absent in scripts that collect failures and report
  at the end; look for an explicit error counter before flagging.
- `Write-Host` in an interactive-only helper script is fine.
- `-Force` on `New-Item -ItemType Directory` is idempotent creation, not a
  destructive use.

## Escalate to general domain when…

- Untrusted input reaches `eval`, `iex`, `bash -c` or a downloaded script:
  `security-review-edho-ferdian`.
- The script is a CI/Dockerfile concern in structure: `container-ops-edho-ferdian`
  or `deployment-ops-edho-ferdian`.
- A destructive operation needs a blast-radius statement: `safe-execution-edho-ferdian`.

---

## Usage

**When it loads.** Any shell script or PowerShell file in scope, or shell
blocks inside CI/Makefile/Dockerfile that exceed a one-liner.

**Example invocations.**

- ID: "review script bash deploy ini, aman gak kalau variabel kosong?"
- ID: "cek skrip PowerShell backup ini"
- EN: "review this bash installer for quoting and error handling"
- EN: "audit the PowerShell scripts under `scripts/` for strict mode and exit codes"

**Parameters.**

| Name | Required | Values | Default |
|---|---|---|---|
| `dialect` | optional | `bash`, `posix-sh`, `zsh`, `powershell5`, `pwsh7` | from shebang/extension |
| `portability` | optional | `any`, `linux-only`, `windows-only` | `any` |
| `scope` | optional | `diff`, path, `repo` | `diff` |

**Worked example.**

```bash
#!/bin/bash
BACKUP_DIR=$1
cd $BACKUP_DIR
for f in $(ls *.log); do
  gzip $f
done
rm -rf $BACKUP_DIR/old/*
```

- **[HIGH, CQ-21]** `cd $BACKUP_DIR` is unquoted and unguarded (SC2086,
  SC2164); with an empty argument it lands in `$HOME`.
- **[HIGH, CQ-21]** `rm -rf $BACKUP_DIR/old/*` with an empty variable becomes
  `rm -rf /old/*`. Use `${BACKUP_DIR:?}` and quote it.
- **[MEDIUM, CQ-21]** `for f in $(ls *.log)` breaks on spaces; use
  `for f in *.log`. No `set -euo pipefail`, no usage check. Confirm with
  `shellcheck` (SC2086, SC2045, SC2164).
