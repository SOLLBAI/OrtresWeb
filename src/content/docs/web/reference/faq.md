---
title: "FAQ"
description: "Answers to common questions about Ortres pricing, supported subscriptions, local models, remote access, and open-source licensing."
slug: "reference/faq"
category: "Reference"
order: 2
---

# Frequently Asked Questions

## Is Ortres an AI model or a harness?

No. Ortres is a workspace that orchestrates coding agent harnesses such as Claude Code, Codex, Cursor, Grok, OpenCode, Antigravity, Kiro, Pi, Muse Code, and fx. You need at least one installed provider or a local model server (such as Ollama or LM Studio) to run agents. See [Supported Providers](/docs/providers/overview).

## How much does Ortres cost?

Ortres is **free and open source** under the MIT License. There is no Ortres subscription or token markup. You bring your own provider subscription or API keys, or run local models for free on your own hardware.

## Can I use my existing Claude Code or Codex subscription?

Yes. Each provider runs on your existing CLI login or API key. Ortres never resells models or replaces your provider billing.

## Will using Ortres put my subscription at risk?

Ortres uses official provider integrations and ACP bindings, and intentionally omits automatic multi-account rotation or pooling so your usage stays within each provider's terms of service.

## Can I run Ortres completely offline with local models?

Yes. Install a local inference server such as Ollama, LM Studio, llama.cpp, vLLM, SGLang, or TensorFold, then use **Use a local model** in Ortres. Turn on **Local models only** to ensure prompts and code stay off cloud providers. See [Local Models](/docs/providers/local-models).

## Does Ortres collect telemetry?

No. All analytics, crash reporting, and tracing have been removed from the codebase. See [Privacy & Network Calls](/docs/reference/privacy-and-network) for the complete list of outbound connections Ortres can initiate.

## How do remote access and the mobile app work?

Your computer stays on and runs the Ortres server. You can connect from a browser or the official T3 Code mobile app ([iOS](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824) / [Android](https://play.google.com/store/apps/details?id=com.t3tools.t3code)) over your local network, Tailscale, SSH, or Ortres Connect. Optional end-to-end encryption protects live remote sessions. See [Remote Access](/docs/remote/remote-access) and [Encrypted Remote Control](/docs/remote/encrypted-remote-control).

## What is the relationship between Ortres and T3 Code?

Ortres is an unofficial, MIT-licensed open-source fork of [T3 Code](https://github.com/pingdotgg/t3code), developed by two K23 students at [Ho Chi Minh City University of Technology and Engineering](https://hcmute.edu.vn/en) (HCMUTE). Ortres is not affiliated with or endorsed by T3 Tools, Inc.

## Where do I download Ortres?

Download the latest Windows installer from [GitHub Releases](https://github.com/SOLLBAI/Ortres/releases/latest), or follow [Installation](/docs/getting-started/installation) for Linux source builds, CLI instructions, and mobile app links.
