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
summary: "Caller of the reusable review workflow must grant issues: read."
---

The job that calls the reusable review workflow must set contents: write, pull-requests: write, and issues: read. The called analyze and learn jobs request issues: read. If the caller omits it, GitHub rejects the reusable workflow at startup, so the merge token is never passed and no review is posted. Keep issues: read when editing that job's permissions. A separate token used to squash-merge learnings pull requests still needs contents and pull-request write on the token itself; branch protection can leave that pull request open.
