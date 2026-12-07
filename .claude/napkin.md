# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-06] Linting uses `oxlint` with specialized config**
   Do instead: run `npx oxlint` in `kizora-frontend` directory; do not use `npm run lint` if the script is not configured correctly in `package.json`.

2. **[2026-12-06] Lint warning: `missing dependency` in `useEffect` for prop-callbacks**
   Do instead: use `// eslint-disable-next-line react-hooks/exhaustive-deps` if the prop callback (like `onError`) is stable/optional, or prefer stable callback refs.

8. **[2026-12-08] CSS styling requires both Tailwind build AND static kizora.css**
   Do instead: put `kizora.css` in `public/` directory (not `src/`) so it's served as static file in both dev and build; link it in `index.html` for HTML-only rendering fallback.

9. **[2026-12-08] Purple color utilities must be in Tailwind safelist for CSS purge**
   Do instead: add `{ pattern: /^bg-purple-\d+$/ }` and `{ pattern: /^text-purple-\d+$/ }` to safelist, and define CSS variables in `kizora.css` for CSS-only rendering.

## Aniraku-Style Features (v1.3) - ARCHIVED
- Theater Mode (T): Implemented in `Video.jsx` with `theaterMode` state
- Lights Out (L): Implemented in `Video.jsx` with `lightsOut` state
- Keyboard shortcuts: All implemented in `Video.jsx`
- See `design.md` for full documentation

## Shell & Command Reliability
1. **[2026-12-06] npm install permissions issues on Windows**
   Do instead: run as admin or use `npm config set allow-scripts` for build tools requiring native compilation.

2. **[2026-12-06] PowerShell pipe syntax differs from Unix**
   Do instead: use `Find-Object` instead of `|` when piping fails, or escape pipes properly.

3. **[2026-12-08] Shell `&&` operator fails in PowerShell**
   Do instead: run commands separately without `&&`; use semicolons or separate commands.

## Domain Behavior Guardrails
1. **[2026-12-06] Skills are bundled in Desktop app, not published to npm**
   Do instead: install equivalent npm packages or use OpenCode Desktop app for built-in skills.

## User Directives
1. **[2026-12-06] Install all frontend skills**
   Do instead: install `doer-skill`, `swe-pro-agents`, `@fox-js/pc-skills`, `react-doctor` from npm registry.

## Installed Skills Locations
- `doer-skill`: `C:\Users\ayush\AppData\Roaming\npm\node_modules\doer-skill`
- `swe-pro-agents`: `C:\Users\ayush\AppData\Roaming\npm\node_modules\swe-pro-agents`
- `@fox-js/pc-skills`: `C:\Users\ayush\AppData\Roaming\npm\node_modules\@fox-js\pc-skills`
- `react-doctor`: `C:\Users\ayush\AppData\Roaming\npm\node_modules\react-doctor`