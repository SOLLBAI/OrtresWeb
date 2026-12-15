---
title: "Quick Start"
description: "Connect your first provider or local model, open a project, and send your first task in five minutes."
slug: "getting-started/quick-start"
category: "Getting Started"
order: 3
---

# Quick Start

Once Ortres is installed on your machine, you can go from launch to your first agent-assisted change in a few minutes.

## 1. Launch Ortres

Open the **Ortres** desktop app (or run `t3` in your terminal to start the local server and open the web app).

## 2. Connect a provider or local model

You have two options:

- **Use a cloud provider you already pay for:** Sign in with an existing CLI or subscription such as Claude Code, Codex, Cursor, OpenCode, or Antigravity. See [Supported Providers](/docs/providers/overview).
- **Use a local model:** Click **Use a local model** on first run (under **Agents**), in **Settings → Inference**, or from the command palette. Ortres scans for running local servers like Ollama, LM Studio, llama.cpp, vLLM, or SGLang, links an agent, and sets it as your default. See [Local Models](/docs/providers/local-models).

## 3. Open a project folder

Add your local Git repository or workspace folder as a project. Ortres supports both single-repo and multi-repo projects.

## 4. Pick a permission mode

Choose how much autonomy the agent has before sending your prompt:

- Start with **Supervised** if you want to approve every command and file edit.
- Use **Auto-accept edits** or **Auto** to move faster while keeping sensitive actions under review.
- **Full access** lets the agent edit files and run commands without prompting (the initial default for new threads).

You can change the mode per thread at any time from the composer or by pressing `mod+shift+a`. See [Permissions & Safety](/docs/features/permissions-and-safety) for details.

## 5. Send your first task

Type a task in the composer—attach files, paste logs, or quote an earlier reply if the agent needs more context—and press **Enter**.

As the agent works, you can:

- Follow its tool calls and live output in the thread.
- Inspect changes in the built-in diff and source control view.
- Check commands and history in the integrated terminal.

## 6. Try a team (optional)

When a task spans multiple areas (for example, frontend, backend, and tests), create a team in the **My Agents** sidebar with a manager agent and specialist member agents. Message the team directly—the manager splits the task, delegates work, and checks back in when it needs a decision.

## Next steps

- Learn how to organize work in [Teams & Threads](/docs/features/teams-and-threads).
- Connect from another computer or phone with [Remote Access](/docs/remote/remote-access).
