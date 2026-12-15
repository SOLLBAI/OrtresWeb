---
title: "Encrypted Remote Control"
description: "Restrict remote connections to private transports or enable optional end-to-end encryption for live Ortres sessions."
slug: "remote/encrypted-remote-control"
category: "Remote & Mobile"
order: 3
---

# Encrypted Remote Control

When you control Ortres from another device, prompts, file snippets, and agent output travel over the network. Two optional settings in **Settings → Sharing & access** protect that traffic. Both are off by default so existing setups and the mobile app continue to work out of the box.

## Private transports only

Turn on **Private transports only** to refuse any remote connection that does not arrive over:

- This machine (`localhost`)
- **Tailscale**
- **SSH**

Tunnels (Cloudflare, Ortres Connect), public proxies, and plain LAN addresses are rejected. Connections that are already open remain connected until closed.

## End-to-end encryption (E2EE)

**End-to-end encryption** encrypts the live session itself so a relay, tunnel, or untrusted network only sees opaque data. Each client also pins the host's identity key, preventing man-in-the-middle impersonation.

### Turn it on

1. On the host, open **Settings → Sharing & access** and switch on **End-to-end encryption**. Note the host fingerprint (for example `AB12-CD34-EF56-7890`).
2. Still on the host, click **Create link** and re-pair each device using that link or QR code. Links generated while E2EE is enabled carry the host's key.
3. Connect as usual. Devices with the saved key encrypt the entire live session and refuse any host presenting a different key.

### Important notes

- **Re-pair existing devices:** Devices paired before enabling E2EE remain unencrypted until you pair them again with **Create link**.
- **Use Create link:** Links from `t3 pair` and headless startup URLs do not carry the host key yet, so devices paired that way are not end-to-end encrypted.
- **Fail-closed identity check:** A device with a saved key never falls back to unencrypted mode. If it reports *identity changed*, re-pair only if you expected the key to change (for example after reinstalling the host).
- **Turning it off:** Devices that saved the key will stop connecting until you re-pair them.
- **Require E2EE for all devices:** Set `"e2eeMode": "require"` in the host's `settings.json` to reject unencrypted clients. (Note: the official mobile app cannot connect in this mode.)
- **File and image transfers:** Only the live session is E2EE. File and image uploads/downloads rely on the underlying transport—combine with **Private transports only** if you require strict transport security for attachments.

## Which setting should I choose?

| Scenario | Recommended setting |
| --- | --- |
| Home or office Wi-Fi only | Default settings or **Private transports only** (via Tailscale/SSH) |
| Remote access over Tailscale or SSH | **Private transports only** |
| Remote access through Ortres Connect or a tunnel | **End-to-end encryption** (pair via **Create link**) |
| Strictest privacy for both live chat and file transfers | **Private transports only** + **End-to-end encryption** |
