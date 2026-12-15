---
title: "Permissions & Safety"
description: "Choose when agents need your approval to edit files or run commands using Ortres's four permission modes."
slug: "features/permissions-and-safety"
category: "Core Features"
order: 3
---

# Permissions & Safety

Permission modes control when a coding agent must ask for your approval before editing files or running terminal commands.

## Available modes

| Mode | Behavior |
| --- | --- |
| **Supervised** | Requests approval for commands and file changes. |
| **Auto-accept edits** | Approves file edits automatically; other actions can still require approval. |
| **Auto** | Uses the provider's automatic review to approve routine actions and ask about others. |
| **Full access** | Allows commands and edits without approval prompts. |

Permission modes never prevent an agent from asking clarifying questions about your task. Subagent approval requests appear inside the parent thread labeled with the subagent's name.

## Changing the permission mode

- **For the current thread:** Select the mode under the composer (new threads), or open the model picker and choose **Permissions** (existing threads). You can also press `mod+shift+a`.
- **Default for new threads:** Open **Settings → Threads → New threads → Permissions**. Individual projects can override the environment default. The initial default is **Full access**.

## Provider differences

Providers enforce permissions slightly differently:

- **Auto** review is supported on Codex, Claude Code, Cursor, Grok, Antigravity (when enabled on your account), and fx. Providers without an equivalent, such as OpenCode, fall back to asking.
- **Muse Code** offers only **Supervised** and **Full access**.
- **Grok** does not offer **Auto-accept edits**; its file-change approvals include **Allow all edits this session**.
- **fx** does not offer **Auto-accept edits**, and requires fx 0.0.14 or later for **Full access**.
- **ACP Registry agents** run their own tools and follow Ortres's permission mode when answering approval requests.

## Managed policies

On team or shared machines, an administrator can cap the maximum permission mode available via a managed policy. Modes above the cap are clearly marked in the UI.

## Next steps

See how to review agent changes and run commands safely in [Git & Terminal](/docs/features/git-and-terminal).
