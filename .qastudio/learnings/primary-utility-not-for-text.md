---
id: primary-utility-not-for-text
kind: pattern
status: active
confidence: high
paths:
  - "src/app.css"
  - "src/routes/about/+page.svelte"
  - "src/routes/Header.svelte"
  - "src/routes/blog/[slug]/+page.svelte"
source:
  pr: 155
  head: 021cfd795eaee344f32317bdc9b731f777a09bca
  merged_at: 2026-12-16T20:38:12Z
summary: "Small text and action-ink hovers need QA colors; keep coral on button fills."
---

text-primary-500 on the root background is about 3:1 in light mode, so normal-size links such as Back to Home need qa-link or another mode-aware text color. An explicit text-primary-* utility beats --typo-anchor--color-light, so changing the anchor token does not fix those links. Keep coral for button fills. Labels that use action ink #15191f also miss small-text contrast on hover:bg-primary-600 (about 4:1, while the resting pair passes). Update those hover fills to the lighter QA hover color together, including Header New Project controls and the blog CTA that reaches the same pair through a white-text override.
