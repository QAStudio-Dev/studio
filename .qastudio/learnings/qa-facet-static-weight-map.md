---
id: qa-facet-static-weight-map
kind: invariant
status: active
confidence: medium
paths:
  - "src/app.css"
  - "src/lib/fonts/qa-facet.css"
source:
  pr: 167
  head: a1c3866d8c28874abd78a4be633f49cfa859480f
  merged_at: 2026-12-17T21:51:02Z
summary: "QA Facet and Solid use static 400/500/700 cuts with fixed class weights."
---

QA Facet and QA Facet Solid each ship separate Regular, Medium, and Bold files rather than one weight per family. .qa-title is 700, .qa-heading is 500, and .qa-subheading is 400; generic headings stay at 400. A real Bold file means font-bold on headings can select that cut. Extra weight files are intentional and should not be treated as duplicates of the family default.
