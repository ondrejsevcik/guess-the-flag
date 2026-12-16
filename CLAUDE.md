# CLAUDE.md

Guidance for coding agents working in this repository.

## Project

Guess the Flag: a pass-and-play party game for 2–5 players sharing one screen,
or solo.
A flag is shown, the current player says the country out loud, someone taps
"Show me", then 👍 (+1) or 👎 (0), and the turn passes on. Solo ("Just me", a
player count of 1) plays the same way, without names or a ranking.

The repo used to be "Unload Games", a collection. It is now **only this game**;
don't bring back a game menu or the old branding.

It is a static site on Cloudflare Workers at
https://guess-the-flag.ondrejsevcik.com, built like its sibling `couch-quiz`.

## Commands

- `npm ci`, then once `npx playwright install chromium webkit`
- `npm run dev`: dev server
- `npm run build`: typecheck, then build into `dist/`
- `npm test`: unit tests. One test: `npx vitest run -t "<name>"`
- `npm run test:e2e`: builds, then plays the game in real browsers at five screen sizes. One test: `npx playwright test -g "<name>"` (tests the last build)
- `npm run check`: everything above; run it before every commit
- `node scripts/make-images.ts`: re-render the PNG icons and link preview after changing `public/icon.svg` or the branding

## Architecture

Vanilla TypeScript and Vite.

- `index.html`: page shell and link-preview tags
- `src/game/`: rules and data, no DOM. `game.ts` is one round (turns, scores, ranking, save/restore), `settings.ts` the setup choices, `flags.ts` the flag data
- `src/ui/app.ts`: `mountApp` draws one of three screens (setup, which asks one question at a time, play, results) and saves and redraws it after every action
- `src/ui/characters.ts`: the five characters (volcano, iceberg, island, cactus, moon), as inline SVG. Each player gets one, and the screen takes its colours (`data-look` in `styles.css`) on their turn
- `src/ui/sounds.ts`: the sound effects, synthesised with Web Audio (no audio files). They only play in response to a tap
- `src/ui/storage.ts`: the saved game, settings and sound on/off in `localStorage`. Saved data is validated on load and dropped if it doesn't fit, so changing its shape needs no migration
- `src/styles.css`: all styling
- `public/`: flag images, icons, manifest, and `_headers` (security headers Cloudflare sends)
- `tests/unit/` (Vitest), `tests/e2e/` (Playwright)

`src/game/` must never import from `src/ui/` or touch `document`.

## Constraints

- No framework and no runtime npm code or CDN: the browser gets only this
  repo's code, the bundled Rubik and Fraunces fonts, and the Web Analytics script that
  Cloudflare adds to the page. The CSP in `public/_headers` blocks everything else.
- Imports use the `.ts` extension and types use `import type`, so Node can run `scripts/` directly.
- `.npmrc` blocks install scripts and packages less than a week old; don't loosen it.
- Keep the exact `packageManager` version in `package.json`: Cloudflare's build uses it to pick npm.
- Every player gets the same number of turns: rounds are cut down to a multiple of the player count.
- Button text needs a contrast of at least 4.5:1.
- The play screen must fit without scrolling at every tested screen size.

## Flag data rules

- Every entry needs an image at `public/img-flags/<code>.png`: lowercase ISO code, 240px high. Widths differ, so never force one aspect ratio.
- Images come from `https://flagcdn.com/h240/<code>.png` (public domain). Take new or changed flags from there.
- A transcontinental country may be in two continent lists; "All" shows it once.
- Territories (Greenland, Réunion) are always in the game, next to countries.
- Two entries must never have the same flag. Territories flying another country's flag (Saint Martin, Svalbard, US Minor Outlying Islands) are left out on purpose.

## Deployment

Cloudflare Workers Builds (connected in the Cloudflare dashboard) runs
`npm run build` and `npx wrangler deploy` on every push to `master`, the
production branch. `wrangler.jsonc` sets the custom domain.

## Agreed for later, not built

Multiple-choice answers in solo mode, easy/hard setting.

## Public repo

Never commit secrets, `.env` contents, Cloudflare account or zone IDs, or
personal data. Use Conventional Commits. The default branch is `master`.
