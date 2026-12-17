---
id: review-caller-issues-read
kind: invariant
status: active
confidence: high
paths:
  - ".github/workflows/review.yml"
source:
  pr: 160
  head: 5319bcdae15443ba4e73db33bca264f3062d2bdf
  merged_at: 2026-12-17T17:56:41Z
summary: "Caller job must grant issues: read or the reusable review workflow fails at startup."
---

The job that calls the reusable review workflow must include issues: read with contents: write and pull-requests: write. Nested analyze and learn jobs request issues: read; if the caller omits it, GitHub rejects the call at startup, the learnings merge token is never passed, and no review is posted. Later token or merge steps cannot fix that. Keep issues: read on that caller job. Do not re-flag a missing issues permission when it is already set. A learnings pull request that stays open after a successful run is an operational limit: the merge token must be a separate PAT with contents and pull-request write, and branch protection can still block the squash merge.
