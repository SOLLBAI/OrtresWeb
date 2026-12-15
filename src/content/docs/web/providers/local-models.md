---
title: "Local Models"
description: "Auto-discover and run agents on Ollama, LM Studio, llama.cpp, vLLM, SGLang, or TensorFold on your own hardware."
slug: "providers/local-models"
category: "Providers & Models"
order: 2
---

# Local Models

Ortres is built to work with models running on your own hardware—including **Ollama**, **LM Studio**, **llama.cpp** (`llama-server`), **vLLM**, **SGLang**, **TensorFold**, **oMLX**, **Osaurus**, and **Locals**, or any server that speaks the OpenAI or Anthropic API.

Ortres does not run inference itself. A provider such as Pi or OpenCode talks to your inference server, and Ortres orchestrates that provider. Note that `localhost` always means the machine running the Ortres server, even when you connect from a phone or another computer.

## One-step setup with "Use a local model"

The fastest way to get started is **Use a local model**, available in:

- First-run onboarding under **Agents**
- **Settings → Inference**
- The model picker
- The command palette

Ortres scans the environment's machine for running inference servers on standard ports (and on Linux and macOS, every port the machine listens on) as well as any hosts you previously registered. Pick a model and an agent—Ortres registers the server, links the agent, and sets that model as the default for new threads. Running it again reuses your existing setup.

Ortres never sends a saved API key during discovery. Servers that require authentication appear as **Needs an API key** so you can add them manually below.

## Register servers manually

Open **Settings → Inference** and click **Add server** to configure:

- **Base URL** — for example `http://localhost:11434/v1`
- **Name** — optional display label
- **API key** — if your server requires one
- **Max concurrent requests** — optional limit for request queueing per server

After adding a server, Ortres checks readiness, lists available models with their context windows, and displays live load (running and queued requests) for engines that report it—including TensorFold, vLLM, llama.cpp, and oMLX. Click **Refresh** at any time to re-check.

## Share servers across connected machines

Each machine maintains its own server list because `localhost` refers to a different computer on each host. If you registered a GPU server on one connected machine (for example over SSH), select that machine at the top of **Settings → Inference** and click **Add here** next to the server. Ortres automatically replaces `localhost` with the remote host's name. API keys are never copied between machines, so re-enter a key if the server requires one.

## Queueing, runaway protection, and offline mode

When multiple threads share a single local GPU, Ortres queues requests per server so concurrent jobs do not overwhelm it, and stops runaway replies before they waste compute. Turn on **Local models only** to keep your code and prompts off cloud providers.

## Next steps

- Learn how to approve or automate local agent actions in [Permissions & Safety](/docs/features/permissions-and-safety).
- Review everything Ortres sends over the network in [Privacy & Network Calls](/docs/reference/privacy-and-network).
