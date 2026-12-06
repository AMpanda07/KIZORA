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

## Aniraku-Style Features (v1.3)
1. **Theater Mode (T key)**: Video player expands to full viewport width
   Do instead: use `theaterMode` state in Video.jsx to expand player container

2. **Lights Out Mode (L key)**: Dark background to pure black for immersive viewing
   Do instead: use `lightsOut` state to set background to `#000` in theaterStyle

3. **Icons must use lucide-react exports**: `Dices` not `Dice`, `Circle` not `Warning`
   Do instead: check lucide-react exports before importing icons

4. **JSX in .js files**: Use React.createElement() instead of JSX syntax
   Do instead: convert JSX to `React.createElement()` calls in .js files

## Shell & Command Reliability
1. **[2026-12-06] npm install permissions issues on Windows**
   Do instead: run as admin or use `npm config set allow-scripts` for build tools requiring native compilation.

2. **[2026-12-06] PowerShell pipe syntax differs from Unix**
   Do instead: use `Find-Object` instead of `|` when piping fails, or escape pipes properly.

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