---
title: "Remote Access"
description: "Connect a browser, laptop, or phone to Ortres running on your workstation over LAN, Tailscale, SSH, or Ortres Connect."
slug: "remote/remote-access"
category: "Remote & Mobile"
order: 1
---

# Remote Access

Your coding agents run wherever the Ortres host runs—your desktop, a workstation, or a VPS. You can connect to that host from a browser, another desktop app, or your phone. The host machine must stay powered on and reachable while you work.

## Connection options

| Method | Best for | External relay used? |
| --- | --- | --- |
| **Local network (LAN)** | Devices on the same Wi-Fi or office network | No |
| **Tailscale / SSH** | Private remote access across networks you control | No |
| **Ortres Connect** | Easy remote access without configuring router forwarding | Yes (upstream relay run by T3 Tools, Inc.) |

## Set up Ortres Connect

### From the desktop app

1. On the host machine, open **Settings → Sharing & access**.
2. Sign in and enable **Ortres Connect** for that environment.
3. Keep the desktop app open (closing its last window stops the bundled local server).
4. On your other device, sign in to the same account and select the host.

### From the command line

Run:

```bash
t3 up
```

The interactive setup lets you choose **Ortres Connect**, **local network**, or **both**, and installs Ortres as a background service (`t3 service install`) so it stays reachable after you close your terminal. Run `t3 connect` as a shortcut for `t3 up --connect`, and `t3 status` to check connection state.

## Approve new devices

By default, any device signed in to your Ortres Connect account can access a linked host. To require explicit approval before a new device connects:

1. Open **Settings → Sharing & access** on the host.
2. Turn on **Require approval for new devices**.

When a new device attempts to connect, it displays a short verification code (for example `K7QM-2XFD`) until you approve it from an already-trusted device.

## Next steps

- Pair your phone in [Mobile App](/docs/remote/mobile).
- Add end-to-end encryption or restrict transports in [Encrypted Remote Control](/docs/remote/encrypted-remote-control).
