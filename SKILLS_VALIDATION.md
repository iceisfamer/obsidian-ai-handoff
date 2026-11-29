# Article context recovery — 0.4.1

2026-11-28: reproduced the 0.4.0 bug in the real application. A Markdown note was visible, no model request was running, but the focused leaf was outside the editor; the plugin had no article context and disabled both the textarea and translation button.

The fix uses Obsidian's public `getMostRecentLeaf()` to recover the main-area note, and observes file-open/layout changes. `npm run check` passed with 29 tests. Native tests verified automatic recovery after reload without manually attaching a note, real text insertion, a translation-button click through the actual send path (synthetic transport), same-leaf article changes, and a second reload while focused outside the editor. Existing conversation data was restored after fixture testing. In the formal vault, version 0.4.1 automatically recovered the open note and enabled the textarea and translation button; existing data was unchanged. No formal-vault article was submitted to AI for these checks.

# Local Skills validation — 0.4.0

2026-11-28 · macOS / Apple Silicon · Obsidian 1.15.1 · author cybrea.

## Build and automated checks

`npm run check` passed: official Obsidian ESLint rules, TypeScript, 25 offline tests, and the production `main.js` build. Seven added tests cover ordered and deduplicated Skill loading, immediate discovery of new/edited files, nonblocking missing/empty/unreadable files, name/path handling, full raw note context, the translation shortcut, and message badges.

## Native application and real providers

Testing used an isolated synthetic vault and the actual Obsidian plugin, controlled through the official CLI. No personal vault article was sent for testing.

- Codex: clicked the real **全文精翻** button. The answer began with a Chinese H1 on the first physical line and original title, author, and source URL on the second. All paragraphs, three section headings, three list items, the blockquote, numerical facts, and both original image links remained in order. The shortcut preserved the pending draft and quote and did not attach that quote to the translation request.
- Gemini branch (Antigravity CLI): entered `全文翻译这篇文章 @article-translator` in the actual composer and pressed Enter. The same structure/source/image checks passed. This tested the configured CLI model; no model-quality guarantee is implied by the sidebar provider label.
- Added `Skills/article-reviewer.md` while the plugin was running, invoked it in the existing Codex conversation, and received the requested `LOCAL_SKILL_REVIEW_OK` marker without reload.
- Captured the actual send path with an in-memory transport stub: edited rules were reread, the entire unchanged note was resent, resolved mentions were removed, missing mentions continued without a Skill badge, and a normal next turn carried no stale Skill instruction block. The stub responses were removed and the original synthetic conversation restored.
- Edited **Skills 文件夹路径** in the native settings window, verified disk persistence and reload, then successfully loaded a Skill from the custom folder through the actual send path with a stub transport. Restored and reloaded the default folder afterward.
- Visually inspected native sidebar and settings screenshots: shortcut, badges, draft, quote, Send, and the fifth settings field were visible without overlap in the tested dark theme.

The translation fixture is roughly 244 English words, with YAML metadata and two local image syntaxes: `![Garden diagram](Images/garden.svg)` and `![[Images/plot.svg|120]]`. These checks establish request wiring and fixture structure/completeness, not universal translation accuracy. For example, the two providers chose different Chinese renderings of “cherry trees”; terminology still benefits from editorial review. Very long articles remain subject to provider context/output limits. The plugin does not silently truncate input and does not upload image binaries.

## Local installation

The exact user-provided translator Markdown is included under `examples/Skills/article-translator.md` and copied to the local vault's `Skills/article-translator.md`. The installation retains existing conversations, drafts, settings, and client runtime data. The 0.4.0 files are local build artifacts; this task does not publish a GitHub release or submit a Community Plugins listing.

Earlier 0.3.0 coverage is recorded separately in [VALIDATION.md](VALIDATION.md).
