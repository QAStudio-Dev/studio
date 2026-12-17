---
id: qa-facet-prerender-parents
kind: invariant
status: active
confidence: medium
paths:
  - "src/routes/brand/qa-facet/+page.ts"
source:
  pr: 169
  head: c2c9aa73583cd8c31ad7709f5802f1279f58813b
  merged_at: 2026-12-17T23:55:51Z
summary: "QA Facet load sets prerender, so parent layouts must stay prerenderable."
---

The brand QA Facet page load sets prerender so the specimen route is statically generated. That holds only while every parent layout is also prerenderable. Server-only parent load behavior will break static generation of this route.
