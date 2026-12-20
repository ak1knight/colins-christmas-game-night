# Repository Guidelines

## Project Structure

Season 1: Colin’s Christmas is a browser battle-pass e-card built with TypeScript and Vite, with no runtime dependencies. `index.html` loads `src/main.ts`, which owns the shell, routing, patch notes, premium unlock and the tier 10 reveal. Keep rules, quests, recipes, loot tables and save parsing in `src/game.ts` (pure, no DOM) and the save/quest/achievement plumbing in `src/store.ts`. Each mode has its own file: `src/tycoon.ts`, `src/fishing.ts`, `src/bench.ts`. `src/pass.ts` renders the tier track. All jokes and narrator copy live in `src/copy.ts`; the chatbot-themed gags (prompt history, tokens chip, thinking sequence) live in `src/ai.ts`. `src/seal.ts` decrypts the gift card code, which `scripts/seal.mjs` writes into `src/sealed.ts`. UI styles live in `src/style.css`. Below 760 px the same DOM becomes an app shell (fixed top bar and tab bar, bottom-sheet dialogs, docks above the tab bar); the shell pieces are hidden on desktop. `--top` and `--tabs` in the phone block of `style.css` are the bar heights.

`legacy/` holds the earlier Three.js board-game version for reference. It is not built or type-checked.

## Gift card code

Never commit the real gift card code in plain text. Run `UNLOCK_CODE=<unlock-code> GIFT_CODE=<gift-card-code> node scripts/seal.mjs` to regenerate `src/sealed.ts` (env vars keep the codes out of shell history; the unlock code must be at least 12 letters or digits). `scripts/check-seal.mjs` runs in the deploy workflow and fails the deploy while `DEMO-CODE` still opens the seal; set the repo variable `ALLOW_DEMO_SEAL=true` to deploy a demo build on purpose. The unlock code is what the physical card and QR carry (`https://<site>/#code=<unlock-code>`). The committed `sealed.ts` uses the demo unlock code `DEMO-CODE`; replace it before deploying.

## Build and Development

- `npm ci` installs dependencies from the lockfile.
- `npm run dev` starts Vite for local development.
- `npm run build` runs strict TypeScript checks and writes the production site to `dist/` with a relative base path.
- `npm run preview` serves the built site locally. Run the build first.

## Coding Style

Use two-space indentation, single quotes, and semicolons in TypeScript. Follow the existing lower-kebab-case file names, camelCase functions, PascalCase types, and uppercase gameplay constants such as `XP_PER_TIER`. Follow nearby CSS conventions. Keep asset URLs relative so the site works under a GitHub Pages subpath.

## Testing

Run `npm run build` and verify changes in the browser. Use a fresh private session to check the first playthrough. Exercise the affected game with pointer and keyboard controls, check narrow layouts and reduced motion for UI or animation changes, and reload mid-run to verify saved progress, and open the site with `#code=<unlock-code>` to verify the QR flow. Use `PLAYTEST.md` for sessions with new players.

## Commits and Pull Requests

Use short, imperative commit subjects in sentence case, following examples such as “Make the final study task more immersive.” In pull requests, describe the player-facing change, record the verification steps, and link the relevant issue if one exists. Include screenshots or a short recording for visual or interaction changes.
