---
id: qa-tokens-need-css-vars
kind: invariant
status: active
confidence: medium
paths:
  - "src/app.css"
source:
  pr: 155
  head: 021cfd795eaee344f32317bdc9b731f777a09bca
  merged_at: 2026-12-16T20:38:12Z
summary: "QA tokens read with var() must be emitted by @theme, not @theme static."
---

@theme static inlines values into utilities and does not emit CSS variables. .qa-* rules, the global focus-visible outline, and html[data-mode=dark] read --color-qa-coral, --color-qa-action, --color-qa-link, and --font-qa-* with var() and no fallback. If those tokens live only under @theme static, light mode leaves them unset, so primary and secondary CTAs lose background, text color, and the font shorthand, .qa-page, .qa-title, and .qa-panel colors do not apply, and focus outlines drop. Dark mode never defines coral, action, or the fonts, and inlined bg-qa-* and text-qa-* utilities ignore data-mode overrides. Declare them with @theme so utilities keep var() references and dark-mode overrides restyle both custom CSS and those utilities.
