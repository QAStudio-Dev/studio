---
id: surface-500-preset-wins
kind: pattern
status: active
confidence: medium
paths:
  - "src/app.css"
source:
  pr: 155
  head: 021cfd795eaee344f32317bdc9b731f777a09bca
  merged_at: 2026-12-16T20:38:12Z
summary: "Keep the hardcoded surface-500 preset pair from losing to a later equal-specificity rule."
---

Dark-mode --color-surface-500 is the lighter #767f8c, and --color-surface-contrast-500 was removed. .preset-filled-surface-500 therefore hardcodes fill #5c6572 and text #f8f9fb. A later preset rule of equal specificity can override that block and leave dark-mode surface badges on #767f8c with the contrast token undefined. When editing surface presets, keep this hardcoded pair winning over generic preset-filled-surface rules.
