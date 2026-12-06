# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## OpenCode Configuration (Highest Priority)
1. **[2026-12-06] `opencode.json` is the active CLI config, `opencode.jsonc` is ignored**
   Do instead: edit `C:\Users\ayush\.config\opencode\opencode.json` directly for CLI MCP configurations.

2. **[2026-12-06] MCP servers require `npx -y` flag for non-interactive execution**
   Do instead: use `["cmd.exe", "/d", "/c", "npx", "-y", "package@version", "command"]` format for MCP commands.

3. **[2026-12-06] `rea` npm package is unrelated to `rea-agents`**
   Do instead: always use `rea-agents@6.8.0` (with hyphen) for the reverse-engineering MCP server.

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