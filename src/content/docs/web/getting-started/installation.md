---
title: "Installation"
description: "Install Ortres on Windows or Linux, run the t3 CLI, or connect from the iOS and Android mobile apps."
slug: "getting-started/installation"
category: "Getting Started"
order: 2
---

# Installation

Ortres runs coding agents on your computer and lets you control them from its desktop, web, or mobile clients. Set up the machine where your agents will work first.

## Requirements

- You need at least one installed, authenticated coding agent provider **or** a running local model server (such as Ollama or LM Studio) before starting a thread.
- You can install and launch Ortres first and configure providers afterwards.

## Desktop app

### Windows

Download the latest `.exe` installer from [GitHub Releases](https://github.com/SOLLBAI/Ortres/releases/latest) and run it. The desktop app bundles the Ortres server, so you do not need to install Node.js or run a separate terminal command.

### Linux

Linux builds are currently built from source. Clone the repository at [github.com/SOLLBAI/Ortres](https://github.com/SOLLBAI/Ortres) and follow the build instructions in the repository README.

## Command line (`t3`)

Once CLI archives are published to [GitHub Releases](https://github.com/SOLLBAI/Ortres/releases), you can install the `t3` command directly. Until archives are available for your platform, the installer exits with a clear message instead of falling back to another product—in that case, use the desktop app above.

**macOS / Linux:**

```bash
curl -fsSL https://raw.githubusercontent.com/SOLLBAI/Ortres/main/scripts/install.sh | sh
```

**Windows (PowerShell):**

```powershell
irm https://raw.githubusercontent.com/SOLLBAI/Ortres/main/scripts/install.ps1 | iex
```

The installer places `t3` in `~/.local/bin`. If that folder is not yet on your `PATH`, the script prints instructions to add it. On Windows, `t3` is immediately available in the same PowerShell session.

To try Ortres once without installing the CLI (requires Node.js):

```bash
npx ortres@latest
```

### Common CLI commands

| Task | Command |
| --- | --- |
| Start the server and open the web app | `t3` |
| Start the server without opening a browser | `t3 serve` |
| Set up remote access on this machine | `t3 up` |
| Keep Ortres running in the background | `t3 service install` |
| Update to the latest release | `t3 update` |
| Reclaim database space | `t3 doctor` |
| Remove the CLI installation | `t3 uninstall` |

Run `t3 help` for the complete command reference.

## Mobile app

Ortres does not publish a separate mobile store app. You can connect to any Ortres server using the official T3 Code mobile app:

- **iOS:** [App Store](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824)
- **Android:** [Google Play](https://play.google.com/store/apps/details?id=com.t3tools.t3code)

Your phone acts as a remote control—your computer does the work and needs to stay powered on. See [Mobile App](/docs/remote/mobile) for pairing instructions.

## Next steps

Follow the [Quick Start](/docs/getting-started/quick-start) guide to connect a provider and run your first task.
