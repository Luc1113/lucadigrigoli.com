import test from 'node:test';
import assert from 'node:assert/strict';
import { redirectUriFor, buildAuthUrl, hasScopes, isExpired } from '../public/js/spotify-auth.js';

test('redirectUriFor normalizes trailing slash and .html', () => {
  assert.equal(
    redirectUriFor({ origin: 'https://www.lucadigrigoli.com', pathname: '/mixtape/', hostname: 'www.lucadigrigoli.com' }),
    'https://www.lucadigrigoli.com/mixtape');
  assert.equal(
    redirectUriFor({ origin: 'https://www.lucadigrigoli.com', pathname: '/spotify-analyzer.html', hostname: 'www.lucadigrigoli.com' }),
    'https://www.lucadigrigoli.com/spotify-analyzer');
  assert.equal(
    redirectUriFor({ origin: 'http://127.0.0.1:4321', pathname: '/mixtape', hostname: '127.0.0.1' }),
    'http://127.0.0.1:4321/mixtape');
});

test('redirectUriFor rejects localhost', () => {
  assert.equal(redirectUriFor({ origin: 'http://localhost:4321', pathname: '/mixtape', hostname: 'localhost' }), null);
});

test('buildAuthUrl carries PKCE params, redirect and scopes', () => {
  const u = buildAuthUrl({
    clientId: 'cid', redirectUri: 'https://www.lucadigrigoli.com/mixtape',
    scopes: 'playlist-read-private playlist-modify-private', challenge: 'chal', state: 'st',
  });
  assert.ok(u.startsWith('https://accounts.spotify.com/authorize?'));
  const p = new URL(u).searchParams;
  assert.equal(p.get('response_type'), 'code');
  assert.equal(p.get('code_challenge_method'), 'S256');
  assert.equal(p.get('code_challenge'), 'chal');
  assert.equal(p.get('state'), 'st');
  assert.equal(p.get('client_id'), 'cid');
  assert.equal(p.get('redirect_uri'), 'https://www.lucadigrigoli.com/mixtape');
  assert.equal(p.get('scope'), 'playlist-read-private playlist-modify-private');
});

test('hasScopes', () => {
  assert.equal(hasScopes('a b c', 'b a'), true);
  assert.equal(hasScopes('a', 'a b'), false);
});

test('isExpired treats the last 60s as expired', () => {
  assert.equal(isExpired({ expiresAt: 1_000_000 }, 939_999), false);
  assert.equal(isExpired({ expiresAt: 1_000_000 }, 940_000), true);
});
