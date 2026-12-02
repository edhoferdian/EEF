# Worked Example — a janky dropdown on a phone

## The ask

"Dropdown menu di halaman akun patah-patah di HP, dan rasanya agak lambat.
Rapikan."

## Step 1 — route

One row fits: janky motion → `animation-performance.md`, with
`motion-foundations.md` for the timing. Nothing else is loaded. Facts read
from the repo before touching anything: React + Tailwind, no animation
library, the menu is a `div` that animates `height` and `top` over 400 ms
with `ease-in`, and the project has `--ease-out` and `--duration-fast`
tokens in `globals.css`.

## Step 2 — decide in order

1. Should it move? Yes, it explains where the menu came from.
2. Frequency: a menu is seen many times a session, so the budget is
   100–200 ms with a small distance.
3. Tool: a CSS transition, because the menu retargets when the user taps
   again mid-animation.
4. Properties: `height` and `top` are layout properties and cost a layout
   every frame. Replace them with `transform` and `opacity`.

## Step 3 — the change

Only the menu's own CSS changes. It uses the existing tokens, not a new
curve:

```css
.menu {
  transform-origin: top right;
  transition: transform var(--duration-fast) var(--ease-out),
              opacity var(--duration-fast) var(--ease-out);
}
.menu[data-state="closed"] { transform: scale(0.96); opacity: 0; }
```

The open and close durations match, with the exit no longer than the enter.
The menu also stays in a `@media (prefers-reduced-motion: reduce)` block
that drops the scale and keeps the fade.

## Step 4 — verify

Run the project's own checks, then look at it on a real phone or the
device emulator:

```text
npm run lint && npm run build
```

Profile before and after in DevTools Performance (`performance-audit-edho-ferdian`
owns that). No frame-rate claim goes in the report unless both traces exist.

## Step 5 — report

- Inspected: the menu component, `globals.css` tokens.
- Changed locally: menu CSS only (height/top → transform/opacity, 400 ms
  `ease-in` → `--duration-fast` `--ease-out`, reduced-motion branch).
- Verified: lint and build pass. Smoothness on a device is not verified
  unless a trace was taken.
- Not touched: the other animated surfaces; offered a `motion-audit.md`
  pass if the user wants the whole app checked.
