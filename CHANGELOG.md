# Changelog

## 0.5.0 — Skills and answer export — 2026-11-29

- Enable text selection and add complete-answer Markdown copy.
- Save answers as editable sibling notes without overwriting originals; retain saved locations and user edits.
- Add Google Docs onboarding, user-owned Desktop OAuth with PKCE/drive.file, SecretStorage credentials, DOCX conversion, and resumable Drive upload.
- Preserve supported images in cloud exports and disclose unavailable images as links.
- Keep Gemini as the startup default; include local Skills and article-context recovery from the local 0.4.x builds.
- Verify real Google conversion, complete text, tables, two image placements, cloud editing, refresh-token renewal, and repeated-click reuse.
- Extend the OAuth waiting window from five to 15 minutes and explain how to restart an expired login.

## 0.4.1 — article context recovery fix — 2026-11-28

- Recover the most recent main-area Markdown note when the sidebar has focus during startup or plugin reload.
- Follow same-leaf file changes and delayed layout restoration, and clear context when the tracked note closes.
- Explain a missing note in the composer instead of showing only disabled controls.
- Add four offline regressions and native reload, typing, shortcut, and article-switch verification.

## 0.4.0 — local Skills build — 2026-11-28

- Resolve `@name` against vault Markdown Skills on every send, with configurable folder and nonblocking missing-file notices.
- Prepend full Skill instructions and resend the exact note, including frontmatter and image links, for both providers.
- Add the full-translation shortcut and successful Skill badges; preserve pending drafts and quotes on shortcut sends.
- Include an Article Translator example and seven new offline checks. Conversation schema remains version 2.

## 0.3.0 — macOS public beta — 2026-11-24

- Package the full-note sidebar discussion workflow for public testing on macOS.
- Keep full-note context, automatic removable selection quotes, streaming output, per-note/backend history, and follow-up conversations from 0.2.0.
- Validate untrusted client event fields; reject empty or incomplete Codex replies instead of reporting success.
- Register selection listeners on each note's owning document, including detached windows.
- Use searchable Obsidian setting definitions and handle save errors on unload.
- Add an unsupported-platform notice, MIT license, English/Chinese installation guides, privacy disclosures, offline CI, and allowlisted release packaging.
- Raise the declared minimum Obsidian version to the tested 1.15.1. Conversation data format remains version 2.

## 0.2.0 — local test release

- Native sidebar discussions with Codex and Gemini through Antigravity CLI.
- Full article context, selected-text quotes, continuous follow-up, streaming, stop, and conversation restoration.
- Separate conversations by note and provider; preserve drafts when selecting text.

## 0.1.0 — local prototype

- Initial manual handoff prototype, superseded by the native sidebar workflow.
