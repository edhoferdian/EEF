# Implementation patterns

Implement **one delta row at a time**, commit per row, and keep the plan file in
step with the code.

## One wrapper, central constants

All sends go through one module. Nothing else imports the analytics SDK.

```ts
// analytics/events.ts: the only list of event names
export const Events = {
  ReportSaved: "report.saved",
  InviteSent: "invite.sent",
} as const;

// analytics/track.ts
type Props = Record<string, string | number | boolean | null>;

export function track(event: (typeof Events)[keyof typeof Events], props: Props = {}): void {
  if (!enabled()) return;                       // env gate: off in tests and local dev
  try {
    validate(event, props);                     // reject unknown property names and personal data
    queueMicrotask(() => sdk.track(event, { ...props, ...context() }));  // never block the caller
  } catch (err) {
    logger.warn("analytics.failed", { event, err: String(err) }); // swallow: analytics must not break the product
  }
}
```

The same shape in Python: a `track(event, **props)` function with an
environment gate, a validation step against the plan file, and a try/except
that logs and returns.

## Rules

- **Gate by environment** so tests and local development send nothing.
- **Validate against the plan**: unknown event names and properties are
  rejected in development and logged in production.
- **Server vs client:** fire outcome events from the server where the outcome
  is certain (payment succeeded, record saved); fire intent and UI events from
  the client. Never both for the same outcome.
- **Context** (user id, account id, app version, environment) is added by the
  wrapper, not by every caller.
- **Delta-driven change:** each commit names its delta row (`ADD report.saved`).

## Destination constraints (check before design is final)

| Destination type | Typical constraint to plan around |
|---|---|
| Event-name-only tools | no properties stored: never rely on properties for analysis |
| Warehouse or CDP | strict schema, so property types must be stable |
| Product analytics suites (PostHog, Mixpanel, Amplitude) | group analytics may be a separate feature or tier; check limits on properties per event |
| GA4 and tag managers | event and parameter name limits and reserved names; consent mode |

These are starting points; confirm limits against the destination's current
documentation (use the live docs lookup in `skill-authoring-edho-ferdian` §9)
before committing a design.

## Verify

1. Unit test the wrapper: disabled in tests, swallows SDK errors, rejects
   unknown properties.
2. Trigger each new event once in a dev build and watch the destination's live
   view or a local sink; confirm name, properties and account context.
3. Update the plan file's status for each row (`implemented`, with the commit).

## Usage

| You say | Parameters |
|---|---|
| "pasang wrapper tracking" | `sdk` (default detected), `language` (default detected), `gate_env` (default `NODE_ENV`/`APP_ENV`) |
| "implement baris delta ADD report.saved" | `row` (required), `side` (`server` or `client`; default asked) |
