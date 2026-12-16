---
id: status-500-contrast-by-mode
kind: invariant
status: active
confidence: high
paths:
  - "src/app.css"
source:
  pr: 155
  head: 021cfd795eaee344f32317bdc9b731f777a09bca
  merged_at: 2026-12-16T20:38:12Z
summary: "Dark light-mode status 500 fills need light contrast ink; dark mode must restore dark ink."
---

preset-filled-success-500, preset-filled-warning-500, and preset-filled-error-500 take text color from --color-success-contrast-500, --color-warning-contrast-500, and --color-error-contrast-500. Concord aliases those tokens to near-black unless overridden. When light mode darkens the success, warning, and error 500 fills, set the three contrast tokens to #f8f9fb. Otherwise Passed, Failed, and Blocked badges, subscription alerts, and those buttons keep black text on the dark fills and fail contrast. Dark mode lightens the same 500 fills, so html[data-mode=dark][data-theme=concord] must set the three contrast tokens back to #15191f. Recoloring fills without updating both modes reintroduces the bug.
