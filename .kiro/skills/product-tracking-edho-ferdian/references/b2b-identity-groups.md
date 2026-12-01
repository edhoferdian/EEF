# B2B identity and groups

In a B2B product the unit of value is the **account**, not the person. A
reporting question like "which customers are healthy?" cannot be answered if
events know only the user.

## Two entities

| Entity | Identified by | Holds |
|---|---|---|
| User | stable opaque user id | role, signup date, traits that belong to a person |
| Account (group) | stable opaque account id | plan, seats, industry, contract dates |

A user can belong to several accounts. Decide up front which account a given
event is attributed to (the one active in the session, usually) and send it on
every event as context rather than relying on the destination to guess.

## Calls

- **identify**: once at sign-in and when a user trait changes. Not on every
  page load.
- **group**: when a user joins an account, and when account traits change
  (plan change, seat change). Send traits as account snapshots periodically for
  values you cannot derive from events.
- **track**: every event carries the user id and the active account id.

## Hierarchy depth

Account, then workspace, then project is already three levels. Two or three
levels pay for themselves; deeper nesting multiplies `group` calls for a
question nobody asks. For each event decide its **group level**: does it count
toward the account, the workspace, or only the user?

## Decisions to write into the plan

1. The single account id used everywhere, and where it comes from in code.
2. What happens for a user in several accounts (active-account rule).
3. What the destination can store (some store only event names, some limit
   group traits); this may forbid certain designs.
4. Which traits are snapshots and how often they are sent.
5. Consent and privacy: which traits are allowed at all.

## Usage

| You say | Parameters |
|---|---|
| "tracking buat produk B2B kami" | `account_entity` (required, e.g. `organization`), `levels` (default 2), `active_account_rule` (default: current session) |
| "kenapa metrik per customer kosong?" | `event` (required): check that the account id is on the event |

Example: a project-management tool sends `task.completed` with
`{ project_id }` and context `{ user_id, account_id }`; the plan row says group
level `account`, so "tasks completed per customer per week" is one query.
