---
id: nav-qaline-intentional-stretch
kind: invariant
status: active
confidence: medium
paths:
  - "src/app.css"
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
summary: "Nav QA line non-uniform stretch across the 14px strip is intended full-bleed behavior."
---

The continuous loading line is meant to fill the 14px navigation strip. Continuous SVGs set preserveAspectRatio to none, and images under .nav-qaline use object-fit fill. Non-uniform scaling on wide screens, including facet geometry, is the intended full-bleed look. Do not flag that distortion as a defect or restore uniform aspect ratio unless the nav-strip design itself changes.
