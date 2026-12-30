# Changelog

All notable changes to Escolio are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-30

### Changed

- Renamed the extension from StudyForge to Escolio. Stored data (notebooks, settings, the local database and Drive folder) keeps its existing identifiers, so no data needs to move.
- New design system across the side panel: consistent colours, type, spacing and focus styles.
- Squared-page notebook editor with a clearer writing surface and equation editing.
- Typeset equation templates for maths and physics.
- In-app dialogs replace the browser prompt, confirm and alert boxes.

### Fixed

- The word count no longer includes the internal data of equations, which inflated it.
- A failed save now shows a message. Text typed just before the panel closes is saved.
- The equation editor no longer re-renders in a loop when it loads.
