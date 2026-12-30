# Changelog

All notable changes to Escolio are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-30

### Added

- A Connect Google Docs button.

### Changed

- Renamed the extension from StudyForge to Escolio. Stored data (notebooks, settings, the local database and Drive folder) keeps its existing identifiers, so no data needs to move.
- New design system across the side panel: consistent colours, type, spacing and focus styles.
- Squared-page notebook editor with a clearer writing surface and equation editing.
- Typeset equation templates for maths and physics.
- In-app dialogs replace the browser prompt, confirm and alert boxes.
- Web search opens a Google tab, because Google is ending the API it used.

### Fixed

- The word count no longer includes the internal data of equations, which inflated it.
- A failed save now shows a message. Text typed just before the panel closes is saved.
- The equation editor no longer re-renders in a loop when it loads.
- The AI Assistant receives equations as readable text instead of stored data.
- The New notebook shortcut is Alt+N. Chrome reserves Ctrl+Shift+N for incognito windows.
- Page reading, the browser agent and CAPTCHA alerts now work in the built extension. The content script could not load.
- The browser agent reports a CAPTCHA as solved only when it is, and its typing registers on sites built with React.
- Browser agent plans are no longer rewritten before being read.
- Saving notebook settings no longer restores archived subjects.
- The Google Docs status no longer claims a sync that never happened.
- PDF import and text recognition now work in the built extension, including offline.
- Physics notes and added subjects reach Google Docs as readable text.
- Default AI models that providers had retired are replaced.
- Imported text and saved AI answers are visible and editable under Saved notes in the AI Assistant. Before, they were stored but never shown.
- Google Docs commands and the browser agent work with a single key for Gemini, Groq or OpenRouter.

### Removed

- The browser agent no longer imitates a person: random delays, wandering mouse paths and deliberate typos are gone.
- RAR import, which never worked in the built extension.
