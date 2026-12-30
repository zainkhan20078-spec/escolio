# Escolio guide

The first part is for students using Escolio. The second, [developer setup](#developer-setup), is for building it.

Contents: [notebooks and subjects](#notebooks-and-subjects), [writing maths](#writing-maths), [templates](#templates), [notes](#notes), [files](#files), [search](#search), [AI key](#ai-key), [browser agent](#browser-agent), [Google Docs sync](#google-docs-sync), [backup](#backup), [shortcuts](#shortcuts), [other tools](#other-tools).

## Opening Escolio

Click the toolbar button to open the side panel. In a narrow panel, the bar at the top switches between **Notes**, **Search**, **Progress** and **Help**, and the notebook name opens the list of notebooks. In a wide window the same things sit in a bar on the left. The extension's options page shows the wide layout in a full tab.

Notes are saved on your device as you type.

## Notebooks and subjects

Make a notebook with the **+** beside Notebooks. Each starts with Math, Physics, Lengua and AI Assistant. The menu beside a notebook or subject renames, reorders or removes it.

- **Add subject** creates a page of your own, written as plain text.
- **Archive subject** hides a subject and keeps its notes. Restore it, or delete it for good, from **Archived subjects**.
- Turning a subject off in notebook settings archives it.
- Deleting a notebook removes its notes from this device and cannot be undone.

**Progress** shows the word count of every subject and the state of Google Docs sync. Choose a subject to open it.

## Writing maths

Math and Physics pages hold note lines and equations. Press on the empty part of the page to continue writing.

![A maths page with worked equations](media/editor.png)

Add a structure from the strip above the page (fraction, power, root, subscript, parentheses, vector, derivative, limit, integral), or insert a template. Each structure has fields:

| Key | What it does |
| --- | --- |
| Tab, Shift+Tab | Next or previous field |
| Arrow keys | Move to the neighbouring field |
| Enter | Next field; after the last one, a new note line |
| Shift+Enter | New note line under the equation |
| Ctrl+M | From a note line, add an equation below |
| Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y | Undo and redo |

You can also type a command in an empty equation and press Space: `\frac`, `\der`, `\vec`, `\lim`, `\pow`, `\sub`, `\sqrt`, `\paren`, and on Physics pages `\int`.

A matrix is written as `[a b; c d]` and a determinant as `|a b; c d|`.

The buttons beside an equation copy or delete it. **Copy all**, in the page menu, copies the whole page as text. **Preview** shows the finished page.

![The same page in Preview](media/preview.png)

Physics pages also offer unit and symbol buttons. In a physics note line, `\ohm`, `\mps`, `\si` and `\int` followed by Space write Ω, m/s, an SI placeholder and ∫.

## Templates

Choose **Templates** and search by name or topic. The new equation goes after the line you were on, with letters in place of values for you to overwrite.

- Maths: algebra (equations, matrices, determinants, systems), calculus (limit, derivative, integral, tangent), functions, trigonometry, analytic geometry and probability.
- Physics: mechanics, fields, electromagnetism, circuits, waves and optics, and modern physics.

Syllabuses differ between autonomous communities, so check formulas and notation against your own.

## Notes

Lengua and your own subjects are plain writing pages. Lengua has buttons for á, é, ñ, ¿ and ¡, spelling checked in Spanish, and commands followed by Space: `\a` `\e` `\i` `\o` `\u` `\n` `\dia` (ü) `\abrirpreg` `\abrirexcl`.

## Files

**Import study material** in the page menu adds the text of files to your notebook. **Add files** in Search uses them as context for one question. Accepted: PDF, DOCX, TXT, MD, PNG, JPG and ZIP. A PDF made of scanned pages has no text to extract; add the pages as images instead.

Files are processed on your computer. Images are read by text recognition that ships with the extension, in Spanish and English, so it works offline. Check the result: handwriting and formulas are often misread.

Limits: 50 files and 100 MB per batch, 50 MB per file, and for archives 500 entries, 25 MB per entry and 100 MB unpacked.

**Read the screen** (Alt+S, or **Screen** in Search) captures the visible tab and runs the same text recognition. Alt+S adds the text to the notebook's AI Assistant notes.

## Search

![Search results across notebooks](media/search.png)

Typing in Search lists matching passages from all your notebooks without sending anything. You can then:

- **Ask** your AI provider, with the matching passages and anything you added below as context.
- **Drive**: search your Google Drive. Google asks you to sign in the first time.
- **This page**: include the text of the page in your current tab. Chrome's own pages cannot be read.
- **Screen**: include the text visible on screen.
- **Add files**: include files.
- **Web**: open a Google results tab for the words you typed. Open a result and press **This page** to use it in a question.

## AI key

1. Create a key on your provider's website. Gemini, Groq and OpenRouter are already listed.
2. Choose **AI key** at the bottom of the left bar (in the side panel, the menu at the top right), pick the provider and paste the key.
3. Ask from Search, or from a notebook's **AI Assistant** subject, where the answer is added to your notes and the notebook's Math, Physics and Lengua pages are sent as context.

To use another service, open **Add another provider** in an AI Assistant subject and enter a name, the base URL (HTTPS, often ending in `/v1`), one or more model names and then its key. The first model name is used. This is also the way to use a newer model if a built-in one is retired.

Keys are encrypted before they are stored, with a key kept in the same browser profile. They are not protected from someone who can use that profile. Requests go from your browser straight to the provider.

## Browser agent

In an AI Assistant subject, open **Browser agent**, describe a goal and run it. It clicks, types and scrolls on the page in your current tab, for at most eight steps. It needs a Gemini key.

- **Watch mode** (default) outlines the target and asks before each action.
- **Auto mode** asks only before actions whose labels look destructive, such as delete or buy. That check is a word match and can miss things, so do not use auto mode where a wrong click matters.

It types one character at a time with irregular pauses, occasionally typing a wrong letter and correcting it, and moves and scrolls in small steps.

On every page, whether or not the agent is running, Escolio looks for CAPTCHA boxes (reCAPTCHA, hCaptcha, Turnstile and generic ones). When one appears it outlines it, brings the tab to the front and shows a notification. Solving it is up to you.

## Google Docs sync

This needs a build with your own [OAuth client](#google-oauth).

**Connecting.** Choose **Connect Google Docs** at the bottom of the left bar (in the side panel, open the list of notebooks) and accept Google's request. Until then the status reads "Saved on this device". If a sync later fails, the button reads **Reconnect Google Docs**.

**What it does.** After you edit a notebook, Escolio writes it to a Google Doc with the same name, inside a Drive folder called "Bachillerato Notes" followed by the year. Each subject with notes gets its own section, including subjects you added and archived ones, with equations as plain text.

**The Doc is a mirror, not a second place to write.** Every sync replaces the whole body of the Doc with your notebook. Anything you typed or formatted in the Doc is lost, and if you delete all your notes the Doc is emptied too. Keep separate work in a separate document.

If a sync fails or you are offline, changes stay on your device and are retried. Deleting a notebook does not delete its Doc.

**Commands.** In an AI Assistant subject, **Ask and write to Docs** follows wording such as "add this to the Thermodynamics section" or "put this in a new doc called 'Waves'", and can highlight what it judges important. Without a document name it writes to one called "Current Notebook". "Overwrite" or "from scratch" replaces the Doc's contents. Asking for "human speed" or "typewriter" inserts the text sentence by sentence with short pauses, and asking for "dyslexia typos" adds the practice mistakes described below.

## Backup

Choose **Backup** (in the side panel, the menu at the top right) and **Export backup**. The file holds your notebooks and encrypted key records, so keep it private.

**Import backup** replaces everything you have now and drops changes still waiting to sync; edit a notebook afterwards to sync it again. In another browser profile, enter your API keys again.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl+Shift+H | Help |
| Alt+N | New notebook |
| Ctrl+Shift+E | Export backup |
| Ctrl+Shift+I | Import backup |
| Ctrl+, | Notebook settings |
| Alt+S | Read the screen |

Editor keys are listed under [writing maths](#writing-maths).

## Other tools

**Practice tools**, in the page menu, rewrites the notebook's Google Doc with deliberate spelling mistakes chosen by a built-in pattern list, skipping formulas, links, numbers and accented words. A clean copy is stored on your device first, and **Restore clean notes** writes it back. The next sync also overwrites the mistakes.

## Developer setup

### Requirements

Node.js 22.13 or newer to build, 22.22.2 or newer to run the tests, npm and Chrome 120 or newer.

```bash
npm install
npm run dev     # panel UI in a normal browser tab; extension APIs are unavailable
npm run build   # extension in dist/
```

Load `dist/` from `chrome://extensions` with **Developer mode** on. On Windows keep the path short (under 260 characters including file names).

### Build

`npm run build` does three things:

1. `prebuild` runs `copy:ocr` (`scripts/copy-ocr-assets.mjs`), which copies the Tesseract worker, engine and language data from `node_modules` into `public/ocr/`. That folder is not committed. Extensions may not load code from other sites, so these have to ship with the build.
2. The first Vite pass builds the panel and the service worker as ES modules.
3. The second pass (`vite.content.config.ts`) bundles the content script into a single classic script. Chrome runs content scripts as classic scripts, where `import` is a syntax error.

Run `npm run typecheck`, `npm run lint` and `npm test` before loading a change. `npm run validate:production` checks a build against the release list in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

### Google OAuth

Drive and Docs features use `chrome.identity`, and an OAuth client is tied to one extension ID.

1. Load the built extension and copy its ID from `chrome://extensions`.
2. In Google Cloud Console, enable the Google Drive API and Google Docs API.
3. Configure the OAuth consent screen, and add yourself as a test user while it is in testing.
4. Create an OAuth client of type **Chrome Extension** with that ID.
5. Put the client ID in `oauth2.client_id` in `public/manifest.json`, rebuild and reload.

Scopes: `documents`, `drive.file` and `drive.readonly`. The last is a restricted scope, which Google reviews before public release. The ID of an unpacked extension depends on its folder, so moving the folder changes it.

### Storage identifiers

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
