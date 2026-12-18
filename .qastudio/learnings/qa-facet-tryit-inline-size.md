---
id: qa-facet-tryit-inline-size
kind: invariant
status: active
confidence: medium
paths:
  - "src/routes/brand/qa-facet/+page.svelte"
source:
  pr: 171
  head: a966d5099f7be73cdf1f38fedb5b2d281cfcf852
  merged_at: 2026-12-18T16:45:11Z
summary: "Try it size slider sets inline font-size, not --qa-size."
---

On the QA Facet page, Try it previews apply the size slider as an inline font-size and do not write the --qa-size custom property. Tracking, line-height, and facet metrics that still derive from --qa-size will not follow the slider. Future diffs should keep the slider on inline font-size and should check any preview CSS that still reads --qa-size when those metrics are meant to scale with the control.
