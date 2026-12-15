---
title: "Teams & Threads"
description: "Create and run AI agent teams with a manager, route messages with @mentions, monitor tasks and approvals, configure workflows and git worktrees, and organize threads."
slug: "features/teams-and-threads"
category: "Core Features"
order: 1
---

# Teams & Threads

Ortres organizes work around **threads** (focused conversations with a coding agent) and **teams** (groups of agents you lead, coordinated by one AI **Manager** and one or more specialist **Members**).

## Creating a team

Open **My Agents** in the sidebar and click **Create team**:

1. **Name and describe the team.** Enter a **Team name**, choose a **Team color**, and optionally add a short description (*What is this team for?*).
2. **Add members.** You are always the team leader (**You**). Under **Members**, pick existing agents from your workspace or add new harness members—each member can use its own provider and model (for example, Claude Code for planning, Codex for implementation, or a local model for fast checks).
3. **Choose one AI manager.** Select the radio button next to one AI member to make it the **Manager**. A manager is required: it receives your team messages and hands work to the other members.
4. **Configure each member.** Click **Edit** on any member to set its **role**, **provider/model**, **skills**, and **MCP servers** before creating the team.
5. **Tune defaults (optional).** Expand **Advanced settings** to adjust decision policy, access level, pacing, recovery when a member stops, and git worktrees. Then click **Create team**.

## How team chat works

Team chat behaves like a group chat instead of a single linear prompt:

- **Plain messages go to the Manager.** When you send a normal message without tagging anyone, the Manager receives it, breaks the work into focused tasks, and delegates them to the right members.
- **`@mention` a member to talk directly.** Type `@` followed by a member's name (for example, `@Backend` or `@Reviewer`) to route that message directly to that member. Mentions appear as tags in the chat, and Ortres strips the leading `@name` before delivering the prompt so the member reads just your request.
- **Built-in Manager rules.** Every team manager follows fixed rules out of the box:
  - Receives your team messages and delegates work with a task block.
  - Talks to members like a group chat; members talk to each other only along workflow links.
  - Never claims to have handed out work it did not send, and does not redo work it delegated.
  - Skips greetings, thanks, and status pings so only real results reach the chat.
  - Batches questions that need you into one message, with a recommendation.
- **Project and Access controls.** Under the composer, you can switch the team's active **project** and change **Access** for every member following the team default. Choosing **Full access** asks for confirmation first, and any member that is currently working switches after its current turn.
- **Message batching (`Reply after your last message`).** When a reply delay is set, you can send several messages in a row and Ortres bundles them into one turn for the team. While waiting, you can click **Send now** or **Unsend** a queued message.

## Monitoring tasks, approvals, and live runs

- **Live controls:** From the team chat bar, you can open any running member's live session to watch it think and work, **Pause** a member (a paused member takes no queued work or hand-offs), **Stop** an individual member or the manager without stopping workers it already delegated to, or click **Stop all**. If a run is interrupted, you can **Continue** or **Dismiss** it.
- **Tasks panel:** Tracks every task the manager handed out, grouped into **In progress**, **Waiting** (queue order), **Stopped**, **Failed**, and **Done**, along with each member's answer once finished.
- **Plans and workflow approvals (`Waiting for your approval`):** When **Require my approval** is enabled, the manager's **Task plan** or **Workflow** proposals pause for your review—showing diffs for **System prompt changes** and **Link changes**—until you click **Approve** or **Reject**.
- **Tool and permission approvals:** Approval requests from running members appear directly in the conversation labeled with the member's name, so you can approve or reject them without switching threads.

## Team overview: Members, Workflow, and Settings

Open the team overview to manage the team across three tabs: **Members**, **Workflow**, and **Settings**.

### Members

- Add new members or edit any existing agent's role, model, skills, and MCP servers.
- Promote another member with **Make manager**.
- Use **Remove from team** to detach a member (the agent remains in your workspace as a standalone agent). If the team is currently working, stop it first; if removing the current manager, assign the manager role to another member first.
- Dissolving a team removes the team grouping while keeping its agents as standalone specialists.

### Workflow

The **Workflow** tab provides a drag-and-drop designer to connect team members with four link types:

- **Delegation** — who can hand work to whom.
- **Dependency** — tasks that wait on another member's step.
- **Communication** — members allowed to message each other.
- **Result** — where completed outputs are routed back.

If a member replies in chat with a `mermaid` workflow code block, Ortres lets you apply it directly to the team's workflow canvas.

### Manager settings

| Group | Options & defaults |
| --- | --- |
| **Decisions** | **Decide and report**, **Ask when unsure** (default), or **Ask me first**; plus **Require my approval** (off by default) so task plans and workflows wait for you before being applied. |
| **Access** | Set **Team default access** and apply it to all members following the team default. Members with their own access setting keep it. |
| **Pace** | **Reply after your last message** (batch rapid messages), **Rounds** (handoff limit per message: `3`, `6` default, or `10`), **Wake the manager after a member replies** (`Right away` default, `15 sec`, `30 sec`, or `60 sec`), and **Wake the manager for queued tasks** (*Only for problems and the end*, *Also for reviews and a low queue* default, or *For every reply*). |
| **When a member stops** | Runs in order: **Tell it to continue** (`Off` default, or `1`–`5` times), move it to **Backup models** in priority order, then **Take over when a member stops** (on by default — the manager finishes the work with someone else). |
| **Code** | **Each member works in its own git worktree** (off by default: members share the project folder and get a worktree only when two edit files at once or the manager requests one, on Git projects) and **New session for each handed-out task** (off by default: reuses a member's session and compacts/restarts it when long; turn on for a clean session per task). |

## Working with threads

- **One provider per thread (or switch as needed):** Run different harnesses side by side in the same project—for example, one thread using Claude Code and another using Codex or a local model.
- **Git worktrees:** Isolate parallel threads in separate worktrees so agents can work on different tasks at the same time without overwriting each other's files.
- **Sidebar organization:** Group, pin, and filter threads by project or status to keep long-running work easy to follow.

## Multi-repo projects

If your workspace spans more than one Git repository (for example, a backend repo, a frontend repo, and a shared library), Ortres supports multi-repo projects so agents can reference and edit across repositories within the same project context.

## Next steps

- Learn how to attach files, code, and context in [Composer & Context](/docs/features/composer-and-context).
- Configure how much autonomy each thread and team gets in [Permissions & Safety](/docs/features/permissions-and-safety).
- Review diffs, branches, and worktrees in [Git & Terminal](/docs/features/git-and-terminal).
- Automate multi-stage pipelines with [Workflows & MCP](/docs/features/workflows-and-mcp).
