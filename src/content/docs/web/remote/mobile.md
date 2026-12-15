---
title: "Mobile App"
description: "Control your Ortres desktop or server remotely from iOS and Android using the official T3 Code mobile app."
slug: "remote/mobile"
category: "Remote & Mobile"
order: 2
---

# Mobile App

Ortres works from your phone or tablet as a remote control for your computer. All agent execution, files, and local models stay on your host machine—your phone simply connects to it.

## Download the app

Ortres does not publish a separate mobile app to the app stores. Install the official **T3 Code** mobile app, which connects directly to Ortres servers:

- **iOS (App Store):** [Download T3 Code](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824)
- **Android (Google Play):** [Download T3 Code](https://play.google.com/store/apps/details?id=com.t3tools.t3code)

## Pair your phone with Ortres

You can connect using either method:

1. **Ortres Connect:** Enable Ortres Connect on your host (**Settings → Sharing & access** or `t3 up`), then sign in to the same account in the mobile app and pick your machine.
2. **Pairing link or QR code:** On the host, open **Settings → Sharing & access** and click **Create link** to generate a pairing link and QR code. Scan the QR code from the mobile app to connect.

## Notifications

Enable mobile notifications to get alerted when an agent finishes a turn, needs approval for a command or edit, or asks a question while you are away from your desk.

## Keep your host awake

Because your phone is a remote client, closing the desktop app or putting your host computer to sleep pauses remote access. For always-on access from a server or workstation, install the CLI background service with `t3 service install`.

## Next steps

Protect your remote sessions with [Encrypted Remote Control](/docs/remote/encrypted-remote-control).
