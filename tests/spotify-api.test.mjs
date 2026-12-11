import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlaylistRef, normalizeItems, normalizeTrack } from '../public/js/spotify-api.js';

test('parsePlaylistRef accepts id, url and uri', () => {
  const id = '37i9dQZF1DXcBWIGoYBM5M';
  assert.equal(parsePlaylistRef(id), id);
  assert.equal(parsePlaylistRef(`https://open.spotify.com/playlist/${id}?si=abc`), id);
  assert.equal(parsePlaylistRef(`spotify:playlist:${id}`), id);
  assert.equal(parsePlaylistRef('not a playlist!'), null);
  assert.equal(parsePlaylistRef(''), null);
});

const t = (over = {}) => ({
  type: 'track', uri: 'spotify:track:1', name: 'Song', duration_ms: 180000,
  is_local: false, artists: [{ name: 'A' }, { name: 'B' }], ...over,
});

test('normalizeItems drops unusable entries and counts them', () => {
  const r = normalizeItems([
    { track: t() },
    { track: null },
    { track: t({ is_local: true }) },
    { track: t({ type: 'episode' }) },
    { track: t({ duration_ms: 0 }) },
  ]);
  assert.equal(r.tracks.length, 1);
  assert.equal(r.skipped, 4);
  assert.equal(r.tracks[0].artist, 'A, B');
  assert.equal(r.tracks[0].durationMs, 180000);
});

test('normalizeItems keeps duplicate URIs as separate rows', () => {
  const r = normalizeItems([{ track: t() }, { track: t() }]);
  assert.equal(r.tracks.length, 2);
  assert.notEqual(r.tracks[0].rowId, r.tracks[1].rowId);
});

test('normalizeItems also reads the `item` field name', () => {
  const r = normalizeItems([{ item: t() }]);
  assert.equal(r.tracks.length, 1);
});

test('normalizeTrack picks album art and album name', () => {
  const r = normalizeTrack(t({ album: { name: 'LP', images: [{ url: 'big' }, { url: 'mid' }, { url: 'small' }] } }));
  assert.equal(r.art, 'mid');
  assert.equal(r.album, 'LP');
});

test('normalizeTrack tolerates missing album and rejects unusable tracks', () => {
  assert.equal(normalizeTrack(t()).art, null);
  assert.equal(normalizeTrack(null), null);
  assert.equal(normalizeTrack(t({ is_local: true })), null);
});

test('normalizeTrack row ids are unique for the same track', () => {
  assert.notEqual(normalizeTrack(t()).rowId, normalizeTrack(t()).rowId);
});
