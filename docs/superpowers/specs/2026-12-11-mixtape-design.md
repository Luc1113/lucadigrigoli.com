# Mixtape (/mixtape) and shared Spotify login — design

**Status:** approved by Luca on 2026-12-11. Size: a project (one new page, one shared module, one page migrated).

## Intent
A personal tool on lucadigrigoli.com. Load a Spotify playlist, split it across the two sides of a cassette so each side fits its time budget, then save Side A and Side B back to Spotify as two playlists. The existing Spotify analyzer shares the same login and its broken Connect button gets fixed.

## Goals
- Drag songs between Pool, Side A and Side B (and reorder within each). Up/down buttons for touch.
- Tape length 60 / 90 / custom minutes. Each side = length / 2.
- Gap field: seconds of silence between tracks. Side time = sum(durations) + (tracks − 1) × gap.
- Each side shows used, left, over-by and a bar (red when over). Total shown too.
- Save as private playlists "<Title> – Side A" / "<Title> – Side B".
- Arrangement persists in the browser across refresh.
- Minimalist UI in the site's look (cream/paper/ink/rust, Fraunces + Courier Prime + Source Serif 4, tokens from src/pages/index.astro).
- One shared login module used by /mixtape and /spotify-analyzer.

## Non-goals / anti-goals
- No backend, no client secret, no database.
- Not multi-user at scale (Spotify Personal tier: up to 5 users).
- No audio playback, no auto-fill/auto-split algorithm (manual arrangement only).
- Silence is a planning number only; Spotify cannot insert it.

## Constraints (from Spotify docs, read 2026-12-11)
- Personal tier: owner needs Premium; up to 5 users; quotas unpublished and shared across the account.
- Auth: Authorization Code + PKCE. Implicit grant not available.
- Redirect URIs: HTTPS or loopback with explicit IP and port. `localhost` is NOT allowed: dev uses `http://127.0.0.1:4321/...`.
- Scopes: playlist-read-private, playlist-modify-private, playlist-modify-public (analyzer: user-top-read, user-read-recently-played).
- Track `duration_ms` availability is NOT yet verified — first task verifies it.

## Approaches
1. **Static page + browser PKCE (chosen):** keeps the site static; only approach that can both read and write playlists with no secret.
2. Server-side auth code flow: needs a backend and stored secret. Rejected.
3. Offline paste-a-link only: cannot write playlists. Rejected.

## Decisions
- Files: `src/pages/mixtape.astro`; shared ES modules in `public/js/` (`spotify-config.js`, `spotify-auth.js`, `spotify-api.js`, `mixtape-math.js`); unit tests in `tests/` with node:test.
- Redirect URIs to register: `https://www.lucadigrigoli.com/mixtape`, `https://www.lucadigrigoli.com/spotify-analyzer`, `http://127.0.0.1:4321/mixtape`, `http://127.0.0.1:4321/spotify-analyzer`.
- Client ID: single constant in `public/js/spotify-config.js`. Luca decides whether the old ID `713c0927…` is still valid or creates a new app.
- Left to the builder: exact CSS, drag-and-drop implementation (native HTML5 DnD plus pointer fallback is fine), copy.
