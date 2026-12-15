---
title: "Privacy & Network Calls"
description: "Every outbound network call Ortres makes—and why there is zero telemetry, analytics, or crash reporting."
slug: "reference/privacy-and-network"
category: "Reference"
order: 1
---

# Privacy & Network Calls

Ortres sends **no product analytics, crash reports, traces, authentication beacons, OTA pings, or background catalog fetches** anywhere. Analytics, crash reporting, and tracing were removed from the source code rather than hidden behind a setting.

Nothing leaves your machine except traffic that you or your configured tools explicitly initiate.

## Exact network calls Ortres can make

- **Provider traffic:** Your prompts, replies, and attached file context go directly to the model providers you configure (Anthropic, OpenAI, Google, local inference servers, and so on), under each provider's own privacy policy.
- **Plan usage checks:** Ortres queries your signed-in Claude Code and Codex accounts to display remaining plan limits—and, if you configure a CLIProxyAPI hub, queries that hub. Organization and account IDs are sent only to Anthropic, OpenAI, or your hub; connected client devices see only a one-way hash used to tell accounts apart.
- **Explicit update or release lookups:** If you explicitly check for a provider CLI update or open the update-track dialog, Ortres queries your configured npm registry.
- **Optional remote access (Ortres Connect & pairing):** When you link machines with Ortres Connect or open a pairing link, traffic routes through the Ortres Connect relay and the `app.t3.codes` pairing page. Both are operated by **T3 Tools, Inc.** (upstream), not by Ortres, under their own privacy policy. Local network, Tailscale, and SSH connections do not use them.
- **Desktop app updates:** Packaged builds from Ortres embed no update feed. Set `ORTRES_DISABLE_AUTO_UPDATE=1` to guarantee auto-update checks stay off even with a custom feed.

## Local-only diagnostics

Process CPU and memory history, server logs, and local crash logs remain on your devices unless you manually copy or share them.

## Running strictly locally

To keep your code and prompts entirely on your own hardware, pair a local inference engine in [Local Models](/docs/providers/local-models) and enable **Local models only**.
