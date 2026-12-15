---
title: "Workflows & MCP"
description: "Chain agents, scripts, schedules, and approvals into durable TypeScript workflows, and connect outside agents via MCP."
slug: "features/workflows-and-mcp"
category: "Core Features"
order: 5
---

# Workflows & MCP

When a job takes more than a single prompt, Ortres lets you automate multi-stage work with **workflows** and connect external tools via **MCP**.

## Workflows (Labs)

A workflow is a TypeScript script that chains agents, plain code, schedules, webhooks, issue/PR events, and questions to you into one durable run that survives server restarts. Each step's result is saved as soon as it succeeds, so restarts resume where the run left off.

Use a **scheduled task** for a single prompt on a timer or webhook. Use a **workflow** when work has multiple stages—such as triage, fix, human approval, and release.

### Enable workflows

Workflows are a Labs feature and are off by default. Turn on **Settings → Labs → Workflows** for the server that runs them. (On a headless server, set `"workflowsEnabled": true` in `userdata/settings.json` inside `~/.ortres`.)

### Example workflow

Save a TypeScript file in `~/.ortres/workflows/`, for example `~/.ortres/workflows/release.ts`. The server watches this folder and reloads changes without restarting.

```ts
const { workflow, step, ask, stop, title } = T3;

export default workflow(
  "release",
  { version: 1, payload: Schema.Struct({ name: Schema.String }) },
  Effect.fn(function* (payload) {
    yield* title(`Release ${payload.name}`);
    const notes = yield* step("notes", { returns: Schema.String }, Effect.succeed("3 fixes"));
    const answer = yield* ask("ship", {
      title: `Ship ${payload.name}? ${notes}`,
      choices: ["Ship", "Hold"],
    });
    if (Option.isNone(answer) || answer.value.choice !== "Ship") {
      return yield* stop("held back");
    }
    return { shipped: payload.name };
  }),
);
```

Start and inspect runs from the CLI:

```sh
t3 workflow start release --input '{"name":"v1.4"}' --key v1.4
t3 workflow list
t3 workflow show <run>
```

Answer workflow questions directly inside the Ortres app.

## Outside agents (MCP)

Ortres exposes capabilities over **MCP** (Model Context Protocol) so authorized outside agents and tools can interact with your projects and threads through documented service methods.

## Next steps

Control your Ortres machine from anywhere with [Remote Access](/docs/remote/remote-access).
