---
id: run-filter-seeded-run-id
kind: invariant
status: active
confidence: medium
paths:
  - "src/routes/projects/[projectId]/runs/[runId]/+page.svelte"
source:
  pr: 174
  head: cb8de2c818e612e3f32b7ab5201a1ae71b9a93ba
  merged_at: 2026-12-18T18:52:53Z
summary: "Filter effect must read seededRunId so an unchanged-filter reseed still consumes the skip flag."
---

On the run results page, a reseed arms a one-shot skip so the filter effect does not treat the seed as a user filter change. Status, priority, and type may stay the same. The effect still has to read seededRunId so that skip is consumed. A seededRunId read that looks unused is load-bearing; dropping it lets the next real filter change get swallowed.
