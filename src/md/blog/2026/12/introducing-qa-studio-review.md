---
title: Introducing QA Studio Review - Open-Source PR Review. Your Agent. Your Keys.
date: 2026-12-16T10:00:00.000Z
description: Action reviews in GitHub Actions can inspect unchanged related files through read-only tools. Your coding agent and API key. No GitHub App or hosted reviewer service.
cover: ''
category: Product Updates
tags:
    - announcement
    - code-review
    - github-actions
    - ai
    - open-source
author: QA Studio Team
slug: introducing-qa-studio-review
published: true
---

AI pull request review is useful until you have to ship your diffs and API keys to someone else's hosted reviewer.

Today we're excited to announce **QA Studio Review** — open-source, advisory PR reviews that run in **your** GitHub Actions with **your** coding agent and **your** API key.

No GitHub App. No QA Studio account. No hosted reviewer service sitting between you and the model.

> **Release candidate.** Callers pin `qastudio-dev/review` at `@v0`. It is ready to try on real repos; treat it like any new Actions dependency and read the trust model before enabling secrets.

## Why this exists

Most "AI code review" products ask you to install an app, grant org-wide access, and trust a SaaS pipeline with your source and provider credentials.

QA Studio Review flips that model:

- **Your runner** — reviews execute as a reusable workflow in GitHub Actions
- **Your keys** — one Actions secret for Grok Build, Claude Code, or an OpenAI-compatible provider
- **Your trust boundary** — QA Studio has no receiving service for your code or secrets
- **Advisory only** — findings guide humans; the action never posts GitHub approve or request-changes

If you already live in the QA Studio ecosystem, this is the same brand and `.qastudio/` conventions — as a **standalone** open-source tool, not a Studio-account feature.

## What a review looks like

While analysis runs, a sticky progress comment updates on the PR. When the review posts, you get a skim-friendly summary:

- **Verdict** — the high-level read on the change
- **What changed** — what actually moved in the diff
- **Coverage** — what was reviewed vs skipped
- **Risk labels** — `low` / `medium` / `high`, with medium and high findings called out as resolve-before-merge in inline comments

Inline comments carry **trigger**, **impact**, and a **suggested fix** so reviewers can act without decoding a wall of model prose.

## Feature highlights

### Bring your own agent

Swap adapters without rewriting the workflow. Defaults favor Grok Build; Claude Code and OpenAI-compatible endpoints work the same way — change `with` and the secret name, keep the rest.

```yaml
uses: qastudio-dev/review/.github/workflows/review.yml@v0
with:
    adapter: grok
    model: grok-4.7
secrets:
    review_api_key: ${{ secrets.GROK_BUILD_API_KEY }}
```

### Repo learnings that stay in the repo

Opt into `.qastudio/learnings/` markdown notes on the **consumer** repo. They are injected into future analyze prompts (path-matched when possible). After merge, optional follow-up PRs keep that memory in git — not cloud training, not a remote memory service. Add `.qastudio/` to Prettier and deploy ignore files, and add `.qastudio/learnings/**` to this reviewer's `ignore` list in `.qastudio/review.yml`, so those learnings PRs do not rewrite machine-written notes, spend review tokens, or start deployments. Other review bots need their own path filters. Coding agents should still read the active notes whose paths match the files they are changing; those notes record issues caught in earlier PR reviews. Setup details are in the [repo learnings docs](https://review.qastudio.dev/learnings).

### Incremental PR memory

A later push reloads prior findings and re-analyzes the delta since the last reviewed head. Still-open findings carry forward; fixed ones drop. Rebases that lose the prior SHA fall back to a full `base...head` review.

### Cross-file review

Action reviews can inspect unchanged callers, callees, and the rest of a changed file through three parent-mediated read-only tools: `read_file`, `list_dir`, and `search`. Those tools read the reviewed repository at the pinned base and head SHAs. The model process still never receives the GitHub token, a checkout, shell access, or write tools. Findings still anchor to changed lines. Callers on `@v0` pick this up automatically — no new workflow input or permission. Local CLI reviews stay on the diff.

### Local CLI + agent-ready setup

Preview diffs offline with `qa-review`, or paste the setup prompt into Cursor / Claude Code / Codex / Grok Build and let an agent open the workflow PR for you. Humans still own secrets — never paste API keys into chat.

## Get started in minutes

1. Open the target repo in your coding agent and paste the prompt from the [agent setup prompt](https://review.qastudio.dev/setup-prompt), **or** copy [`examples/review.yml`](https://github.com/QAStudio-Dev/review/blob/main/examples/review.yml) by hand. Full setup: [review.qastudio.dev/setup](https://review.qastudio.dev/setup).
2. Add one Actions secret for your chosen agent.
3. Merge the workflow to the **default** branch.
4. Open a non-draft same-repo PR and watch **Actions → PR review**.

Prefer the floating major tag so callers track compatible releases:

```yaml
uses: qastudio-dev/review/.github/workflows/review.yml@v0
```

Drafts, Dependabot, and fork PRs skip automatic review. Leave the check optional in branch protection — confidence is guidance, not a gate.

## Built for teams that care about the trust boundary

QA Studio Review is MIT-licensed, ships with evals you can extend, and keeps policy under your control via optional `.qastudio/review.yml` (ignore paths, guidance, severity, comment caps). Those ignore paths skip files in the diff. They do not block the read-only file tools, and ignore patterns are not secret detection. Svelte and SvelteKit paths get built-in framework notes out of the box. File-tool reads are sent to the chosen provider with the rest of the review input. Read the [trust model](https://review.qastudio.dev/trust) before enabling secrets.

If a comment is noisy or a bug was missed, turn it into a sanitized eval case and open a PR. That is how the reviewer improves — in the open, in your fork of the story if you want.

## Links

- **Docs**: [review.qastudio.dev](https://review.qastudio.dev)
- **Setup**: [review.qastudio.dev/setup](https://review.qastudio.dev/setup)
- **GitHub Repository**: [github.com/QAStudio-Dev/review](https://github.com/QAStudio-Dev/review)
- **Releases**: [github.com/QAStudio-Dev/review/releases](https://github.com/QAStudio-Dev/review/releases)
- **Security / trust model**: [review.qastudio.dev/trust](https://review.qastudio.dev/trust)
- **QA Studio**: [Home](/)
- **Discord**: [Join our community](https://discord.gg/rw3UfdB9pN)

Star the repo, pin `@v0`, and put AI review back under your keys.
