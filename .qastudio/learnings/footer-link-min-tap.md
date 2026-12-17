---
id: footer-link-min-tap
kind: invariant
status: active
confidence: medium
paths:
  - "src/routes/Footer.svelte"
source:
  pr: 169
  head: c2c9aa73583cd8c31ad7709f5802f1279f58813b
  merged_at: 2026-12-17T23:55:51Z
summary: "Footer links use inline-flex, min-h-11, and items-center for a taller tap target."
---

Footer links intentionally use inline-flex, min-h-11, and items-center so the tap target is taller and the label stays vertically centered. Extra height on those links is intended. Do not flag it as stray spacing while those classes remain.
