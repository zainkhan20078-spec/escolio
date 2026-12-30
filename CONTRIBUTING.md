# Contributing to Escolio

Thanks for looking at Escolio. Before you start, read the [LICENSE](LICENSE): the project is licensed for personal, non-commercial use by individuals. Business or organisational use needs a [commercial licence](COMMERCIAL-LICENSE.md).

## Setup

Requires Node.js 22.13 or newer.

```bash
npm ci
npm run dev
```

To try the extension, run `npm run build` and load the `dist/` folder from `chrome://extensions` in developer mode.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server for the side panel UI |
| `npm run build` | Production build into `dist/` |
| `npm run typecheck` | TypeScript check with no emit |
| `npm run lint` | ESLint over `src/` |
| `npm test` | Vitest test suite |
| `npm run format` | Prettier, writes changes to `src/` |
| `npm run validate:production` | Release checks against `dist/` (run after `build`) |

## Checks

CI runs these on every push and pull request:

1. `npm ci`
2. `npm audit --audit-level=moderate`
3. `node --check scripts/validate-production.mjs`
4. `npm run typecheck`
5. `npm run lint`
6. `npm test`
7. `npm run build`

Run the same steps locally before opening a pull request.

## Design

Visual and interaction decisions live in [docs/DESIGN.md](docs/DESIGN.md). Please follow it for UI changes, or explain in the pull request why a change departs from it.

## Pull requests

Keep each pull request focused on one change, and fill in the checklist in the pull request template.
