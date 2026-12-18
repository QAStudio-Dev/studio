---
id: run-detail-heavy-field-merge
kind: invariant
status: active
confidence: medium
paths:
  - "src/routes/projects/[projectId]/runs/[runId]/+page.svelte"
  - "src/api/runs/[...runId]/results/GET.ts"
  - "src/lib/server/run-results.ts"
source:
  pr: 174
  head: cb8de2c818e612e3f32b7ab5201a1ae71b9a93ba
  merged_at: 2026-12-18T18:52:53Z
summary: "Detail retry merges only heavy fields and keeps newer list status."
---

If list generation changes while a row detail fetch is in flight, retry that fetch once. Apply the detail payload by overlaying only heavy fields (steps, attachments, error) onto the current list row so list-owned fields such as status stay on the newer list snapshot. A second list refresh during that single retry can still discard the detail response, leaving an expanded row without those heavy fields.
