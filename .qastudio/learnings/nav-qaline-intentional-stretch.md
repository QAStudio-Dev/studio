---
id: nav-qaline-intentional-stretch
kind: invariant
status: superseded
confidence: high
paths:
  - "src/routes/+layout.svelte"
  - "src/lib/line/continuous/QALine.svelte"
  - "src/lib/line/continuous/qa-line-dark.svg"
  - "src/lib/line/continuous/qa-line-light.svg"
  - "src/lib/line/continuous/track-dark.svg"
  - "src/lib/line/continuous/track-light.svg"
  - "src/lib/line/continuous/fill.svg"
source:
  pr: 164
  head: d2a0f887d1faed49927a5a1f197fb9dacc8bf734
  merged_at: 2026-12-17T20:21:01Z
summary: "Superseded: nav QA line must not non-uniformly stretch; use fit=strip tiling instead."
---

Earlier guidance treated non-uniform stretch (`preserveAspectRatio=none` + `object-fit: fill`) as the intended full-bleed look for the 14px navigation strip. That distortion makes facet geometry and end caps look pointed and stretched on wide viewports.

Current design: navigation uses `<QALine fit="strip" />`, which tiles the middle rectangle of the 360×14 asset at native scale (cropping the 12px pointed caps) so the strip is full-bleed without stretching. Do not restore `object-fit: fill` / `preserveAspectRatio="none"` for the nav strip.
