![Escolio: a squared notebook with worked integrals, and the same notebook in the browser's side panel showing a physics problem](docs/media/hero.png)

# Escolio

Escolio is a Chrome extension for students of 2º de Bachillerato. It puts a squared notebook in the browser's side panel, where you can write maths and physics with typeset equation templates, keep Lengua notes beside them, search everything you have written and, with your own API key, ask an AI service about it. Notes are saved on your computer; Google Docs sync is optional.

[![CI](https://github.com/zainkhan20078-spec/studyforge-chrome-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/zainkhan20078-spec/studyforge-chrome-extension/actions/workflows/ci.yml)

An *escolio* (scholium) is the note a reader writes beside a text to explain it, a word mathematicians still use.

## Features

![Math page with an integration by parts and an optimisation problem, notebooks listed on the left](docs/media/editor.png)

**Write mathematics on squared paper.** Text and equations share one page. Fractions, powers, roots, limits, derivatives and integrals are built from fields you move between with Tab or the arrow keys. Preview shows the page without editing controls.

<p>
  <img src="docs/media/side-panel.png" width="380" alt="The same maths page in the narrow side panel">
  <img src="docs/media/templates.png" width="380" alt="The template sheet in the side panel, filtered to calculus formulas">
</p>

**Made for the side panel.** The notebook stays open next to the page you are reading. Templates for algebra, calculus, probability, mechanics, fields, waves and more open as a sheet and can be searched by name.

![Search results for Bécquer across three notebooks](docs/media/search.png)

**Find what you wrote.** Search matches the text of every notebook. From the same box you can attach PDF, DOCX, text, image or ZIP files, read the current page or screen, and send a question to your AI provider. Text in PDFs and images is read on your computer.

![Progress view with word counts for nine subjects in three notebooks](docs/media/progress.png)

**Keep notebooks in order.** Each notebook has its own subjects, which you can rename, add to and archive. Progress counts the words in each one.

![Typing a line, inserting a definite integral template, filling it with Tab, previewing and switching to Physics](docs/media/demo.gif)

A 16-second recording: type a line, insert a template, fill it, preview and change subject. [MP4 version](docs/media/demo.mp4).

The [user guide](docs/GUIDE.md) covers the rest, including Google Docs sync, backup and keyboard shortcuts.

## Install

Escolio is not on the Chrome Web Store. You build it and load it unpacked. You need Node.js 22.13 or newer and Google Chrome 120 or newer.

```bash
git clone https://github.com/zainkhan20078-spec/studyforge-chrome-extension.git
cd studyforge-chrome-extension
npm install
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and select the `dist/` folder.
3. Click the Escolio toolbar button to open the side panel.

On Windows, clone to a short path such as `C:\code`. Chrome cannot load files whose full path is longer than 260 characters, and the fonts are the first to fail.

## Use it with your own AI key

Escolio has no AI service of its own. Create a key with Gemini, Groq, OpenRouter or any service that speaks the OpenAI chat format, then choose **AI key** at the bottom of the left bar (in the side panel, the menu at the top right), pick the provider and paste it. The provider bills or limits you under its own terms. Google Docs commands and the browser agent need a Gemini key. See the [guide](docs/GUIDE.md#ai-key) for adding another provider.

Answers can be wrong. Check them against your textbook.

## Privacy

There is no Escolio server, account or analytics. Notebooks live in the extension's storage in your Chrome profile.

Data leaves your computer only in these cases:

- You ask a question. It goes to your AI provider with the context for it: matching note excerpts, attached files, and any Drive results, page text or screen text you added. A question asked from a notebook's **AI Assistant** subject sends that notebook's Math, Physics and Lengua pages.
- You use the browser agent. Your goal and the labels of buttons, links and fields on the current page go to your AI provider.
- You search Google Drive, or press **Web**, which opens a Google results tab for what you typed.
- You connect Google. From then on, each edited notebook is copied to a Google Doc, replacing what was in that Doc.

API keys are encrypted, but the encryption key is stored in the same browser profile, so this does not protect them from someone who can use that profile.

### Permissions

| Permission | Why it is needed |
| --- | --- |
| All websites (`<all_urls>`) | A script runs on every page you open. It watches for CAPTCHA boxes, and when it sees one it outlines it, shows a notification and brings that tab to the front. It also reads the page and acts on it when you ask, and lets the panel capture the visible tab and reach a provider you add yourself. |
| `storage` | Settings, encrypted keys and sync bookkeeping |
| `sidePanel` | The notebook itself |
| `activeTab`, `tabs` | Finding the current tab to read, capture or act on |
| `identity` | Google sign-in |
| `alarms` | Retrying a sync that failed |
| `notifications` | CAPTCHA alerts |
| Google API hosts | Drive and Docs requests |

Text recognition uses an engine and Spanish and English language data that ship with the extension (about 12 MB), which requires `'wasm-unsafe-eval'` in its content security policy.

Google sign-in asks for three scopes at once: view and manage your Google Docs, manage the Drive files Escolio creates, and read all your Drive files (for Drive search). The draft [privacy notice](PRIVACY.md) has more detail.

## Develop

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server for the panel UI |
| `npm run build` | Production build into `dist/` |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint over `src/` |
| `npm test` | Vitest suite (needs Node.js 22.22.2 or newer) |
| `npm run test:coverage` | Tests with coverage |
| `npm run format` | Prettier over `src/` |
| `npm run validate:production` | Release checks, after a build |

```text
.
├── docs/             Design notes, guide and media
├── public/           Manifest, icons and brand mark
├── scripts/          Build helpers and release checks
└── src/
    ├── agent/        Browser agent, page reading, screen capture and CAPTCHA detection
    ├── ai/           Providers, encrypted keys and request routing
    ├── components/   React views and the equation editor
    ├── google/       Docs and Drive
    ├── hooks/        State for notebooks, saving, backup and status
    ├── ingest/       File import and text recognition
    ├── notebook/     Notebook operations and the sync queue
    ├── storage/      IndexedDB schema and backups
    ├── styles/       Design tokens and CSS
    ├── typing/       Paced writing to Docs and the practice-mistake generator
    ├── utils/        Shortcut registry
    ├── __tests__/    Unit and integration tests
    ├── background.ts     Service worker
    └── contentScript.ts  Script injected into web pages
```

Read [DESIGN.md](docs/DESIGN.md) before changing the interface, [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request, and [GUIDE.md](docs/GUIDE.md#developer-setup) for OAuth and build details.

## Licence

Escolio is not open source. Individuals may use, change and share it for their own personal, non-commercial purposes under the [Personal, Non-Commercial Use License](LICENSE). Businesses, schools and other organisations need permission or a [commercial licence](COMMERCIAL-LICENSE.md).
