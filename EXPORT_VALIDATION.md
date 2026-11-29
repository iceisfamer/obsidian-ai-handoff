# Answer export validation — 0.5.0

2026-11-28 · macOS Apple Silicon · Obsidian 1.15.1 · cybrea.

## Implemented behavior

- Completed answers support text selection, Markdown copy, save as a vault note, and save as a Google Doc. Incomplete/error/stopped answers do not expose export actions.
- Vault saves preserve the exact answer Markdown in the source note's folder, retaining relative image links. Existing filenames are never overwritten. Later clicks open the saved file for editing; edits are preserved. Export references follow file renames.
- Google first-use setup imports the user's Desktop OAuth client JSON and opens a PKCE/state-protected loopback authorization flow. It requests only `drive.file`; client credentials and tokens use Obsidian SecretStorage, separately from conversation data.
- DOCX conversion handles headings, lists, blockquotes, emphasis, links, tables, code, standard Markdown images, and Obsidian image embeds. Supported raster images are embedded; unavailable/unsupported images retain a textual link with a completion notice. SVGs remain links. Maximum export size is 25 MB; remote image requests time out after 20 seconds and Google requests after 90 seconds.
- Google Drive resumable upload converts DOCX into a native editable Google Doc. The message ID is recorded in appProperties and checked before creation on retry. Returned document links are retained on the answer. No background upload occurs just by opening the sidebar.

## Evidence and boundaries

- 36 offline checks pass, including note collision/race handling, full text preservation, DOCX XML/image inspection, actual local HTTP OAuth callbacks with a mocked token service, cancellation, token refresh, export ID reuse, failed uploads, rejected foreign upload endpoints, and answer action rendering.
- Native Obsidian testing found the previous answer body's computed `user-select` was `none`; it is now `text`. The native Copy click handed the exact Markdown to a captured clipboard API (the user's system clipboard was not replaced).
- In the synthetic vault, clicked Save to Obsidian, read back identical Markdown, edited the new note in source mode, and clicked again. The edited note was preserved, the source unchanged, and only one saved file existed.
- The real first-use Google modal displayed four setup steps and the JSON file picker. No document was uploaded without connection.
- Exercised the native Google export button with a synthetic upload adapter. The DOCX contained complete text and two embedded images. Repeat click reused the saved link. This is local transport verification, not a live Google upload.
- Runtime dependency audit against the npm registry reported zero vulnerabilities.

## Live Google verification — 2026-11-29

- Configured a Desktop OAuth client and Drive API, imported the JSON through the native file picker, and completed Google consent. The installed plugin confirmed a persisted refresh token.
- Found that the original five-minute login timeout closed the loopback listener while the user was locating the browser page. Extended the timeout to 15 minutes, clarified the waiting/expiration messages, rebuilt and installed the fix. TypeScript, all four OAuth/export transport tests, and bundling passed.
- Clicked the actual Save to Google Docs button in the installed plugin using synthetic content. Google returned a native editable document; the UI confirmed Saved to Drive and Private to only me.
- Downloaded the resulting cloud document and inspected its DOCX: complete text and end marker, one table, and two image placements survived conversion. A browser edit was saved to Drive and confirmed in that download.
- Repeated the answer's export action; it opened the existing document. A Drive query found exactly one document for the export ID.
- Forced refresh-token renewal succeeded. Two earlier renewal attempts encountered transient connection-closed errors; this check does not guarantee uninterrupted network availability.
- Only synthetic test content was uploaded. Existing personal notes and conversations were preserved. Google authorization remains in Obsidian SecretStorage; no credentials are included in release packages.
