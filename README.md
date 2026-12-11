this is my website code, theres really much to see yet but I intend to use this as a portfolio of sorts... is what I said on 2/8/2022

lucadigrigoli.com has evolved to be a place I host my personal portfolio and experimental projects. see it all at [lucadigrigoli.com/navigate](lucadigrigoli.com/navigate.html)

## Spotify setup (/mixtape and /spotify-analyzer)

Both pages share one browser-only login (`public/js/spotify-auth.js`, PKCE, no secret). The Client ID lives in `public/js/spotify-config.js`.

In the Spotify developer dashboard the app needs these redirect URIs (matched exactly):

- `https://www.lucadigrigoli.com/mixtape`
- `https://www.lucadigrigoli.com/spotify-analyzer`
- `http://127.0.0.1:4321/mixtape`
- `http://127.0.0.1:4321/spotify-analyzer`

Notes: run `npm run dev -- --host 127.0.0.1` and open `127.0.0.1`, not `localhost` (Spotify rejects it). Personal-tier apps allow up to 5 users, and the owner needs Premium. Unit tests: `node --test tests/*.test.mjs`.
