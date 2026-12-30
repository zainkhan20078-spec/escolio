# Escolio development

For people building or changing Escolio. Students should read the [user manual](MANUAL.md). Interface rules are in [DESIGN.md](DESIGN.md) and pull request steps in [CONTRIBUTING.md](../CONTRIBUTING.md).

Contents: [setup](#setup), [build](#build), [Google OAuth](#google-oauth), [permissions](#permissions), [storage identifiers](#storage-identifiers), [testing](#testing), [release](#release).

## Setup

You need Node.js 22.13 or newer to build, 22.22.2 or newer to run the tests, npm and Chrome 120 or newer.

```bash
npm install
npm run dev     # panel UI in a normal browser tab; extension APIs are unavailable
npm run build   # extension in dist/
```

Load `dist/` from `chrome://extensions` with **Developer mode** on. On Windows keep the path short (under 260 characters including file names).

## Build

`npm run build` does three things:

1. `prebuild` runs `copy:ocr` (`scripts/copy-ocr-assets.mjs`), which copies the Tesseract worker, engine and Spanish and English language data from `node_modules` into `public/ocr/`. That folder is not committed. Extensions may not load code from other sites, so these have to ship with the build. `npm run dev` runs the same copy first.
2. The first Vite pass builds the panel and the service worker as ES modules.
3. The second pass (`vite.content.config.ts`) bundles the content script into a single classic script. Chrome runs content scripts as classic scripts, where `import` is a syntax error.

## Google OAuth

Drive and Docs features use `chrome.identity`, and an OAuth client is tied to one extension ID.

1. Load the built extension and copy its ID from `chrome://extensions`.
2. In Google Cloud Console, enable the Google Drive API and Google Docs API.
3. Configure the OAuth consent screen, and add yourself as a test user while it is in testing.
4. Create an OAuth client of type **Chrome Extension** with that ID.
5. Put the client ID in `oauth2.client_id` in `public/manifest.json`, rebuild and reload.

Scopes: `documents`, `drive.file` and `drive.readonly`. The last is a restricted scope, which Google reviews before public release. The ID of an unpacked extension depends on its folder, so moving the folder changes it.

## Permissions

Declared in `public/manifest.json`.

| Permission | Why it is needed |
| --- | --- |
| `<all_urls>` | The content script runs on every page. It watches for CAPTCHA boxes, reads and acts on the page on request, and the host access also covers screen capture and providers the user adds. |
| `storage` | Settings, encrypted keys and sync bookkeeping |
| `sidePanel` | The notebook itself |
| `activeTab`, `tabs` | Finding the current tab to read, capture or act on |
| `identity` | Google sign-in |
| `alarms` | Retrying a sync that failed |
| `notifications` | CAPTCHA alerts |
| `https://www.googleapis.com/*`, `https://docs.googleapis.com/*` | Drive and Docs requests |

The content security policy includes `'wasm-unsafe-eval'` for text recognition. The command `screen-capture-read` suggests Alt+S.

## Storage identifiers

Some identifiers keep their names from before the extension was renamed. Changing them would orphan existing data.

| Identifier | Where | Holds |
| --- | --- | --- |
| `studyExtensionDB` | IndexedDB | Notebooks, notes, providers, keys, sync queue |
| `aiKeyPoolMasterKeyV1` | `chrome.storage.local` | Encryption key |
| `googleDriveFolderId`, `notebookDocMap` | `chrome.storage.local` | Drive folder and Doc for each notebook |
| `backgroundPendingSyncQueue` | `chrome.storage.local` | Syncs to retry |
| `bachillerato-sync-flush` | `chrome.alarms` | Retry timer, every minute |
| `escolio:save-journal` | `localStorage` | Text not yet written when the panel closed |
| `2bach-study-extension` | Backup files | Source marker checked on import |
| `Bachillerato Notes <year>` | Google Drive | Folder for synced Docs |

## Testing

```bash
npm run typecheck
npm run lint
npm test              # Vitest; needs Node.js 22.22.2 or newer
npm run test:coverage
npm run format        # Prettier over src/
```

Run the first three before loading a change. CI also runs `npm audit --audit-level=moderate`, a syntax check of `scripts/validate-production.mjs` and `npm run build`.

Google sync has not been verified against a real account by the maintainers' automated checks.

## Release

Build, then run `npm run validate:production` to check the build. Work through [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md), which also covers the manual tests and the publisher setup that the repository cannot check.
