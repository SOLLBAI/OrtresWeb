---
title: "Supported Providers"
description: "See every AI coding harness supported by Ortres and how bring-your-own subscriptions and API keys work."
slug: "providers/overview"
category: "Providers & Models"
order: 1
---

# Supported Providers

Ortres does not lock you into a single AI vendor or resell model tokens. It connects directly to the coding agent harnesses you already have installed—each running on your own subscription, login, or API key.

## How Ortres relates to harnesses

- **Model (LLM):** The underlying AI model that reasons and writes code.
- **Harness:** The agent runtime that gives the model tools (file editing, terminal commands, search) and runs them—such as Claude Code, Codex, or OpenCode.
- **Ortres:** The unified workspace that wraps those harnesses so you can run, compare, and coordinate them in one place.

Because every harness feels consistent inside Ortres, you can switch between providers per thread without relearning a new UI.

## Providers supported out of the box

| Provider | How it connects | Highlights |
| --- | --- | --- |
| **Codex** | Your Codex CLI / OpenAI login | Supports **Auto** permission review and plan usage tracking. |
| **Claude Code** | Your Claude Code CLI / Anthropic login | Supports **Auto** permission review and plan usage tracking. |
| **Cursor** | Cursor integration | Works side by side with other agents; supports **Auto** review. |
| **Grok** | Grok Build integration | Supports **Supervised**, **Auto**, and **Full access** modes. |
| **OpenCode** | OpenCode CLI | Great match for both cloud keys and [local model servers](/docs/providers/local-models). |
| **Google Antigravity** | Antigravity sign-in | Supports **Auto** (when enabled on your account) and native video attachments for Gemini models. |
| **Kiro** | Kiro CLI | Integrated directly into Ortres threads and permissions. |
| **Pi** | Pi CLI | Lightweight harness that pairs cleanly with [local models](/docs/providers/local-models). |
| **Muse Code** | Muse Code CLI | Offers **Supervised** and **Full access** modes. |
| **fx** | fx CLI | Offers **Supervised**, **Auto**, and **Full access** (fx 0.0.14+). |
| **ACP Registry agents** | Official ACP bindings | Extensible support for additional compatible coding agents. |

## Multiple accounts

If you separate work and personal accounts, you can configure separate profiles for supported providers (such as Codex and Claude Code). Ortres intentionally does not include automatic account rotation or pooling so your usage stays within each provider's terms of service.

If you already manage multiple accounts externally through a self-hosted proxy such as CLIProxyAPI, Ortres can display pooled limits in **Usage**.

## Running locally instead of in the cloud

Prefer to keep everything on your own hardware? Read [Local Models](/docs/providers/local-models) to connect Ollama, LM Studio, llama.cpp, vLLM, SGLang, or TensorFold.
