---
id: qa-facet-meta-merge
kind: invariant
status: active
confidence: medium
paths:
  - "src/routes/brand/qa-facet/+page.svelte"
  - "src/routes/brand/qa-facet/+page.ts"
source:
  pr: 169
  head: c2c9aa73583cd8c31ad7709f5802f1279f58813b
  merged_at: 2026-12-17T23:55:51Z
summary: "QA Facet title and social tags come from definePageMetaTags plus layout titleTemplate."
---

The QA Facet specimen page sets its title, description, and Open Graph fields with definePageMetaTags rather than svelte:head. The layout meta-tag merge and titleTemplate produce the document title and social tags. A missing svelte:head title is expected. Edits to that merge or titleTemplate change this page's title and social tags.
