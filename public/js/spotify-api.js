// Spotify Web API client for /mixtape.
// Endpoint paths below are UNVERIFIED against the live Personal-tier API (plan Task 1, Step 2).
// If a call 404s, adjust ITEMS_PATH / CREATE_PATH here and nowhere else.
import { getToken } from './spotify-auth.js';
import { ALL_SCOPES } from './spotify-config.js';

const API = 'https://api.spotify.com/v1';
export const MIXTAPE_SCOPES = ALL_SCOPES; // superset, so one login serves the analyzer too
const ITEMS_PATH = (id) => `/playlists/${id}/items`;
const CREATE_PATH = '/me/playlists';

// ---- pure (unit tested) ----

export function parsePlaylistRef(input) {
  const s = String(input ?? '').trim();
  const m = s.match(/playlist[/:]([A-Za-z0-9]{10,})/) || s.match(/^([A-Za-z0-9]{10,})$/);
  return m ? m[1] : null;
}

let rowSeq = 0;

// Turns one Spotify track object into our row shape, or null if unusable.
export function normalizeTrack(tr) {
  if (!tr || tr.is_local || tr.type !== 'track' || !tr.duration_ms) return null;
  const imgs = tr.album?.images || [];
  // images are listed largest first; the second one (~300px) is plenty for a thumbnail
  const art = (imgs[1] || imgs[0] || {}).url || null;
  return {
    rowId: `r${++rowSeq}-${tr.uri}`,
    uri: tr.uri,
    name: tr.name,
    artist: (tr.artists || []).map((a) => a.name).join(', '),
    album: tr.album?.name || '',
    art,
    durationMs: tr.duration_ms,
  };
}

export function normalizeItems(items) {
  const tracks = [];
  let skipped = 0;
  for (const entry of items) {
    const t = normalizeTrack(entry?.track ?? entry?.item);
    if (t) tracks.push(t); else skipped++;
  }
  return { tracks, skipped };
}

// ---- network ----

export async function apiFetch(path, opts = {}, scopes = MIXTAPE_SCOPES, attempt = 0) {
  const token = await getToken(scopes);
  if (!token) throw new Error('LOGIN_REQUIRED');
  const res = await fetch(path.startsWith('http') ? path : API + path, {
    ...opts,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  if (res.status === 429) {
    const body = await res.clone().json().catch(() => ({}));
    if (body?.reason === 'QUOTA_EXCEEDED' || body?.error?.reason === 'QUOTA_EXCEEDED') {
      throw new Error('Spotify quota exceeded — try again later.');
    }
    if (attempt >= 3) throw new Error('Spotify is rate limiting requests — try again in a minute.');
    const wait = Number(res.headers.get('Retry-After') || 1);
    await new Promise((r) => setTimeout(r, wait * 1000));
    return apiFetch(path, opts, scopes, attempt + 1);
  }
  if (res.status === 401) throw new Error('LOGIN_REQUIRED');
  if (!res.ok) throw new Error(`Spotify API ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

async function pages(firstPath) {
  const out = [];
  let next = firstPath;
  while (next) {
    const page = await apiFetch(next);
    out.push(...(page.items || []));
    next = page.next;
  }
  return out;
}

export async function listMyPlaylists() {
  const items = await pages('/me/playlists?limit=50');
  return items.filter(Boolean).map((p) => ({
    id: p.id, name: p.name, tracks: p.tracks?.total ?? p.items?.total ?? 0,
  }));
}

export async function searchTracks(query) {
  const q = query.trim();
  if (!q) return [];
  const res = await apiFetch(`/search?type=track&limit=10&q=${encodeURIComponent(q)}`);
  return (res.tracks?.items || []).map(normalizeTrack).filter(Boolean);
}

export async function loadPlaylist(id) {
  const meta = await apiFetch(`/playlists/${id}?fields=name`);
  const items = await pages(`${ITEMS_PATH(id)}?limit=100`);
  return { name: meta.name, ...normalizeItems(items) };
}

async function createOne(name, uris) {
  const pl = await apiFetch(CREATE_PATH, {
    method: 'POST',
    body: JSON.stringify({ name, public: false, description: 'Made with lucadigrigoli.com/mixtape' }),
  });
  for (let i = 0; i < uris.length; i += 100) {
    await apiFetch(ITEMS_PATH(pl.id), { method: 'POST', body: JSON.stringify({ uris: uris.slice(i, i + 100) }) });
  }
  return pl.external_urls?.spotify || null;
}

export async function createPlaylists(title, sides) {
  const aUrl = sides.a.length ? await createOne(`${title} – Side A`, sides.a.map((t) => t.uri)) : null;
  const bUrl = sides.b.length ? await createOne(`${title} – Side B`, sides.b.map((t) => t.uri)) : null;
  return { aUrl, bUrl };
}
