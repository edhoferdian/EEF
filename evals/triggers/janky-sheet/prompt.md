---
max_turns: 6
timeout_seconds: 240
allowed_tools: [Read, Glob, Grep, Skill]
tags: [id, coverage]
---

Bottom sheet di halaman checkout kami animasinya patah-patah di HP, dan waktu di-drag sheet-nya gak ngikutin jari. Ini kodenya, tolong rapikan supaya terasa halus:

```tsx
<div className="sheet" style={{ transition: "all 0.5s", top: open ? 0 : "100%" }}>
  {children}
</div>
```
