# Terraform / OpenTofu

Infrastructure as code that is reviewable and safe to apply. Examples are
provider-neutral in structure. Provider arguments change often, so check the
current provider documentation before writing resource blocks.

## The agent never applies

Plan, review and explain are the agent's part. `apply`, `destroy`, state
surgery (`state rm`, `state mv`, `import` against real state, `force-unlock`)
and any command run against production state are run by the human, or by a CI
job gated on human approval. State the blast radius (resources to add,
change, destroy) from the plan summary before asking. Destroys and
replacements in a plan are called out explicitly.

## State layout

- One state per environment and per blast-radius boundary (network, data,
  application). A single giant state makes every plan slow and every mistake
  large.
- Remote backend with encryption and locking. Never commit `*.tfstate` or
  `.terraform/`; do commit the dependency lock file.
- Production and non-production use separate state and separate credentials.
  Workspaces alone are not an isolation boundary.
- Environments are thin root modules that differ by inputs, not by copied
  resources. Logic lives in small, versioned modules.
- Pin the Terraform version range and provider versions; upgrade on purpose
  (`init -upgrade`, read the lock diff, then plan).

## `for_each` over `count`

`count` identifies instances by position: remove the second item of a list and
every later resource shifts, so Terraform plans to destroy and recreate them.
`for_each` over a map or set keyed by a stable name keeps identity, so
removing one key removes only that resource. Use `count` only for the
on/off toggle (`count = var.enabled ? 1 : 0`) or truly identical copies.

## Refactor without destroying

- **`moved` block** when a resource or module is renamed or re-addressed in
  code. The next plan shows a move, not a destroy and create. Keep the block
  until all environments have applied it.
- **`import` block** to adopt an existing real resource into state through the
  normal plan/apply flow (reviewable), instead of a manual command.
- Read the plan after each: the right outcome is "moved" or "imported", zero
  destroys.
- `lifecycle` guards (`prevent_destroy`, `ignore_changes`) are for deliberate
  cases with a comment saying why, not a way to silence a noisy plan.

## Variables, outputs, secrets

- Typed variables with validation rules and descriptions; minimal outputs,
  `sensitive` where needed.
- Secrets stay out of code and out of `.tfvars` in git; read them from a
  secret manager or the environment. Remember that values passed to resources
  still end up in state, so the state backend is a secret store: restrict and
  encrypt it.
- Tag everything with environment, owner and managed-by.

## Plan out, then apply the saved plan

```text
terraform fmt -check && terraform validate
terraform plan -out=tfplan
# human reviews the plan output; CI stores the plan file as an artifact
terraform apply tfplan          # human, or approval-gated CI only
```

Applying the saved file guarantees that what was reviewed is what runs; a
fresh `apply` can plan something different if state or code moved in between.
Treat the plan file as sensitive (it can contain secrets) and short-lived.

## Debugging

- Lock error: find who holds the lock before anything else; force-unlock is a
  human decision after confirming no run is active.
- Drift: a plan that shows changes nobody made means someone edited the
  resource outside Terraform. Decide whether to revert it or codify it.
- Provider version conflict: compare the lock file with the constraint, do not
  loosen the pin to make it pass.

## Anti-patterns

One state for everything; copy-pasted environment directories; `count` over
lists of named things; long-lived plan files; applying from a laptop with
production credentials; unpinned providers.

## Usage

Applying is not a parameter: it is always a human or approval-gated CI step.

**When it loads:** writing or reviewing `.tf`/`.tfvars`, structuring modules
or states, a failing plan, or refactoring resources.

**Example invocations**

- "Review plan Terraform ini sebelum apply."
- "Rename this module without recreating the database."
- "Susun state dan folder untuk dev, staging, prod."

**Parameters**

| Name | Required | Values | Default |
|---|---|---|---|
| tool | optional | terraform, opentofu | whichever the repo uses |
| task | required | layout, review-plan, refactor, ci, debug | - (ask if missing) |
| env | optional | dev, staging, prod | dev; prod is read/plan only for the agent |

**Worked example.** Renaming `aws_db_instance.main` to `aws_db_instance.primary`
in code. Add a `moved` block from the old address to the new one, run
`plan -out`, and confirm the plan shows no add or destroy for that resource and lists an entry
saying it `has moved to` the new address (the summary counts have no "to move"
figure; check the wording against your Terraform/OpenTofu version). The human
applies the saved plan. The `moved` block stays until staging and production
have both applied it.
