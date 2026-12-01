# Naming and properties

## One convention

Pick one and write it in the plan. A good default: `object.action` in
snake or kebab case, action in the past tense, describing an **outcome**, not a
mechanism.

| Weak | Better | Why |
|---|---|---|
| `clicked_save_button` | `report.saved` | the outcome, not the widget |
| `page_view_settings` | (no event; use page views only if the destination needs them) | page views are noise by default |
| `Invite Sent v2` | `invite.sent` with `source` property | no versions or variants in names |
| `user_upgraded_to_pro_plan` | `plan.changed` with `from`, `to` | plan names change, the event should not |

## Event, property or trait?

| Kind | Holds | Example |
|---|---|---|
| Event | something that happened at a moment | `project.created` |
| Event property | context of that moment | `template`, `source`, `item_count` |
| User trait | a fact about the person that persists | `role`, `signup_date` |
| Account trait | a fact about the account that persists | `plan`, `seats`, `industry` |

A **snapshot trait** is a count you cannot derive from events (for example
total seats today); send it periodically instead of inferring it.

## Rules

- The same property name always means the same thing and has the same type in
  every event.
- Identifiers: stable, opaque IDs. Never an email address as the primary key.
- Booleans are `true`/`false`, not strings; timestamps are ISO 8601 UTC.
- Enumerated values are a short fixed list written in the plan (`source`:
  `import`, `manual`, `api`), never free text.
- No personal data in properties (names, emails, addresses, free-text input,
  tokens). If a destination needs it, it goes through identify with consent, not
  through event properties.
- Do not encode a property in the name to save a property slot.

## Usage

| You say | Parameters |
|---|---|
| "rapikan nama event ini" | `events` (required list), `convention` (default: `object.action`) |
| "ini event atau property?" | `item` (required) |

Example: `button_clicked` with `{ name: "save" }` becomes `report.saved` with
`{ report_type, item_count }`, so one question ("how many reports are saved?")
needs one event.
