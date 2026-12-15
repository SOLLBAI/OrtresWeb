---
title: "Composer & Context"
description: "Write rich Markdown prompts, attach files and images, paste large logs, quote earlier replies, and use voice input."
slug: "features/composer-and-context"
category: "Core Features"
order: 2
---

# Composer & Context

The composer is where you brief an agent. Give it clear instructions, attach relevant files, quote earlier replies, or include reusable skills when a task needs extra context.

## Message size and large pastes

- Messages support up to **120,000 characters**.
- Pasting **32 KiB or more** of text automatically converts it into a text-file attachment so the agent can inspect it without crowding the conversation.
- Smaller pastes also convert to attachments if inserting them would exceed the message limit.
- Press `Cmd+Shift+V` (macOS) or `Ctrl+Shift+V` (Windows/Linux) to keep a large paste editable directly in the composer.

## Markdown formatting

The composer renders Markdown as you type while letting you edit the raw syntax around your cursor (such as `**bold**`, `*italic*`, lists, task lists, quotes, headings, horizontal rules, and fenced code blocks). What you type is what the agent receives.

Prefer plain Markdown without live styling? Turn off **Settings → Chat → Rich text composer**.

- **Enter** sends the message.
- **Shift+Enter** continues a list or quote (or exits when pressed on an empty item).
- **Tab** / **Shift+Tab** nests or un-nests list items and indents lines inside code blocks.

## File, image, and video attachments

Attach up to **100 files** per message:

- **Images:** up to **10 MiB** each (at most **80 MiB** of images per message).
- **Other files (including video):** up to **50 MiB** each, subject to the host environment's upload limit.

Attachments are uploaded as soon as you add them and delivered to the agent on the host machine. Video attachments are passed as file paths to most providers; **Google Antigravity** passes supported videos directly to Gemini models as video.

## Additional context

- **Quote previous replies:** Reference an exact snippet from an earlier agent message to ask follow-up questions or request targeted changes.
- **Skills:** Include reusable instructions so you do not have to repeat project conventions in every prompt.
- **Voice input:** Dictate prompts hands-free when supported on your device.

## Next steps

Control when agents can act on your files and terminal in [Permissions & Safety](/docs/features/permissions-and-safety).
